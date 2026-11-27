"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Gift, QrCode, Sparkles, Star } from "lucide-react";
import { IndoorBadge, LureBadge } from "@/components/map/LureBadge";
import { useApp } from "@/components/providers/AppProvider";
import { MascotBubble } from "@/components/reveal/MascotBubble";
import { ReviewForm } from "@/components/reviews/ReviewForm";
import { ReviewList } from "@/components/reviews/ReviewList";
import { NearbyPlaceDTO, PublicReview } from "@/types/quest";

export default function PlaceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { apiFetch, syncTick } = useApp();
  const [data, setData] = useState<{
    place: NearbyPlaceDTO;
    reviews: PublicReview[];
    canReview: boolean;
    hasReviewed: boolean;
  } | null>(null);

  const load = useCallback(() => {
    apiFetch(`/api/places/${id}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => setData(json))
      .catch(() => {});
  }, [apiFetch, id]);

  useEffect(() => {
    load();
  }, [load, syncTick]);

  if (!data) {
    return (
      <div className="p-6 text-center text-xs text-slate-400">
        Loading place details...
      </div>
    );
  }

  const { place, reviews, canReview, hasReviewed } = data;

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 py-4 pb-10">
      <Link
        href="/"
        className="inline-flex items-center gap-1 text-xs font-bold text-slate-300 hover:text-amber-300"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Explore
      </Link>

      {/* Header Card */}
      <section className="rounded-3xl border border-white/10 bg-[#0F172A] p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-300">
                {place.kind}
              </span>
              {place.is_indoor && <IndoorBadge />}
              {place.lure_active && (
                <LureBadge
                  multiplier={place.lure_multiplier}
                  label={place.lure_label}
                />
              )}
            </div>
            <h1 className="mt-1.5 text-lg font-black text-white">{place.name}</h1>
            {place.rating_avg !== null && (
              <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-bold text-amber-300">
                <Star className="w-3.5 h-3.5 fill-amber-400" />
                {place.rating_avg} · {place.review_count} verified reviews
              </p>
            )}
          </div>
          {place.collectible && (
            <img
              src={place.collectible.image_url}
              alt={place.collectible.name}
              className={`h-16 w-16 rounded-2xl border border-amber-400/40 ${
                place.visited ? "" : "opacity-50 grayscale"
              }`}
            />
          )}
        </div>

        <p className="text-xs leading-relaxed text-slate-300">
          {place.description}
        </p>

        <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
          <Sparkles className="w-4 h-4" />+{place.xp_reward} XP
          {place.collectible && (
            <span className="text-slate-400 font-normal">
              · Unlocks {place.collectible.name}
            </span>
          )}
        </div>
      </section>

      {/* Partner Offer Preview */}
      {place.active_offer && (
        <section className="rounded-2xl border border-amber-400/35 bg-amber-500/10 p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-amber-400">
              <Gift className="w-3.5 h-3.5" />
              Partner Counter Perk
            </span>
            {place.remaining_today !== null && (
              <span className="rounded-full bg-black/40 px-2 py-0.5 text-[10px] font-bold text-teal-300">
                {place.remaining_today} left today
              </span>
            )}
          </div>
          <p className="text-sm font-black text-white">
            {place.active_offer.headline}
          </p>
          {place.active_offer.terms && (
            <p className="text-[11px] text-slate-300">{place.active_offer.terms}</p>
          )}
          <Link
            href="/scan"
            className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-500 py-2.5 text-xs font-black text-slate-950 hover:bg-amber-400"
          >
            <QrCode className="w-4 h-4" />
            Scan Venue Standee QR to Claim
          </Link>
        </section>
      )}

      {place.mascot_tip && (
        <MascotBubble tip={place.mascot_tip} venueName={place.short_name} />
      )}

      {/* Verified-Visit Reviews Section */}
      <section id="review" className="space-y-3 pt-1">
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
          Verified-Visit Reviews ({reviews.length})
        </h2>
        <ReviewForm
          placeId={place.id}
          canReview={canReview}
          hasReviewed={hasReviewed}
          onSubmitted={load}
        />
        <ReviewList reviews={reviews} onChanged={load} />
      </section>
    </div>
  );
}
