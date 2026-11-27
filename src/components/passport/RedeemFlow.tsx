"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { KeyRound, Mail, QrCode, ShieldAlert, ShieldCheck } from "lucide-react";
import { BRAND, formatVoucherCode } from "@/config/brand";
import { useApp } from "@/components/providers/AppProvider";
import { interpolate } from "@/lib/i18n";
import { Merchant, Place, Voucher } from "@/types/quest";
import { PinPad } from "./PinPad";
import { RedeemedSeal } from "./RedeemedSeal";

interface RedeemFlowProps {
  voucher: Voucher;
  place: Place;
  merchant: Merchant;
  remainingToday: number;
  initialCounterToken?: string | null;
  onRedeemed: (updated: Voucher) => void;
}

export function RedeemFlow({
  voucher,
  place,
  merchant,
  remainingToday,
  initialCounterToken,
  onRedeemed,
}: RedeemFlowProps) {
  const { profile, apiFetch, refreshProfile, notifyDataChanged, t } = useApp();

  const [mode, setMode] = useState<"choose" | "scan_qr" | "pin">("choose");
  const [pin, setPin] = useState("");
  const [manualToken, setManualToken] = useState(initialCounterToken || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [redeemedAt, setRedeemedAt] = useState<string | null>(voucher.redeemed_at);

  // Inline quick email link for anonymous guests (R6)
  const [linkEmail, setLinkEmail] = useState("");
  const scannerRef = useRef<{ stop: () => Promise<void>; clear: () => void } | null>(null);
  const scannerHostId = "kq-redeem-counter-scanner";

  const isExpired =
    !redeemedAt && new Date(voucher.expires_at).getTime() < Date.now();

  const submitRedemption = async (payload: {
    method: "staff_qr" | "staff_pin";
    token?: string;
    pin?: string;
  }) => {
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch("/api/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: voucher.code, ...payload }),
      });
      const data = await res.json();
      if (data.status === "redeemed") {
        const ts = data.redeemed_at || new Date().toISOString();
        setRedeemedAt(ts);
        notifyDataChanged();
        onRedeemed(data.voucher || { ...voucher, redeemed_at: ts });
        return;
      }

      // Map every §8 error state cleanly
      switch (data.status) {
        case "account_required":
          setError(t.voucher.needsAccount);
          break;
        case "already_used":
          setRedeemedAt(data.redeemed_at || new Date().toISOString());
          break;
        case "expired":
          setError("This voucher has expired.");
          break;
        case "cap_reached":
          setError(
            interpolate(t.voucher.capReached, {
              date: new Date(voucher.expires_at).toLocaleDateString(),
            })
          );
          break;
        case "wrong_merchant":
          setError(
            interpolate(t.voucher.wrongMerchant, {
              venue: data.venue_name || place.name,
            })
          );
          break;
        case "pin_locked":
        case "voucher_locked":
          setError(t.voucher.pinLocked);
          break;
        case "invalid_token":
          setError("Counter QR code expired or invalid. Scan the live counter screen again.");
          break;
        case "invalid_pin":
          setError("Incorrect staff PIN. Try again or scan the live counter screen.");
          setPin("");
          break;
        case "pin_not_set":
          setError("PIN redemption is turned off for this venue. Scan the counter screen instead.");
          break;
        default:
          setError(data.error || "Could not redeem voucher.");
      }
    } catch {
      setError(t.errors.offline);
    } finally {
      setBusy(false);
    }
  };

  // Mount camera scanner ONLY when user enters scan_qr mode (R3)
  useEffect(() => {
    if (mode !== "scan_qr") return;
    let active = true;
    import("html5-qrcode")
      .then(async ({ Html5Qrcode }) => {
        if (!active) return;
        const qr = new Html5Qrcode(scannerHostId);
        scannerRef.current = qr;
        await qr.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 200, height: 200 } },
          (decoded) => {
            qr.stop().catch(() => {});
            submitRedemption({ method: "staff_qr", token: decoded.trim() });
          },
          () => {}
        );
      })
      .catch(() => {
        if (active) setError(t.errors.cameraDenied);
      });

    return () => {
      active = false;
      const inst = scannerRef.current;
      scannerRef.current = null;
      if (inst) {
        inst.stop().then(() => inst.clear()).catch(() => {});
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  if (redeemedAt) {
    return (
      <RedeemedSeal
        merchantName={merchant.business_name}
        headline={voucher.headline_snapshot}
        voucherCode={voucher.code}
        redeemedAt={redeemedAt}
      />
    );
  }

  if (isExpired) {
    return (
      <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 text-center">
        <span className="rounded-full bg-slate-700 px-3 py-1 text-xs font-black text-slate-300">
          EXPIRED
        </span>
        <h2 className="mt-3 text-base font-black text-slate-300 line-through">
          {voucher.headline_snapshot}
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Expired on {new Date(voucher.expires_at).toLocaleDateString()}.
        </p>
      </div>
    );
  }

  // R6: Require linked account before redeeming
  if (profile?.is_anonymous) {
    return (
      <div className="rounded-3xl border border-amber-400/40 bg-[#0F172A] p-5 space-y-3">
        <div className="flex items-center gap-2 text-amber-300 font-black text-sm">
          <ShieldAlert className="w-5 h-5" />
          Account Required to Redeem
        </div>
        <p className="text-xs leading-relaxed text-slate-300">
          {t.voucher.needsAccount}
        </p>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!linkEmail.includes("@")) return;
            setBusy(true);
            const res = await apiFetch("/api/account", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ email: linkEmail, visitor_type: "local" }),
            });
            setBusy(false);
            if (res.ok) {
              await refreshProfile();
              notifyDataChanged();
            }
          }}
          className="space-y-2.5"
        >
          <input
            type="email"
            required
            value={linkEmail}
            onChange={(e) => setLinkEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-xl border border-white/15 bg-[#090D16] px-3.5 py-2.5 text-xs text-white focus:border-amber-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-500 py-2.5 text-xs font-black text-slate-950"
          >
            <Mail className="w-4 h-4" />
            {t.voucher.linkNow}
          </button>
        </form>
        <Link
          href="/account"
          className="block text-center text-[11px] font-semibold text-slate-400 hover:text-white"
        >
          Or manage account settings →
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Frozen Voucher Summary */}
      <div className="rounded-3xl border border-amber-400/40 bg-gradient-to-br from-[#141F36] to-[#090D16] p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-black uppercase tracking-wider text-amber-400">
            {place.name}
          </span>
          <span className="rounded-full border border-teal-400/35 bg-teal-500/15 px-2.5 py-0.5 text-[10px] font-bold text-teal-200">
            {interpolate(t.voucher.leftToday, { n: remainingToday })}
          </span>
        </div>
        <h1 className="mt-1.5 text-lg font-black text-white">
          {voucher.headline_snapshot}
        </h1>
        {voucher.terms_snapshot && (
          <p className="mt-1 text-xs text-slate-300">{voucher.terms_snapshot}</p>
        )}
        <div className="mt-3 flex items-center justify-between rounded-xl bg-[#090D16] px-3 py-2 border border-white/10">
          <span className="font-mono text-sm font-black tracking-widest text-amber-300">
            {formatVoucherCode(voucher.code)}
          </span>
          <span className="text-[10px] text-slate-400">
            Expires {new Date(voucher.expires_at).toLocaleDateString()}
          </span>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-950/50 p-3 text-xs font-semibold text-rose-200">
          {error}
        </div>
      )}

      {/* T3 Primary (Staff Counter QR) & Fallback (4-digit Staff PIN) */}
      {mode === "choose" && (
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => {
              setError(null);
              setMode("scan_qr");
            }}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-teal-400 to-emerald-400 py-3.5 text-xs font-black text-slate-950 shadow-lg shadow-teal-500/20"
          >
            <QrCode className="w-4 h-4" />
            {t.voucher.redeemAtCounter}
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setMode("pin");
            }}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-amber-400/40 bg-amber-500/10 py-3 text-xs font-extrabold text-amber-200 hover:bg-amber-500/20"
          >
            <KeyRound className="w-4 h-4" />
            {t.voucher.staffEnterPin}
          </button>
        </div>
      )}

      {mode === "scan_qr" && (
        <div className="rounded-3xl border border-teal-400/40 bg-[#0F172A] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-teal-300">
              Scan Live Staff Counter Screen
            </span>
            <button
              type="button"
              onClick={() => setMode("choose")}
              className="text-[11px] font-bold text-slate-400 hover:text-white"
            >
              Cancel
            </button>
          </div>
          <div id={scannerHostId} className="min-h-[210px] overflow-hidden rounded-2xl bg-black" />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (manualToken.trim()) {
                submitRedemption({ method: "staff_qr", token: manualToken.trim() });
              }
            }}
            className="space-y-2"
          >
            <label className="block text-[10px] font-bold uppercase text-slate-400">
              Or Paste Counter Token (RDM:...)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={manualToken}
                onChange={(e) => setManualToken(e.target.value)}
                placeholder="RDM:..."
                className="flex-1 rounded-xl border border-white/15 bg-[#090D16] px-3 py-2 font-mono text-[11px] text-white"
              />
              <button
                type="submit"
                disabled={busy || !manualToken.trim()}
                className="rounded-xl bg-teal-400 px-3 py-2 text-xs font-black text-slate-950 disabled:opacity-50"
              >
                Verify
              </button>
            </div>
          </form>
        </div>
      )}

      {mode === "pin" && (
        <div className="rounded-3xl border border-amber-400/40 bg-[#0F172A] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-black text-amber-300">
              <ShieldCheck className="w-4 h-4" />
              Hand Phone to Staff for 4-Digit PIN
            </span>
            <button
              type="button"
              onClick={() => {
                setPin("");
                setMode("choose");
              }}
              className="text-[11px] font-bold text-slate-400 hover:text-white"
            >
              Back
            </button>
          </div>
          {BRAND.devToolsEnabled && (
            <p className="rounded-lg bg-teal-500/10 border border-teal-400/30 px-2.5 py-1.5 text-[10px] text-teal-200">
              Demo mode staff PIN: <span className="font-mono font-black">2468</span>
            </p>
          )}
          <PinPad
            value={pin}
            disabled={busy}
            onChange={setPin}
            onSubmit={(entered) => submitRedemption({ method: "staff_pin", pin: entered })}
          />
        </div>
      )}
    </div>
  );
}
