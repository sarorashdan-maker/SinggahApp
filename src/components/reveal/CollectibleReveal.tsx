"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import {
  Box,
  Compass,
  Flame,
  Gift,
  MessageSquarePlus,
  Sparkles,
  Ticket,
} from "lucide-react";
import { formatVoucherCode } from "@/config/brand";
import { useApp } from "@/components/providers/AppProvider";
import { interpolate } from "@/lib/i18n";
import { NearbyPlaceDTO } from "@/types/quest";
import { MascotBubble } from "./MascotBubble";

interface CollectibleRevealProps {
  place: NearbyPlaceDTO;
  xpAwarded: number;
  lureMultiplier: number;
  firstVisit: boolean;
  voucherCode?: string | null;
  voucherHeadline?: string | null;
  voucherExpiresAt?: string | null;
}

/**
 * R4 Cosmetic Reveal:
 * - Always renders 2D Kuching Cat artwork immediately.
 * - Lazy-loads @google/model-viewer ONLY when place.collectible.model_url is configured,
 *   providing optional "View in your space" via Scene Viewer / Quick Look.
 */
export function CollectibleReveal({
  place,
  xpAwarded,
  lureMultiplier,
  firstVisit,
  voucherCode,
  voucherHeadline,
  voucherExpiresAt,
}: CollectibleRevealProps) {
  const { t } = useApp();
  const modelHostRef = useRef<HTMLDivElement | null>(null);
  const collectible = place.collectible;

  useEffect(() => {
    if (!collectible?.model_url || !modelHostRef.current) return;
    let active = true;
    import("@google/model-viewer/dist/model-viewer.min.js")
      .then(() => {
        if (!active || !modelHostRef.current) return;
        const mv = document.createElement("model-viewer");
        mv.setAttribute("src", collectible.model_url!);
        if (collectible.ios_model_url) {
          mv.setAttribute("ios-src", collectible.ios_model_url);
        }
        mv.setAttribute("alt", collectible.name);
        mv.setAttribute("camera-controls", "");
        mv.setAttribute("auto-rotate", "");
        mv.setAttribute("ar", "");
        mv.setAttribute("ar-modes", "webxr scene-viewer quick-look");
        mv.style.width = "100%";
        mv.style.height = "240px";
        modelHostRef.current.innerHTML = "";
        modelHostRef.current.appendChild(mv);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [collectible]);

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 py-4 pb-10">
      {/* Celebration Card */}
      <div className="relative overflow-hidden rounded-3xl border border-amber-400/45 bg-gradient-to-b from-[#162038] to-[#090D16] p-5 text-center shadow-2xl">
        <div className="holo-foil pointer-events-none absolute inset-0 opacity-20" />
        <div className="relative z-10 flex flex-col items-center">
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/50 px-3 py-1 text-[11px] font-black text-emerald-200">
              <Sparkles className="w-3.5 h-3.5" />
              {firstVisit ? t.unlock.unlockedTitle : t.unlock.repeatVisit}
            </span>
            {lureMultiplier > 1 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-1 text-[11px] font-black text-slate-950">
                <Flame className="w-3.5 h-3.5" />
                {interpolate(t.unlock.lureChip, { mult: lureMultiplier })}
              </span>
            )}
          </div>

          <h1 className="mt-2.5 text-xl font-black text-white">{place.name}</h1>
          {xpAwarded > 0 && (
            <p className="mt-1 text-sm font-black text-amber-300">
              +{xpAwarded} Explorer XP
            </p>
          )}

          {/* 2D Kuching Cat Art (always rendered) + Optional 3D <model-viewer> */}
          {collectible && (
            <div className="mt-4 w-full max-w-[240px]">
              {collectible.model_url ? (
                <div className="space-y-2">
                  <div
                    ref={modelHostRef}
                    className="overflow-hidden rounded-2xl border border-amber-400/40 bg-[#090D16]"
                  />
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-teal-300">
                    <Box className="w-3 h-3" />
                    {t.unlock.viewInSpace} (Scene Viewer / Quick Look)
                  </span>
                </div>
              ) : (
                <img
                  src={collectible.image_url}
                  alt={collectible.name}
                  className="mx-auto h-52 w-52 rounded-3xl border border-amber-400/40 shadow-xl"
                />
              )}
              <div className="mt-3">
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                  {collectible.rarity} · Kuching Cats
                </span>
                <h2 className="mt-1 text-base font-black text-white">
                  {collectible.name}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  {collectible.lore}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Local Guide Mascot Tip */}
      {place.mascot_tip && (
        <MascotBubble tip={place.mascot_tip} venueName={place.short_name} />
      )}

      {/* Partner Voucher Issued Card */}
      {voucherCode && (
        <div className="rounded-2xl border border-amber-400/45 bg-gradient-to-r from-amber-500/15 via-[#10182B] to-teal-500/15 p-4">
          <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-amber-400">
            <Gift className="w-3.5 h-3.5" />
            {t.unlock.voucherIssued}
          </div>
          <p className="mt-1 text-sm font-black text-white">
            {voucherHeadline || place.active_offer?.headline}
          </p>
          <p className="mt-1 text-[11px] text-slate-300">
            {interpolate(t.unlock.showAtCounter, {
              date: voucherExpiresAt
                ? new Date(voucherExpiresAt).toLocaleDateString()
                : "7 days",
            })}
          </p>
          <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-[#090D16] px-3 py-2">
            <span className="font-mono text-sm font-black tracking-wider text-teal-300">
              {formatVoucherCode(voucherCode)}
            </span>
            <Link
              href={`/passport/voucher/${encodeURIComponent(voucherCode)}`}
              className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-black text-slate-950 hover:bg-amber-400"
            >
              <Ticket className="w-3.5 h-3.5" />
              Open Voucher
            </Link>
          </div>
        </div>
      )}

      {/* Action CTAs: Leave Verified Review + Next Stop */}
      <div className="grid grid-cols-2 gap-2.5">
        <Link
          href={`/place/${place.id}#review`}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-teal-400/40 bg-teal-500/15 py-3 text-xs font-extrabold text-teal-200 hover:bg-teal-500/25"
        >
          <MessageSquarePlus className="w-4 h-4" />
          {t.unlock.leaveReview}
        </Link>
        <Link
          href="/"
          className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 py-3 text-xs font-black text-slate-950 hover:bg-amber-400"
        >
          <Compass className="w-4 h-4" />
          {t.unlock.nextStop}
        </Link>
      </div>
    </div>
  );
}
