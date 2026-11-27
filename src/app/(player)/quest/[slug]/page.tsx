"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, CloudRain, Lock, Sparkles } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { IndoorBadge, LureBadge } from "@/components/map/LureBadge";
import { NearbyPlaceDTO, Quest } from "@/types/quest";

export default function QuestDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const { apiFetch, coords, t } = useApp();
  const [quest, setQuest] = useState<Quest | null>(null);
  const [places, setPlaces] = useState<NearbyPlaceDTO[]>([]);
  const [rainyOnly, setRainyOnly] = useState(false);

  useEffect(() => {
    const q = coords ? `?lat=${coords.lat}&lng=${coords.lng}` : "";
    apiFetch(`/api/places/nearby${q}`)
      .then((r) => r.json())
      .then((data) => {
        const found = (data.quests || []).find((item: Quest) => item.slug === slug);
        setQuest(found || null);
        setPlaces(data.places || []);
      })
      .catch(() => {});
  }, [apiFetch, coords, slug]);

  if (!quest) {
    return (
      <div className="p-6 text-center text-xs text-slate-400">
        Loading quest...
      </div>
    );
  }

  const placeMap = new Map(places.map((p) => [p.id, p]));
  const completedCount = quest.stops.filter(
    (s) => placeMap.get(s.place_id)?.visited
  ).length;
  const visibleStops = quest.stops
    .slice()
    .sort((a, b) => a.step_order - b.step_order)
    .filter((s) => !rainyOnly || s.is_rainy_day_pick);

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 py-4 pb-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1 text-xs font-bold text-slate-300 hover:text-amber-300"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Map
      </Link>

      <div className="rounded-3xl border border-amber-400/30 bg-gradient-to-br from-[#131E35] to-[#090D16] p-4">
        <span className="text-[10px] font-black uppercase tracking-wider text-amber-400">
          {quest.city} · {quest.category} · {quest.est_minutes} min
        </span>
        <h1 className="mt-1 text-lg font-black text-white">{quest.title}</h1>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
          {quest.description}
        </p>

        <div className="mt-3 flex items-center justify-between text-xs font-bold">
          <span className="text-teal-300">
            Progress: {completedCount}/{quest.required_stops} stops
          </span>
          <span className="inline-flex items-center gap-1 text-amber-300">
            <Sparkles className="w-3.5 h-3.5" />+{quest.completion_bonus_xp} Bonus XP
          </span>
        </div>
        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-teal-400 to-amber-400"
            style={{
              width: `${Math.min(100, Math.round((completedCount / quest.required_stops) * 100))}%`,
            }}
          />
        </div>
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
          Quest Stops ({visibleStops.length})
        </h2>
        <button
          type="button"
          onClick={() => setRainyOnly((v) => !v)}
          className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-bold ${
            rainyOnly
              ? "border-sky-400 bg-sky-500/20 text-sky-200"
              : "border-white/10 bg-white/5 text-slate-300"
          }`}
        >
          <CloudRain className="w-3.5 h-3.5" />
          {t.map.rainyDayRoute}
        </button>
      </div>

      <div className="space-y-2.5">
        {visibleStops.map((stop) => {
          const p = placeMap.get(stop.place_id);
          if (!p) {
            return (
              <div
                key={stop.place_id}
                className="rounded-2xl border border-dashed border-amber-400/30 bg-white/[0.02] p-3"
              >
                <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                  <Lock className="w-3.5 h-3.5" />
                  Stop {stop.step_order} · Hidden Gem (approach within 200m)
                </div>
                <p className="mt-1 text-xs text-slate-400">{stop.clue_text}</p>
              </div>
            );
          }

          return (
            <Link
              key={p.id}
              href={`/place/${p.id}`}
              className="block rounded-2xl border border-white/10 bg-slate-900/60 p-3 hover:border-amber-400/40 transition"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-xs font-black text-white">
                    {p.visited ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    ) : (
                      stop.step_order
                    )}
                  </span>
                  <span className="text-sm font-bold text-white">{p.name}</span>
                </div>
                <div className="flex items-center gap-1">
                  {p.lure_active && <LureBadge multiplier={p.lure_multiplier} />}
                  {p.is_indoor && <IndoorBadge />}
                </div>
              </div>
              <p className="mt-1.5 text-xs text-slate-400">{stop.clue_text}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
