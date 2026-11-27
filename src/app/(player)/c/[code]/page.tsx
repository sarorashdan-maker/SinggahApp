"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Compass, QrCode, Sparkles } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { StateScreen } from "@/components/ui/StateScreen";
import { trackClientEvent } from "@/lib/analytics";

/**
 * Standee QR Landing Route (/c/[code]):
 * Primary player acquisition channel — brand-new visitors scanning a physical table tent
 * check in and reach their Kuching Cat reveal + partner voucher within 2 taps.
 */
export default function StandeeCheckinPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = use(params);
  const router = useRouter();
  const { apiFetch, coords, refreshProfile, notifyDataChanged, t } = useApp();

  const [state, setState] = useState<
    "checking" | "already_today" | "invalid" | "error"
  >("checking");
  const [placeId, setPlaceId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    trackClientEvent("app_open", { utm_source: "standee_qr", code });

    async function runCheckin() {
      try {
        const res = await apiFetch("/api/checkin/qr", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code,
            lat: coords?.lat ?? null,
            lng: coords?.lng ?? null,
            accuracy: coords?.accuracy ?? null,
          }),
        });
        const data = await res.json();
        if (!active) return;

        if (data.status === "unlocked") {
          await refreshProfile();
          notifyDataChanged();
          const qs = new URLSearchParams({
            xp: String(data.xp || 0),
            mult: String(data.lure_multiplier || 1),
            first: data.first_visit ? "1" : "0",
          });
          if (data.voucher?.code) {
            qs.set("voucher", data.voucher.code);
            qs.set("headline", data.voucher.headline);
            qs.set("expires", data.voucher.expires_at);
          }
          router.replace(`/reveal/${data.place_id}?${qs.toString()}`);
          return;
        }

        if (data.status === "already_checked_in_today") {
          setPlaceId(data.place_id || null);
          setState("already_today");
          return;
        }

        if (data.status === "invalid_qr") {
          setState("invalid");
          return;
        }

        setState("error");
      } catch {
        if (active) setState("error");
      }
    }

    runCheckin();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  if (state === "checking") {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400 animate-pulse">
          <QrCode className="w-7 h-7" />
        </div>
        <h1 className="text-base font-black text-white">
          Verifying Partner Standee...
        </h1>
        <p className="text-xs text-slate-400">
          Unlocking your Kuching Cat stamp and partner perk.
        </p>
      </div>
    );
  }

  if (state === "already_today") {
    return (
      <div className="p-5">
        <StateScreen
          variant="empty"
          title="Already Visited Today!"
          description={t.unlock.alreadyVisitedToday}
          action={
            <div className="flex gap-2">
              {placeId && (
                <Link
                  href={`/reveal/${placeId}`}
                  className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-amber-500 py-2.5 text-xs font-black text-slate-950"
                >
                  <Sparkles className="w-3.5 h-3.5" /> View Reveal
                </Link>
              )}
              <Link
                href="/"
                className="flex flex-1 items-center justify-center gap-1 rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-bold text-white"
              >
                <Compass className="w-3.5 h-3.5" /> Explore
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="p-5">
      <StateScreen
        variant="error"
        title={state === "invalid" ? "QR Code Inactive" : "Check-In Error"}
        description={
          state === "invalid"
            ? t.errors.invalidQr
            : "We could not complete your check-in. Please check your connection and try scanning again."
        }
        action={
          <Link
            href="/scan"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-black text-slate-950"
          >
            <CheckCircle2 className="w-3.5 h-3.5" /> Try Scanning Again
          </Link>
        }
      />
    </div>
  );
}
