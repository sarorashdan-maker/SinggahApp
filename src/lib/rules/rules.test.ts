import { describe, expect, it } from "vitest";
import { countRedeemedTodayMyt, getRemainingDailyCap } from "./caps";
import { evaluateGpsUnlock, getDistanceMeters, isImpossibleTravel } from "./geofence";
import { evaluateLureAt, getMytParts } from "./lure";
import {
  generateCrockfordVoucherCode,
  isValidVoucherCodeFormat,
  validateStaffPinFormat,
} from "./voucherCode";
import { calculateCheckinXp, getRankForXp } from "./xp";
import {
  createCounterTokenPayload,
  verifyCounterTokenPayload,
} from "@/lib/security/counterToken";
import {
  isMerchantPinRateLimited,
  isVoucherRateLimited,
  RedeemAttemptRecord,
} from "@/lib/security/rateLimit";
import { LureWindow } from "@/types/quest";

describe("Geofence & Tier 1 GPS rules", () => {
  const landmark = {
    kind: "landmark" as const,
    lat: 1.5589,
    lng: 110.3459,
    unlock_radius_m: 75,
  };
  const partner = {
    kind: "partner" as const,
    lat: 1.5576,
    lng: 110.3455,
    unlock_radius_m: 75,
  };

  it("refuses GPS unlock at partner venues (R1)", () => {
    const res = evaluateGpsUnlock({ lat: 1.5576, lng: 110.3455, accuracy: 8 }, partner);
    expect(res).toEqual({ ok: false, status: "qr_required" });
  });

  it("rejects GPS accuracy > 100m", () => {
    const res = evaluateGpsUnlock({ lat: 1.5589, lng: 110.3459, accuracy: 135 }, landmark);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.status).toBe("accuracy_too_low");
  });

  it("unlocks landmark within 75m + accuracy allowance (max 30m)", () => {
    const res = evaluateGpsUnlock({ lat: 1.5594, lng: 110.3459, accuracy: 20 }, landmark);
    expect(res.ok).toBe(true);
    expect(getDistanceMeters({ lat: 1.5594, lng: 110.3459 }, landmark)).toBeLessThan(75);
  });

  it("flags impossible travel speeds (> 120 km/h)", () => {
    const flagged = isImpossibleTravel(
      { coords: { lat: 1.5589, lng: 110.3459 }, timestamp: "2026-11-28T06:00:00Z" },
      { coords: { lat: 1.6089, lng: 110.3459 }, timestamp: "2026-11-28T06:00:30Z" }
    );
    expect(flagged).toBe(true);
  });
});

describe("XP, Ranks, Lure Windows (MYT), and Daily Caps", () => {
  it("computes ranks accurately across boundaries", () => {
    expect(getRankForXp(0).rank).toBe("Explorer");
    expect(getRankForXp(300).rank).toBe("Pathfinder");
    expect(getRankForXp(800).rank).toBe("Trailblazer");
    expect(getRankForXp(1500).rank).toBe("Local Legend");
  });

  it("awards 100% first visit XP and 25% repeat visit XP, scaled by lure", () => {
    expect(calculateCheckinXp(150, true, 1.0)).toBe(150);
    expect(calculateCheckinXp(150, true, 2.0)).toBe(300);
    expect(calculateCheckinXp(150, false, 1.0)).toBe(38);
    expect(calculateCheckinXp(150, false, 2.0)).toBe(75);
  });

  it("evaluates lure windows strictly in Asia/Kuala_Lumpur (UTC+8)", () => {
    const lures: LureWindow[] = [
      {
        id: "l1",
        place_id: "p8",
        label: "Tue–Thu 2:30–5 PM",
        days_of_week: [2, 3, 4],
        start_time: "14:30",
        end_time: "17:00",
        xp_multiplier: 2.0,
        is_enabled: true,
      },
    ];
    // Tuesday 2026-11-24 15:00 MYT = 07:00 UTC
    const activeRes = evaluateLureAt(lures, "p8", new Date("2026-11-24T07:00:00Z"));
    expect(activeRes.active).toBe(true);
    expect(activeRes.multiplier).toBe(2.0);

    // Tuesday 2026-11-24 17:05 MYT = 09:05 UTC (outside window)
    const inactiveRes = evaluateLureAt(lures, "p8", new Date("2026-11-24T09:05:00Z"));
    expect(inactiveRes.active).toBe(false);
    expect(inactiveRes.multiplier).toBe(1.0);
  });

  it("resets daily cap at 00:00 MYT (16:00 UTC), not 00:00 UTC", () => {
    // 2026-11-27 15:59 UTC = 2026-11-27 23:59 MYT
    const beforeMytMidnight = new Date("2026-11-27T15:59:00Z");
    // 2026-11-27 16:01 UTC = 2026-11-28 00:01 MYT
    const afterMytMidnight = new Date("2026-11-27T16:01:00Z");

    expect(getMytParts(beforeMytMidnight).localDate).toBe("2026-11-27");
    expect(getMytParts(afterMytMidnight).localDate).toBe("2026-11-28");

    const vouchers = [
      { offer_id: "o1", redeemed_local_date: "2026-11-27" },
      { offer_id: "o1", redeemed_local_date: "2026-11-27" },
    ];
    expect(countRedeemedTodayMyt(vouchers, "o1", beforeMytMidnight)).toBe(2);
    expect(getRemainingDailyCap({ id: "o1", daily_cap: 2 }, vouchers, beforeMytMidnight)).toBe(0);
    expect(getRemainingDailyCap({ id: "o1", daily_cap: 2 }, vouchers, afterMytMidnight)).toBe(2);
  });
});

describe("Voucher codes, Staff PINs, HMAC Counter Tokens & Rate Limits", () => {
  it("generates valid 8-char Crockford base32 voucher codes", () => {
    for (let i = 0; i < 20; i++) {
      const code = generateCrockfordVoucherCode();
      expect(isValidVoucherCodeFormat(code)).toBe(true);
      expect(code).not.toMatch(/[ILOU]/);
    }
  });

  it("rejects weak 4-digit staff PINs and accepts strong ones", () => {
    expect(validateStaffPinFormat("1234").valid).toBe(false);
    expect(validateStaffPinFormat("0000").valid).toBe(false);
    expect(validateStaffPinFormat("12a4").valid).toBe(false);
    expect(validateStaffPinFormat("2468").valid).toBe(true);
  });

  it("verifies rotating HMAC counter tokens within 60s and rejects >60s old", () => {
    const secret = "a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90";
    const t0 = 1_764_300_000_000;
    const { payload } = createCounterTokenPayload("m-1", secret, t0);

    // Same window -> valid
    expect(verifyCounterTokenPayload(payload, "m-1", secret, t0 + 10_000).valid).toBe(true);
    // Previous window (~35s later) -> valid
    expect(verifyCounterTokenPayload(payload, "m-1", secret, t0 + 35_000).valid).toBe(true);
    // Older than 60s (2+ windows) -> expired
    const oldCheck = verifyCounterTokenPayload(payload, "m-1", secret, t0 + 65_000);
    expect(oldCheck.valid).toBe(false);
    expect(oldCheck.reason).toBe("expired");
    // Wrong merchant -> rejected
    const wrongMerchant = verifyCounterTokenPayload(payload, "m-2", secret, t0);
    expect(wrongMerchant.valid).toBe(false);
    expect(wrongMerchant.reason).toBe("wrong_merchant");
  });

  it("enforces 5 failed attempts per voucher / 15m and 20 PIN fails per merchant / 1h", () => {
    const now = Date.now();
    const voucherFails: RedeemAttemptRecord[] = Array.from({ length: 5 }, (_, i) => ({
      voucher_id: "v1",
      user_id: "u1",
      merchant_id: "m1",
      method: "staff_pin",
      success: false,
      reason: "invalid_pin",
      created_at: new Date(now - i * 1000).toISOString(),
    }));
    expect(isVoucherRateLimited(voucherFails, "v1", now)).toBe(true);
    expect(isVoucherRateLimited(voucherFails.slice(0, 4), "v1", now)).toBe(false);

    const pinFails: RedeemAttemptRecord[] = Array.from({ length: 20 }, (_, i) => ({
      voucher_id: `v${i}`,
      user_id: "u1",
      merchant_id: "m1",
      method: "staff_pin",
      success: false,
      reason: "invalid_pin",
      created_at: new Date(now - i * 1000).toISOString(),
    }));
    expect(isMerchantPinRateLimited(pinFails, "m1", now)).toBe(true);
  });
});
