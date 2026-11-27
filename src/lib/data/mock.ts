import crypto from "crypto";
import { stripVoucherPrefix } from "@/config/brand";
import {
  buildSeedHistory,
  DEMO_USERS,
  SEED_COLLECTIBLES,
  SEED_LURES,
  SEED_MERCHANT_MEMBERS,
  SEED_MERCHANTS,
  SEED_OFFERS,
  SEED_PLACE_QR_CODES,
  SEED_PLACES,
  SEED_PROFILES,
  SEED_QUESTS,
} from "@/lib/mock/seedData";
import {
  countRedeemedTodayMyt,
  getRemainingDailyCap,
  isVoucherExpired,
} from "@/lib/rules/caps";
import {
  evaluateGpsUnlock,
  getDistanceMeters,
  isImpossibleTravel,
  QR_FAR_FLAG_METERS,
} from "@/lib/rules/geofence";
import { evaluateLureAt, getMytParts } from "@/lib/rules/lure";
import {
  generateCrockfordVoucherCode,
  validateStaffPinFormat,
} from "@/lib/rules/voucherCode";
import { calculateCheckinXp, getRankForXp } from "@/lib/rules/xp";
import {
  createCounterTokenPayload,
  verifyCounterTokenPayload,
} from "@/lib/security/counterToken";
import {
  checkCheckinRateLimit,
  isMerchantPinRateLimited,
  isVoucherRateLimited,
  RedeemAttemptRecord,
} from "@/lib/security/rateLimit";
import {
  AnalyticsEvent,
  AnalyticsEventName,
  Checkin,
  CheckinResult,
  Collectible,
  Coordinates,
  Locale,
  LureWindow,
  Merchant,
  MerchantMember,
  MerchantStatsDTO,
  NearbyPlaceDTO,
  Offer,
  PilotFunnelDTO,
  Place,
  Profile,
  PublicReview,
  Quest,
  QuestCompletion,
  RedeemMethod,
  RedeemResult,
  Review,
  ReviewStatus,
  UserCollectible,
  Voucher,
} from "@/types/quest";
import { DataSource } from "./types";

interface MockDb {
  profiles: Profile[];
  collectibles: Collectible[];
  merchants: Merchant[];
  merchantMembers: MerchantMember[];
  merchantSecrets: Record<string, { pin: string | null; counterSecretHex: string }>;
  places: Place[];
  placeQrCodes: Record<string, string>; // placeId -> code
  quests: Quest[];
  offers: Offer[];
  lures: LureWindow[];
  checkins: Checkin[];
  userCollectibles: UserCollectible[];
  questCompletions: QuestCompletion[];
  vouchers: Voucher[];
  redeemAttempts: RedeemAttemptRecord[];
  reviews: Review[];
  reviewVotes: Array<{ review_id: string; user_id: string }>;
  events: AnalyticsEvent[];
  merchantsWillingPct: number;
  version: number;
}

const globalForMockDb = globalThis as unknown as { __kuchingQuestMockDb?: MockDb };

function createInitialDb(): MockDb {
  const history = buildSeedHistory();
  const merchantSecrets: MockDb["merchantSecrets"] = {};
  for (const m of SEED_MERCHANTS) {
    // Deterministic 32-byte hex secret per demo merchant + demo PIN 2468 (§5)
    const secretHex = crypto
      .createHash("sha256")
      .update(`demo-secret:${m.id}`)
      .digest("hex");
    merchantSecrets[m.id] = {
      pin: "2468",
      counterSecretHex: secretHex,
    };
  }

  return {
    profiles: structuredClone(SEED_PROFILES),
    collectibles: structuredClone(SEED_COLLECTIBLES),
    merchants: structuredClone(SEED_MERCHANTS),
    merchantMembers: structuredClone(SEED_MERCHANT_MEMBERS),
    merchantSecrets,
    places: structuredClone(SEED_PLACES),
    placeQrCodes: { ...SEED_PLACE_QR_CODES },
    quests: structuredClone(SEED_QUESTS),
    offers: structuredClone(SEED_OFFERS),
    lures: structuredClone(SEED_LURES),
    checkins: history.checkins,
    userCollectibles: history.userCollectibles,
    questCompletions: [],
    vouchers: history.vouchers,
    redeemAttempts: [],
    reviews: history.reviews,
    reviewVotes: [],
    events: history.events,
    merchantsWillingPct: 67,
    version: 1,
  };
}

export function getMockDb(): MockDb {
  if (!globalForMockDb.__kuchingQuestMockDb) {
    globalForMockDb.__kuchingQuestMockDb = createInitialDb();
  }
  return globalForMockDb.__kuchingQuestMockDb;
}

export function resetMockDb(): void {
  globalForMockDb.__kuchingQuestMockDb = createInitialDb();
}

function ensureProfile(db: MockDb, userId: string): Profile {
  let prof = db.profiles.find((p) => p.id === userId);
  if (!prof) {
    prof = {
      id: userId,
      display_name: "Guest Explorer",
      email: null,
      is_anonymous: true,
      xp: 0,
      locale: "en",
      is_admin: false,
      visitor_type: null,
      created_at: new Date().toISOString(),
    };
    db.profiles.push(prof);
  }
  return prof;
}

function enrichPlace(
  db: MockDb,
  place: Place,
  userId: string,
  coords: Coordinates | null,
  now: Date
): NearbyPlaceDTO {
  const dist = coords
    ? getDistanceMeters(coords, { lat: place.lat, lng: place.lng })
    : null;
  const activeOffer =
    db.offers.find((o) => o.place_id === place.id && o.is_active) || null;
  const lure = evaluateLureAt(db.lures, place.id, now);
  const collectible =
    db.collectibles.find((c) => c.id === place.collectible_id) || null;
  const pubReviews = db.reviews.filter(
    (r) => r.place_id === place.id && r.status === "published"
  );
  const ratingAvg =
    pubReviews.length > 0
      ? Number(
          (
            pubReviews.reduce((s, r) => s + r.rating, 0) / pubReviews.length
          ).toFixed(1)
        )
      : null;

  const { localDate } = getMytParts(now);
  const userPlaceCheckins = db.checkins.filter(
    (c) => c.user_id === userId && c.place_id === place.id
  );
  const remainingToday = activeOffer
    ? getRemainingDailyCap(activeOffer, db.vouchers, now)
    : null;

  return {
    ...place,
    distance_m: dist,
    active_offer: activeOffer,
    lure_active: lure.active,
    lure_label: lure.label,
    lure_multiplier: lure.multiplier,
    collectible,
    rating_avg: ratingAvg,
    review_count: pubReviews.length,
    visited: userPlaceCheckins.length > 0,
    visited_today: userPlaceCheckins.some((c) => c.local_date === localDate),
    remaining_today: remainingToday,
  };
}

function toPublicReview(db: MockDb, r: Review, viewerUserId?: string): PublicReview {
  const author = db.profiles.find((p) => p.id === r.user_id);
  const ci = db.checkins.find((c) => c.id === r.checkin_id);
  const voted = viewerUserId
    ? db.reviewVotes.some((v) => v.review_id === r.id && v.user_id === viewerUserId)
    : false;
  return {
    ...r,
    reviewer_name: author?.display_name || "Kuching Explorer",
    reviewer_rank: getRankForXp(author?.xp || 0).rank,
    visited_date: ci?.local_date || r.created_at.slice(0, 10),
    user_voted: voted,
  };
}

export class MockDataSource implements DataSource {
  readonly mode = "mock" as const;

  async getProfile(userId: string): Promise<Profile | null> {
    const db = getMockDb();
    return ensureProfile(db, userId);
  }

  async updateProfile(
    userId: string,
    patch: {
      display_name?: string;
      locale?: Locale;
      visitor_type?: "local" | "visitor" | null;
    }
  ): Promise<Profile> {
    const db = getMockDb();
    const prof = ensureProfile(db, userId);
    if (patch.display_name !== undefined) prof.display_name = patch.display_name.trim() || null;
    if (patch.locale !== undefined) prof.locale = patch.locale;
    if (patch.visitor_type !== undefined) prof.visitor_type = patch.visitor_type;
    return { ...prof };
  }

  async linkAccount(
    userId: string,
    email: string,
    visitorType?: "local" | "visitor"
  ): Promise<Profile> {
    const db = getMockDb();
    const prof = ensureProfile(db, userId);
    prof.email = email.trim().toLowerCase();
    prof.is_anonymous = false;
    if (!prof.display_name || prof.display_name === "Guest Explorer") {
      prof.display_name = email.split("@")[0];
    }
    if (visitorType) prof.visitor_type = visitorType;
    db.events.push({
      id: db.events.length + 1,
      user_id: userId,
      name: "account_linked",
      props: { visitor_type: visitorType || "unknown" },
      created_at: new Date().toISOString(),
    });
    return { ...prof };
  }

  async deleteAccount(userId: string): Promise<void> {
    const db = getMockDb();
    // Preserve billed merchant vouchers by nulling user_id (ON DELETE SET NULL)
    db.vouchers.forEach((v) => {
      if (v.user_id === userId) v.user_id = null;
    });
    db.checkins = db.checkins.filter((c) => c.user_id !== userId);
    db.userCollectibles = db.userCollectibles.filter((u) => u.user_id !== userId);
    db.questCompletions = db.questCompletions.filter((q) => q.user_id !== userId);
    db.reviews = db.reviews.filter((r) => r.user_id !== userId);
    db.profiles = db.profiles.filter((p) => p.id !== userId);
  }

  async listQuests(includeUnpublished = false): Promise<Quest[]> {
    const db = getMockDb();
    return db.quests.filter((q) => includeUnpublished || q.is_published);
  }

  async getQuestBySlug(slug: string): Promise<Quest | null> {
    const db = getMockDb();
    return db.quests.find((q) => q.slug === slug) || null;
  }

  async listCollectibles(): Promise<Collectible[]> {
    return getMockDb().collectibles;
  }

  async getNearbyPlaces(params: {
    userId: string;
    coords: Coordinates | null;
    now?: Date;
  }): Promise<NearbyPlaceDTO[]> {
    const db = getMockDb();
    const now = params.now || new Date();
    const out: NearbyPlaceDTO[] = [];

    for (const place of db.places) {
      if (!place.is_active) continue;
      const enriched = enrichPlace(db, place, params.userId, params.coords, now);
      // Hidden gems are ONLY sent when within reveal_radius_m (200m) OR already visited
      if (place.is_hidden_gem && !enriched.visited) {
        if (enriched.distance_m === null || enriched.distance_m > place.reveal_radius_m) {
          continue;
        }
      }
      out.push(enriched);
    }

    return out;
  }

  async getPlaceDetail(params: {
    placeId: string;
    userId: string;
    now?: Date;
  }) {
    const db = getMockDb();
    const now = params.now || new Date();
    const place = db.places.find((p) => p.id === params.placeId && p.is_active);
    if (!place) return null;

    const enriched = enrichPlace(db, place, params.userId, null, now);
    const reviews = db.reviews
      .filter(
        (r) =>
          r.place_id === place.id &&
          (r.status === "published" || r.user_id === params.userId)
      )
      .sort((a, b) => b.helpful_count - a.helpful_count)
      .map((r) => toPublicReview(db, r, params.userId));

    const hasCheckin = db.checkins.some(
      (c) => c.user_id === params.userId && c.place_id === place.id
    );
    const hasReviewed = db.reviews.some(
      (r) => r.user_id === params.userId && r.place_id === place.id
    );

    return {
      place: enriched,
      reviews,
      canReview: hasCheckin && !hasReviewed,
      hasReviewed,
    };
  }

  private performCheckin(params: {
    userId: string;
    placeId: string;
    method: "gps" | "qr";
    lat?: number | null;
    lng?: number | null;
    accuracy?: number | null;
    now: Date;
  }): CheckinResult {
    const db = getMockDb();
    if (!checkCheckinRateLimit(params.userId, params.now.getTime())) {
      return { status: "rate_limited" };
    }

    const profile = ensureProfile(db, params.userId);
    if (profile.suspended) return { status: "suspended" };

    const place = db.places.find((p) => p.id === params.placeId && p.is_active);
    if (!place) return { status: "place_not_found" };

    const coords =
      params.lat != null && params.lng != null
        ? { lat: params.lat, lng: params.lng, accuracy: params.accuracy ?? undefined }
        : null;

    let dist: number | null = coords
      ? getDistanceMeters(coords, { lat: place.lat, lng: place.lng })
      : null;
    const flags: string[] = [];

    if (params.method === "gps") {
      const check = evaluateGpsUnlock(coords, place);
      if (!check.ok) {
        return {
          status: check.status,
          distance_m: check.distance_m,
          accuracy_m: check.accuracy_m,
        };
      }
      dist = check.distance_m;
    } else if (coords && dist !== null && dist > QR_FAR_FLAG_METERS) {
      flags.push("qr_far_from_venue");
    }

    // Impossible speed check against previous located check-in
    const lastLocated = db.checkins
      .filter((c) => c.user_id === params.userId && c.lat != null && c.lng != null)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];

    if (coords && lastLocated && lastLocated.lat != null && lastLocated.lng != null) {
      if (
        isImpossibleTravel(
          { coords: { lat: lastLocated.lat, lng: lastLocated.lng }, timestamp: lastLocated.created_at },
          { coords, timestamp: params.now.toISOString() }
        )
      ) {
        flags.push("impossible_speed");
      }
    }

    const { localDate } = getMytParts(params.now);
    const alreadyToday = db.checkins.some(
      (c) =>
        c.user_id === params.userId &&
        c.place_id === place.id &&
        c.local_date === localDate
    );
    if (alreadyToday) {
      return { status: "already_checked_in_today", place_id: place.id };
    }

    const firstVisit = !db.checkins.some(
      (c) => c.user_id === params.userId && c.place_id === place.id
    );
    const lure = evaluateLureAt(db.lures, place.id, params.now);
    const xp = calculateCheckinXp(place.xp_reward, firstVisit, lure.multiplier);

    const checkin: Checkin = {
      id: `ci_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      user_id: params.userId,
      place_id: place.id,
      method: params.method,
      local_date: localDate,
      lat: coords?.lat ?? null,
      lng: coords?.lng ?? null,
      accuracy_m: coords?.accuracy ?? null,
      distance_m: dist,
      xp_awarded: xp,
      lure_multiplier: lure.multiplier,
      is_first_visit: firstVisit,
      flags,
      created_at: params.now.toISOString(),
    };
    db.checkins.unshift(checkin);
    profile.xp += xp;

    if (firstVisit && place.collectible_id) {
      const hasCol = db.userCollectibles.some(
        (uc) =>
          uc.user_id === params.userId && uc.collectible_id === place.collectible_id
      );
      if (!hasCol) {
        db.userCollectibles.push({
          user_id: params.userId,
          collectible_id: place.collectible_id,
          place_id: place.id,
          checkin_id: checkin.id,
          collected_at: params.now.toISOString(),
        });
      }
    }

    // Issue voucher ONLY for partner + QR + active offer + under max_per_user
    let issuedVoucher: Voucher | null = null;
    if (place.kind === "partner" && params.method === "qr") {
      const offer = db.offers.find((o) => o.place_id === place.id && o.is_active);
      if (offer) {
        const prevCount = db.vouchers.filter(
          (v) => v.user_id === params.userId && v.offer_id === offer.id
        ).length;
        if (prevCount < offer.max_per_user) {
          let code = generateCrockfordVoucherCode();
          while (db.vouchers.some((v) => v.code === code)) {
            code = generateCrockfordVoucherCode();
          }
          const expiresAt = new Date(
            params.now.getTime() + offer.voucher_valid_days * 86_400_000
          ).toISOString();
          issuedVoucher = {
            id: `v_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            code,
            user_id: params.userId,
            offer_id: offer.id,
            merchant_id: offer.merchant_id,
            place_id: place.id,
            checkin_id: checkin.id,
            headline_snapshot: offer.headline,
            terms_snapshot: offer.terms,
            discount_snapshot: offer.discount_value,
            issued_at: params.now.toISOString(),
            expires_at: expiresAt,
            redeemed_at: null,
            redeemed_local_date: null,
            redeem_method: null,
            cpa_billed_cents: 0,
          };
          db.vouchers.unshift(issuedVoucher);
          db.events.push({
            id: db.events.length + 1,
            user_id: params.userId,
            name: "voucher_issued",
            props: { place_id: place.id, offer_id: offer.id },
            created_at: params.now.toISOString(),
          });
        }
      }
    }

    // Quest completion bonus check
    const completedQuests: string[] = [];
    let bonusXp = 0;
    const visitedPlaceIds = new Set(
      db.checkins.filter((c) => c.user_id === params.userId).map((c) => c.place_id)
    );
    for (const q of db.quests) {
      if (!q.is_published) continue;
      if (!q.stops.some((s) => s.place_id === place.id)) continue;
      const alreadyDone = db.questCompletions.some(
        (qc) => qc.user_id === params.userId && qc.quest_id === q.id
      );
      if (alreadyDone) continue;
      const distinctCount = q.stops.filter((s) => visitedPlaceIds.has(s.place_id)).length;
      if (distinctCount >= q.required_stops) {
        db.questCompletions.push({
          user_id: params.userId,
          quest_id: q.id,
          completed_at: params.now.toISOString(),
        });
        completedQuests.push(q.id);
        bonusXp += q.completion_bonus_xp;
        db.events.push({
          id: db.events.length + 1,
          user_id: params.userId,
          name: "quest_complete",
          props: { quest_id: q.id },
          created_at: params.now.toISOString(),
        });
      }
    }
    if (bonusXp > 0) profile.xp += bonusXp;

    db.events.push({
      id: db.events.length + 1,
      user_id: params.userId,
      name: "stop_unlocked",
      props: { place_id: place.id, method: params.method, xp },
      created_at: params.now.toISOString(),
    });
    db.version += 1;

    return {
      status: "unlocked",
      checkin_id: checkin.id,
      place_id: place.id,
      xp,
      lure_multiplier: lure.multiplier,
      first_visit: firstVisit,
      collectible_id: firstVisit ? place.collectible_id : null,
      voucher: issuedVoucher
        ? {
            code: issuedVoucher.code,
            headline: issuedVoucher.headline_snapshot,
            expires_at: issuedVoucher.expires_at,
          }
        : null,
      quests_completed: completedQuests,
      bonus_xp: bonusXp,
    };
  }

  async checkinByGps(params: {
    userId: string;
    placeId: string;
    lat: number;
    lng: number;
    accuracy: number;
    now?: Date;
  }): Promise<CheckinResult> {
    return this.performCheckin({
      ...params,
      method: "gps",
      now: params.now || new Date(),
    });
  }

  async checkinByQr(params: {
    userId: string;
    code: string;
    lat?: number | null;
    lng?: number | null;
    accuracy?: number | null;
    now?: Date;
  }): Promise<CheckinResult> {
    const db = getMockDb();
    const cleaned = params.code.trim();
    const entry = Object.entries(db.placeQrCodes).find(
      ([, qrCode]) => qrCode.toLowerCase() === cleaned.toLowerCase()
    );
    if (!entry) return { status: "invalid_qr" };
    return this.performCheckin({
      userId: params.userId,
      placeId: entry[0],
      method: "qr",
      lat: params.lat,
      lng: params.lng,
      accuracy: params.accuracy,
      now: params.now || new Date(),
    });
  }

  async getPassport(userId: string, now = new Date()) {
    const db = getMockDb();
    const profile = ensureProfile(db, userId);
    const checkins = db.checkins.filter((c) => c.user_id === userId);
    const userCollectibles = db.userCollectibles.filter((u) => u.user_id === userId);
    const questCompletions = db.questCompletions.filter((q) => q.user_id === userId);
    const vouchers = db.vouchers
      .filter((v) => v.user_id === userId)
      .map((v) => {
        const place = db.places.find((p) => p.id === v.place_id);
        const offer = db.offers.find((o) => o.id === v.offer_id);
        return {
          ...v,
          place_name: place?.name || "Partner Venue",
          remaining_today: offer
            ? getRemainingDailyCap(offer, db.vouchers, now)
            : null,
        };
      });

    return {
      profile,
      checkins,
      collectibles: db.collectibles,
      userCollectibles,
      questCompletions,
      vouchers,
    };
  }

  async getVoucherDetail(code: string, userId: string, now = new Date()) {
    const db = getMockDb();
    const bare = stripVoucherPrefix(code);
    const voucher = db.vouchers.find(
      (v) => v.code === bare && v.user_id === userId
    );
    if (!voucher) return null;
    const place = db.places.find((p) => p.id === voucher.place_id);
    const merchant = db.merchants.find((m) => m.id === voucher.merchant_id);
    const offer = db.offers.find((o) => o.id === voucher.offer_id);
    if (!place || !merchant || !offer) return null;

    return {
      voucher,
      place,
      merchant,
      remaining_today: getRemainingDailyCap(offer, db.vouchers, now),
    };
  }

  async redeemVoucher(params: {
    userId: string;
    code: string;
    method: RedeemMethod;
    token?: string;
    pin?: string;
    now?: Date;
  }): Promise<RedeemResult> {
    const db = getMockDb();
    const now = params.now || new Date();
    const profile = ensureProfile(db, params.userId);
    if (profile.is_anonymous) {
      return { status: "account_required" };
    }

    const bare = stripVoucherPrefix(params.code);
    const voucher = db.vouchers.find(
      (v) => v.code === bare && v.user_id === params.userId
    );
    if (!voucher) return { status: "not_found" };

    const place = db.places.find((p) => p.id === voucher.place_id);

    const logAttempt = (success: boolean, reason: string | null) => {
      db.redeemAttempts.unshift({
        voucher_id: voucher.id,
        user_id: params.userId,
        merchant_id: voucher.merchant_id,
        method: params.method,
        success,
        reason,
        created_at: now.toISOString(),
      });
    };

    // Rate limit check per voucher (5 fails / 15 min)
    if (isVoucherRateLimited(db.redeemAttempts, voucher.id, now.getTime())) {
      return { status: "voucher_locked" };
    }

    if (voucher.redeemed_at) {
      return {
        status: "already_used",
        redeemed_at: voucher.redeemed_at,
        voucher,
      };
    }

    if (isVoucherExpired(voucher, now)) {
      return { status: "expired", voucher };
    }

    const secret = db.merchantSecrets[voucher.merchant_id];

    // Verify staff proof (T3)
    if (params.method === "staff_qr") {
      if (!params.token || !secret) {
        logAttempt(false, "invalid_token");
        return { status: "invalid_token" };
      }
      const verified = verifyCounterTokenPayload(
        params.token,
        voucher.merchant_id,
        secret.counterSecretHex,
        now.getTime()
      );
      if (!verified.valid) {
        logAttempt(false, verified.reason || "invalid_token");
        if (verified.reason === "wrong_merchant") {
          return {
            status: "wrong_merchant",
            venue_name: place?.name || "another partner",
          };
        }
        return { status: "invalid_token" };
      }
    } else if (params.method === "staff_pin") {
      if (isMerchantPinRateLimited(db.redeemAttempts, voucher.merchant_id, now.getTime())) {
        return { status: "pin_locked" };
      }
      if (!secret || !secret.pin) {
        logAttempt(false, "pin_not_set");
        return { status: "pin_not_set" };
      }
      if (!params.pin || params.pin.trim() !== secret.pin) {
        logAttempt(false, "invalid_pin");
        return { status: "invalid_pin" };
      }
    }

    // Atomic daily cap enforcement in MYT (R5)
    const offer = db.offers.find((o) => o.id === voucher.offer_id);
    if (!offer) return { status: "not_found" };

    const usedToday = countRedeemedTodayMyt(db.vouchers, offer.id, now);
    if (usedToday >= offer.daily_cap) {
      logAttempt(false, "cap_reached");
      return { status: "cap_reached", resets: "tomorrow_myt" };
    }

    const merchant = db.merchants.find((m) => m.id === voucher.merchant_id);
    const { localDate } = getMytParts(now);
    voucher.redeemed_at = now.toISOString();
    voucher.redeemed_local_date = localDate;
    voucher.redeem_method = params.method;
    voucher.cpa_billed_cents = merchant?.cpa_rate_cents ?? 150;

    logAttempt(true, null);
    db.events.push({
      id: db.events.length + 1,
      user_id: params.userId,
      name: "voucher_redeemed",
      props: {
        voucher_id: voucher.id,
        merchant_id: voucher.merchant_id,
        method: params.method,
      },
      created_at: now.toISOString(),
    });
    db.version += 1;

    return {
      status: "redeemed",
      redeemed_at: voucher.redeemed_at,
      remaining_today: Math.max(0, offer.daily_cap - usedToday - 1),
      voucher,
    };
  }

  async createReview(params: {
    userId: string;
    placeId: string;
    rating: number;
    body: string;
  }): Promise<{ ok: true; review: PublicReview } | { ok: false; error: string; status: number }> {
    const db = getMockDb();
    const profile = ensureProfile(db, params.userId);
    if (profile.is_anonymous) {
      return { ok: false, error: "Link your email or Google account before posting a verified review.", status: 403 };
    }

    const ci = db.checkins.find(
      (c) => c.user_id === params.userId && c.place_id === params.placeId
    );
    if (!ci) {
      return { ok: false, error: "Only verified visitors with a check-in can review this place.", status: 403 };
    }

    const dup = db.reviews.find(
      (r) => r.user_id === params.userId && r.place_id === params.placeId
    );
    if (dup) {
      return { ok: false, error: "You have already reviewed this place.", status: 409 };
    }

    const cleanBody = params.body.trim();
    if (cleanBody.length < 10 || cleanBody.length > 1000) {
      return { ok: false, error: "Review must be between 10 and 1000 characters.", status: 400 };
    }
    if (!Number.isInteger(params.rating) || params.rating < 1 || params.rating > 5) {
      return { ok: false, error: "Rating must be 1 to 5 stars.", status: 400 };
    }

    const review: Review = {
      id: `rev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      user_id: params.userId,
      place_id: params.placeId,
      checkin_id: ci.id,
      rating: params.rating,
      body: cleanBody,
      status: "pending",
      helpful_count: 0,
      created_at: new Date().toISOString(),
    };
    db.reviews.unshift(review);
    db.events.push({
      id: db.events.length + 1,
      user_id: params.userId,
      name: "review_submitted",
      props: { place_id: params.placeId, rating: params.rating },
      created_at: new Date().toISOString(),
    });
    return { ok: true, review: toPublicReview(db, review, params.userId) };
  }

  async toggleReviewVote(params: { userId: string; reviewId: string }) {
    const db = getMockDb();
    const review = db.reviews.find((r) => r.id === params.reviewId && r.status === "published");
    if (!review || review.user_id === params.userId) {
      return { helpful_count: review?.helpful_count || 0, voted: false };
    }
    const idx = db.reviewVotes.findIndex(
      (v) => v.review_id === params.reviewId && v.user_id === params.userId
    );
    if (idx >= 0) {
      db.reviewVotes.splice(idx, 1);
      review.helpful_count = Math.max(0, review.helpful_count - 1);
      return { helpful_count: review.helpful_count, voted: false };
    }
    db.reviewVotes.push({ review_id: params.reviewId, user_id: params.userId });
    review.helpful_count += 1;
    return { helpful_count: review.helpful_count, voted: true };
  }

  async trackEvent(params: {
    userId: string | null;
    name: AnalyticsEventName;
    props?: Record<string, unknown>;
  }): Promise<void> {
    const db = getMockDb();
    db.events.push({
      id: db.events.length + 1,
      user_id: params.userId,
      name: params.name,
      props: params.props || {},
      created_at: new Date().toISOString(),
    });
  }

  // ---------------- Merchant Surface ----------------

  async getMerchantForUser(userId: string) {
    const db = getMockDb();
    const membership = db.merchantMembers.find((m) => m.user_id === userId);
    if (!membership) return null;
    const merchant = db.merchants.find((m) => m.id === membership.merchant_id);
    if (!merchant) return null;
    const places = db.places.filter((p) => p.merchant_id === merchant.id);
    return { merchant, role: membership.role, places };
  }

  async getMerchantStats(merchantId: string, now = new Date()): Promise<MerchantStatsDTO> {
    const db = getMockDb();
    const merchant = db.merchants.find((m) => m.id === merchantId)!;
    const placeIds = new Set(
      db.places.filter((p) => p.merchant_id === merchantId).map((p) => p.id)
    );
    const checkins = db.checkins.filter(
      (c) => placeIds.has(c.place_id) && c.method === "qr"
    );
    const uniqueVisitors = new Set(checkins.map((c) => c.user_id)).size;
    const vouchers = db.vouchers.filter((v) => v.merchant_id === merchantId);
    const redeemed = vouchers.filter((v) => Boolean(v.redeemed_at));
    const activeOffer = db.offers.find(
      (o) => o.merchant_id === merchantId && o.is_active
    );
    const redeemedToday = activeOffer
      ? countRedeemedTodayMyt(db.vouchers, activeOffer.id, now)
      : 0;
    const pubReviews = db.reviews.filter(
      (r) => placeIds.has(r.place_id) && r.status === "published"
    );
    const avgRating =
      pubReviews.length > 0
        ? Number(
            (
              pubReviews.reduce((s, r) => s + r.rating, 0) / pubReviews.length
            ).toFixed(1)
          )
        : null;

    const liveFeed: MerchantStatsDTO["live_feed"] = [];
    for (const v of vouchers.slice(0, 12)) {
      if (v.redeemed_at) {
        liveFeed.push({
          id: `${v.id}_red`,
          kind: "voucher_redeemed",
          voucher_code: v.code,
          headline: v.headline_snapshot,
          status: v.redeem_method === "staff_pin" ? "Redeemed (PIN)" : "Redeemed (Counter QR)",
          timestamp: v.redeemed_at,
        });
      }
      liveFeed.push({
        id: `${v.id}_iss`,
        kind: "voucher_issued",
        voucher_code: v.code,
        headline: v.headline_snapshot,
        status: "Voucher Issued",
        timestamp: v.issued_at,
      });
    }
    liveFeed.sort((a, b) => b.timestamp.localeCompare(a.timestamp));

    return {
      merchant_id: merchant.id,
      business_name: merchant.business_name,
      cpa_rate_cents: merchant.cpa_rate_cents,
      qr_checkins: checkins.length,
      unique_visitors: uniqueVisitors,
      vouchers_issued: vouchers.length,
      redemptions: redeemed.length,
      conversion_pct:
        vouchers.length > 0
          ? Math.round((redeemed.length / vouchers.length) * 100)
          : 0,
      accrued_cpa_cents: redeemed.reduce((s, v) => s + v.cpa_billed_cents, 0),
      redeemed_today: redeemedToday,
      daily_cap: activeOffer?.daily_cap || 0,
      avg_rating: avgRating,
      review_count: pubReviews.length,
      live_feed: liveFeed.slice(0, 12),
    };
  }

  async getMerchantOffersAndLures(merchantId: string) {
    const db = getMockDb();
    const placeIds = new Set(
      db.places.filter((p) => p.merchant_id === merchantId).map((p) => p.id)
    );
    const qrCodes: Record<string, string> = {};
    for (const pid of placeIds) {
      if (db.placeQrCodes[pid]) qrCodes[pid] = db.placeQrCodes[pid];
    }
    return {
      offers: db.offers.filter((o) => o.merchant_id === merchantId),
      lures: db.lures.filter((l) => placeIds.has(l.place_id)),
      qrCodes,
      hasPin: Boolean(db.merchantSecrets[merchantId]?.pin),
    };
  }

  private assertOwnerOrAdmin(db: MockDb, actorUserId: string, merchantId: string): boolean {
    const prof = db.profiles.find((p) => p.id === actorUserId);
    if (prof?.is_admin) return true;
    return db.merchantMembers.some(
      (m) =>
        m.merchant_id === merchantId &&
        m.user_id === actorUserId &&
        m.role === "owner"
    );
  }

  async upsertOffer(params: {
    actorUserId: string;
    merchantId: string;
    placeId: string;
    offer: Partial<Offer> & { headline: string; offer_type: Offer["offer_type"] };
  }): Promise<{ ok: true; offer: Offer } | { ok: false; error: string; status: number }> {
    const db = getMockDb();
    if (!this.assertOwnerOrAdmin(db, params.actorUserId, params.merchantId)) {
      return { ok: false, error: "Only merchant owners can edit offers.", status: 403 };
    }
    const place = db.places.find(
      (p) => p.id === params.placeId && p.merchant_id === params.merchantId
    );
    if (!place) {
      return { ok: false, error: "Offer merchant must own the place.", status: 403 };
    }

    const nowIso = new Date().toISOString();
    const existing = params.offer.id
      ? db.offers.find((o) => o.id === params.offer.id && o.merchant_id === params.merchantId)
      : db.offers.find((o) => o.place_id === params.placeId);

    const nextActive = params.offer.is_active ?? true;
    if (nextActive) {
      // Enforce one active offer per place
      db.offers.forEach((o) => {
        if (o.place_id === params.placeId && o.id !== existing?.id) o.is_active = false;
      });
    }

    if (existing) {
      existing.offer_type = params.offer.offer_type;
      existing.headline = params.offer.headline.trim();
      existing.terms = params.offer.terms ?? existing.terms;
      existing.discount_value = params.offer.discount_value ?? existing.discount_value;
      existing.daily_cap = Math.max(1, Math.min(1000, params.offer.daily_cap ?? existing.daily_cap));
      existing.max_per_user = Math.max(1, params.offer.max_per_user ?? existing.max_per_user);
      existing.voucher_valid_days = Math.max(
        1,
        Math.min(60, params.offer.voucher_valid_days ?? existing.voucher_valid_days)
      );
      existing.is_active = nextActive;
      existing.updated_at = nowIso;
      db.version += 1;
      return { ok: true, offer: { ...existing } };
    }

    const created: Offer = {
      id: `o_${Date.now()}`,
      merchant_id: params.merchantId,
      place_id: params.placeId,
      offer_type: params.offer.offer_type,
      headline: params.offer.headline.trim(),
      terms: params.offer.terms || null,
      discount_value: params.offer.discount_value || null,
      daily_cap: Math.max(1, Math.min(1000, params.offer.daily_cap ?? 25)),
      max_per_user: Math.max(1, params.offer.max_per_user ?? 1),
      voucher_valid_days: Math.max(1, Math.min(60, params.offer.voucher_valid_days ?? 7)),
      is_active: nextActive,
      created_at: nowIso,
      updated_at: nowIso,
    };
    db.offers.unshift(created);
    db.version += 1;
    return { ok: true, offer: created };
  }

  async upsertLure(params: {
    actorUserId: string;
    merchantId: string;
    placeId: string;
    lure: Partial<LureWindow> & {
      label: string;
      days_of_week: number[];
      start_time: string;
      end_time: string;
      xp_multiplier: number;
    };
  }): Promise<{ ok: true; lure: LureWindow } | { ok: false; error: string; status: number }> {
    const db = getMockDb();
    if (!this.assertOwnerOrAdmin(db, params.actorUserId, params.merchantId)) {
      return { ok: false, error: "Only merchant owners can edit lures.", status: 403 };
    }
    const existing = params.lure.id
      ? db.lures.find((l) => l.id === params.lure.id && l.place_id === params.placeId)
      : null;

    if (existing) {
      existing.label = params.lure.label;
      existing.days_of_week = params.lure.days_of_week;
      existing.start_time = params.lure.start_time;
      existing.end_time = params.lure.end_time;
      existing.xp_multiplier = params.lure.xp_multiplier;
      existing.is_enabled = params.lure.is_enabled ?? existing.is_enabled;
      db.version += 1;
      return { ok: true, lure: { ...existing } };
    }

    const created: LureWindow = {
      id: `lure_${Date.now()}`,
      place_id: params.placeId,
      label: params.lure.label,
      days_of_week: params.lure.days_of_week,
      start_time: params.lure.start_time,
      end_time: params.lure.end_time,
      xp_multiplier: params.lure.xp_multiplier,
      is_enabled: params.lure.is_enabled ?? true,
    };
    db.lures.push(created);
    db.version += 1;
    return { ok: true, lure: created };
  }

  async deleteLure(params: { actorUserId: string; merchantId: string; lureId: string }) {
    const db = getMockDb();
    if (!this.assertOwnerOrAdmin(db, params.actorUserId, params.merchantId)) {
      return { ok: false, error: "Only merchant owners can delete lures." };
    }
    db.lures = db.lures.filter((l) => l.id !== params.lureId);
    db.version += 1;
    return { ok: true };
  }

  async getCounterToken(merchantId: string, now = new Date()) {
    const db = getMockDb();
    const merchant = db.merchants.find((m) => m.id === merchantId);
    const secret = db.merchantSecrets[merchantId];
    const tokenInfo = createCounterTokenPayload(
      merchantId,
      secret?.counterSecretHex || "00".repeat(32),
      now.getTime()
    );
    const activeOffer = db.offers.find(
      (o) => o.merchant_id === merchantId && o.is_active
    );
    const redeemedToday = activeOffer
      ? countRedeemedTodayMyt(db.vouchers, activeOffer.id, now)
      : 0;

    return {
      payload: tokenInfo.payload,
      secondsLeft: tokenInfo.secondsLeft,
      redeemedToday,
      dailyCap: activeOffer?.daily_cap || 0,
      businessName: merchant?.business_name || "Partner Counter",
    };
  }

  async setMerchantPin(params: {
    actorUserId: string;
    merchantId: string;
    pin: string;
  }): Promise<{ ok: true } | { ok: false; error: string; status: number }> {
    const db = getMockDb();
    if (!this.assertOwnerOrAdmin(db, params.actorUserId, params.merchantId)) {
      return { ok: false, error: "Only owners can set or change the staff PIN.", status: 403 };
    }
    const valid = validateStaffPinFormat(params.pin);
    if (!valid.valid) {
      return { ok: false, error: valid.reason || "Invalid PIN", status: 400 };
    }
    if (!db.merchantSecrets[params.merchantId]) {
      db.merchantSecrets[params.merchantId] = {
        pin: params.pin,
        counterSecretHex: crypto.randomBytes(32).toString("hex"),
      };
    } else {
      db.merchantSecrets[params.merchantId].pin = params.pin;
    }
    return { ok: true };
  }

  async rotatePlaceQr(params: {
    actorUserId: string;
    merchantId: string;
    placeId: string;
  }): Promise<{ ok: true; code: string } | { ok: false; error: string; status: number }> {
    const db = getMockDb();
    const isMember = db.merchantMembers.some(
      (m) => m.merchant_id === params.merchantId && m.user_id === params.actorUserId
    );
    const prof = db.profiles.find((p) => p.id === params.actorUserId);
    if (!isMember && !prof?.is_admin) {
      return { ok: false, error: "Unauthorized", status: 403 };
    }
    const place = db.places.find(
      (p) => p.id === params.placeId && p.merchant_id === params.merchantId
    );
    if (!place) return { ok: false, error: "Place not found", status: 404 };
    const newCode = crypto.randomBytes(6).toString("hex");
    db.placeQrCodes[params.placeId] = newCode;
    return { ok: true, code: newCode };
  }

  // ---------------- Admin Surface ----------------

  async getPilotFunnel(): Promise<PilotFunnelDTO> {
    const db = getMockDb();
    const questStarts = db.events.filter((e) => e.name === "quest_start").length;
    const questCompletions = db.questCompletions.length;
    const verifiedCheckins = db.checkins.length;
    const rewardRedemptions = db.vouchers.filter((v) => Boolean(v.redeemed_at)).length;
    const publishedReviews = db.reviews.filter((r) => r.status === "published").length;

    const userVenues = new Map<string, Set<string>>();
    for (const c of db.checkins) {
      if (!userVenues.has(c.user_id)) userVenues.set(c.user_id, new Set());
      userVenues.get(c.user_id)!.add(c.place_id);
    }
    const totalPlayers = Math.max(1, userVenues.size);
    const players3Plus = Array.from(userVenues.values()).filter((s) => s.size >= 3).length;

    const playerProfiles = db.profiles.filter(
      (p) => !p.is_admin && p.id !== DEMO_USERS.merchant_owner && p.id !== DEMO_USERS.merchant_staff
    );
    const linkedPlayers = playerProfiles.filter((p) => !p.is_anonymous).length;

    const appOpens = db.events.filter((e) => e.name === "app_open");
    const standeeQr = appOpens.filter((e) => e.props?.utm_source === "standee_qr").length;
    const organic = appOpens.length - standeeQr;

    return {
      quest_starts: questStarts,
      quest_completions: questCompletions,
      quest_completion_rate_pct:
        questStarts > 0 ? Math.round((questCompletions / questStarts) * 100) : 0,
      verified_checkins: verifiedCheckins,
      reward_redemptions: rewardRedemptions,
      verified_reviews_published: publishedReviews,
      players_3plus_venues_pct: Math.round((players3Plus / totalPlayers) * 100),
      guest_to_linked_pct:
        playerProfiles.length > 0
          ? Math.round((linkedPlayers / playerProfiles.length) * 100)
          : 0,
      merchants_willing_to_pay_pct: db.merchantsWillingPct,
      sources: { standee_qr: standeeQr, organic },
      audience: {
        local: playerProfiles.filter((p) => p.visitor_type === "local").length,
        visitor: playerProfiles.filter((p) => p.visitor_type === "visitor").length,
        unknown: playerProfiles.filter((p) => !p.visitor_type).length,
      },
    };
  }

  async setMerchantsWillingPct(pct: number): Promise<number> {
    const db = getMockDb();
    db.merchantsWillingPct = Math.max(0, Math.min(100, Math.round(pct)));
    return db.merchantsWillingPct;
  }

  async listAllReviewsForAdmin() {
    const db = getMockDb();
    return db.reviews.map((r) => {
      const place = db.places.find((p) => p.id === r.place_id);
      return {
        ...toPublicReview(db, r),
        place_name: place?.name || "Unknown Place",
      };
    });
  }

  async moderateReview(reviewId: string, status: ReviewStatus): Promise<void> {
    const db = getMockDb();
    const rev = db.reviews.find((r) => r.id === reviewId);
    if (rev) rev.status = status;
  }

  async listFraudFlags() {
    const db = getMockDb();
    return db.checkins
      .filter((c) => c.flags.length > 0)
      .map((c) => {
        const place = db.places.find((p) => p.id === c.place_id);
        const user = db.profiles.find((p) => p.id === c.user_id);
        const voucher = db.vouchers.find((v) => v.checkin_id === c.id) || null;
        return {
          checkin: c,
          place_name: place?.name || "Unknown",
          user_name: user?.display_name || c.user_id,
          user_suspended: Boolean(user?.suspended),
          voucher,
        };
      });
  }

  async resolveFraudFlag(params: {
    checkinId: string;
    action: "dismiss" | "void_voucher" | "suspend_user";
  }): Promise<void> {
    const db = getMockDb();
    const ci = db.checkins.find((c) => c.id === params.checkinId);
    if (!ci) return;
    if (params.action === "dismiss") {
      ci.flags = [];
    } else if (params.action === "void_voucher") {
      const v = db.vouchers.find((item) => item.checkin_id === ci.id);
      if (v) v.expires_at = new Date(0).toISOString();
      ci.flags = [];
    } else if (params.action === "suspend_user") {
      const u = db.profiles.find((p) => p.id === ci.user_id);
      if (u) u.suspended = true;
      ci.flags = [];
    }
  }

  async adminListEntities() {
    const db = getMockDb();
    return {
      places: db.places,
      quests: db.quests,
      collectibles: db.collectibles,
      merchants: db.merchants,
    };
  }

  async adminCreatePlace(
    input: Omit<Place, "id"> & {
      quest_id?: string;
      clue_text?: string;
      is_rainy_day_pick?: boolean;
    }
  ): Promise<Place> {
    const db = getMockDb();
    const { quest_id, clue_text, is_rainy_day_pick, ...placeFields } = input;
    const place: Place = {
      ...placeFields,
      id: `p_${Date.now()}`,
    };
    db.places.push(place);
    if (place.kind === "partner") {
      db.placeQrCodes[place.id] = crypto.randomBytes(6).toString("hex");
    }
    if (quest_id) {
      const quest = db.quests.find((q) => q.id === quest_id);
      if (quest) {
        quest.stops.push({
          quest_id,
          place_id: place.id,
          step_order: quest.stops.length + 1,
          clue_text: clue_text || `Visit ${place.name}.`,
          is_rainy_day_pick: Boolean(is_rainy_day_pick),
        });
      }
    }
    db.version += 1;
    return place;
  }

  async adminCreateCollectible(input: Omit<Collectible, "id">): Promise<Collectible> {
    const db = getMockDb();
    const col: Collectible = { ...input, id: `c_${Date.now()}` };
    db.collectibles.push(col);
    return col;
  }

  async adminCreateQuest(input: Omit<Quest, "id" | "stops">): Promise<Quest> {
    const db = getMockDb();
    const quest: Quest = { ...input, id: `q_${Date.now()}`, stops: [] };
    db.quests.push(quest);
    return quest;
  }

  async adminCreateMerchant(input: Omit<Merchant, "id" | "created_at">): Promise<Merchant> {
    const db = getMockDb();
    const m: Merchant = {
      ...input,
      id: `m_${Date.now()}`,
      created_at: new Date().toISOString(),
    };
    db.merchants.push(m);
    db.merchantSecrets[m.id] = {
      pin: null,
      counterSecretHex: crypto.randomBytes(32).toString("hex"),
    };
    return m;
  }
}
