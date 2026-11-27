"use client";

import Link from "next/link";
import {
  CheckCircle2,
  CloudRain,
  Footprints,
  Gift,
  Lock,
  MapPin,
  QrCode,
  Sparkles,
  Star,
  Unlock,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { interpolate } from "@/lib/i18n";
import {
  bearingToCompass,
  formatDistance,
  getBearingDegrees,
  getDistanceMeters,
} from "@/lib/rules/geofence";
import { Coordinates, NearbyPlaceDTO, Quest } from "@/types/quest";
import { IndoorBadge, LureBadge } from "./LureBadge";

interface QuestDrawerProps {
  quests: Quest[];
  activeQuest: Quest | null;
  places: NearbyPlaceDTO[];
  coords: Coordinates | null;
  selectedPlaceId: string | null;
  rainyOnly: boolean;
  unlockingPlaceId: string | null;
  onSelectQuest: (questId: string) => void;
  onToggleRainy: () => void;
  onSelectPlace: (placeId: string) => void;
  onUnlockLandmark: (place: NearbyPlaceDTO) => void;
}

export function QuestDrawer({
  quests,
  activeQuest,
  places,
  coords,
  selectedPlaceId,
  rainyOnly,
  unlockingPlaceId,
  onSelectQuest,
  onToggleRainy,
  onSelectPlace,
  onUnlockLandmark,
}: QuestDrawerProps) {
  const { t, walkSimEnabled, walkToward, setCoords } = useApp();
  const placeMap = new Map(places.map((p) => [p.id, p]));

  const stops = (activeQuest?.stops || [])
    .slice()
    .sort((a, b) => a.step_order - b.step_order)
    .filter((s) => !rainyOnly || s.is_rainy_day_pick);

  const visitedCount = (activeQuest?.stops || []).filter(
    (s) => placeMap.get(s.place_id)?.visited
  ).length;

  return (
    <section className="flex flex-1 flex-col bg-[#090D16] px-3.5 pt-3 pb-8">
      {/* Quest Selector Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2">
        {quests.map((q) => {
          const active = q.id === activeQuest?.id;
          return (
            <button
              key={q.id}
              type="button"
              onClick={() => onSelectQuest(q.id)}
              className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-extrabold transition border ${
                active
                  ? "border-amber-400 bg-amber-500 text-slate-950"
                  : "border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10"
              }`}
            >
              {q.title}
            </button>
          );
        })}
      </div>

      {/* Quest Meta + Rainy-Day Route Filter (R8) */}
      {activeQuest && (
        <div className="mb-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <Link
                href={`/quest/${activeQuest.slug}`}
                className="text-sm font-black text-white hover:text-amber-300 transition"
              >
                {activeQuest.title}
              </Link>
              <p className="mt-0.5 text-[11px] text-slate-400">
                {visitedCount}/{activeQuest.required_stops} required stops ·{" "}
                {activeQuest.est_minutes} min · +{activeQuest.completion_bonus_xp} bonus XP
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleRainy}
              className={`inline-flex shrink-0 items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition ${
                rainyOnly
                  ? "border-sky-400 bg-sky-500/20 text-sky-200"
                  : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
              }`}
            >
              <CloudRain className="w-3.5 h-3.5" />
              {t.map.rainyDayRoute}
            </button>
          </div>
        </div>
      )}

      {/* Stops List */}
      <div className="space-y-2.5">
        {stops.map((stop) => {
          const place = placeMap.get(stop.place_id);

          // Hidden gem outside 200m reveal radius -> Mystery card!
          if (!place) {
            return (
              <div
                key={stop.place_id}
                className="rounded-2xl border border-dashed border-amber-400/25 bg-amber-500/[0.04] p-3"
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-300">
                    <Lock className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-bold uppercase text-amber-400">
                        Stop {stop.step_order} · {t.map.mysteryStop}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-300">{stop.clue_text}</p>
                  </div>
                </div>
              </div>
            );
          }

          const dist = coords ? getDistanceMeters(coords, place) : place.distance_m;
          const dir = coords
            ? bearingToCompass(getBearingDegrees(coords, place))
            : null;
          const canUnlockLandmark =
            place.kind === "landmark" &&
            !place.visited_today &&
            dist !== null &&
            dist <= place.unlock_radius_m + 30;
          const nearPartner =
            place.kind === "partner" && dist !== null && dist <= 100;
          const selected = place.id === selectedPlaceId;

          return (
            <div
              key={place.id}
              onClick={() => onSelectPlace(place.id)}
              className={`rounded-2xl border p-3 transition cursor-pointer ${
                place.visited
                  ? "border-emerald-500/30 bg-emerald-950/15"
                  : selected
                  ? "border-amber-400/60 bg-slate-900/95"
                  : "border-white/10 bg-slate-900/60 hover:border-white/20"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-black ${
                      place.visited
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40"
                        : place.kind === "partner"
                        ? "bg-amber-500/20 text-amber-300 border border-amber-400/40"
                        : "bg-sky-500/20 text-sky-300 border border-sky-400/40"
                    }`}
                  >
                    {place.visited ? <CheckCircle2 className="w-4 h-4" /> : stop.step_order}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="text-[10px] font-bold uppercase text-slate-400">
                        {place.kind === "partner" ? "Partner" : "Landmark"}
                      </span>
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-white/5 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                        <Sparkles className="w-2.5 h-2.5" />+{place.xp_reward} XP
                      </span>
                      {place.lure_active && (
                        <LureBadge
                          multiplier={place.lure_multiplier}
                          label={place.lure_label}
                        />
                      )}
                      {place.is_indoor && <IndoorBadge />}
                    </div>
                    <Link
                      href={`/place/${place.id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="mt-0.5 block text-sm font-extrabold text-white hover:text-amber-300"
                    >
                      {place.name}
                    </Link>
                  </div>
                </div>

                {dist !== null && (
                  <div className="shrink-0 rounded-lg bg-white/5 px-2 py-1 text-right text-[11px] font-bold tabular-nums text-slate-200">
                    <div>{formatDistance(dist)}</div>
                    <div className="text-[9px] text-slate-400">{dir}</div>
                  </div>
                )}
              </div>

              <p className="mt-2 text-xs text-slate-300">{stop.clue_text}</p>

              {/* Verified Rating & Partner Offer Preview */}
              <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                {place.rating_avg !== null && (
                  <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    {place.rating_avg} ({place.review_count})
                  </span>
                )}
                {place.active_offer && (
                  <span className="inline-flex items-center gap-1 rounded-lg border border-amber-400/25 bg-amber-500/10 px-2 py-0.5 text-amber-200 font-semibold">
                    <Gift className="w-3 h-3 text-amber-400" />
                    {place.active_offer.headline}
                  </span>
                )}
              </div>

              {/* Tiered Action Row (R1) */}
              <div
                className="mt-3 flex flex-wrap items-center gap-1.5"
                onClick={(e) => e.stopPropagation()}
              >
                {place.kind === "landmark" ? (
                  canUnlockLandmark ? (
                    <button
                      type="button"
                      disabled={unlockingPlaceId === place.id}
                      onClick={() => onUnlockLandmark(place)}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-teal-400 to-emerald-400 py-2 text-xs font-black text-slate-950 shadow-md shadow-teal-500/25 animate-pulse"
                    >
                      <Unlock className="w-3.5 h-3.5" />
                      {unlockingPlaceId === place.id
                        ? "Verifying..."
                        : t.map.unlockLandmark}
                    </button>
                  ) : place.visited_today ? (
                    <Link
                      href={`/reveal/${place.id}`}
                      className="flex flex-1 items-center justify-center gap-1 rounded-xl border border-emerald-400/35 bg-emerald-500/10 py-2 text-xs font-bold text-emerald-200"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Visited Today · View Cat
                    </Link>
                  ) : (
                    <span className="flex-1 rounded-xl border border-white/10 bg-white/5 px-2.5 py-2 text-center text-[11px] font-semibold text-slate-300">
                      {interpolate(t.map.walkCloser, {
                        radius: place.unlock_radius_m,
                      })}
                    </span>
                  )
                ) : (
                  <Link
                    href="/scan"
                    className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold transition ${
                      nearPartner
                        ? "bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-md shadow-amber-500/25"
                        : "border border-amber-400/35 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20"
                    }`}
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    {nearPartner ? t.map.scanAtCounter : "Scan Partner Standee QR"}
                  </Link>
                )}

                {walkSimEnabled && (
                  <>
                    <button
                      type="button"
                      onClick={() => walkToward(place, 35)}
                      className="inline-flex items-center gap-1 rounded-xl border border-teal-400/30 bg-teal-500/10 px-2.5 py-2 text-[11px] font-bold text-teal-200 hover:bg-teal-500/20"
                    >
                      <Footprints className="w-3.5 h-3.5" />
                      Walk
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCoords({ lat: place.lat, lng: place.lng, accuracy: 8 })
                      }
                      className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2 py-2 text-[11px] font-semibold text-slate-200 hover:bg-white/10"
                      title="Move walk simulator to this pin"
                    >
                      <MapPin className="w-3.5 h-3.5 text-amber-400" />
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
