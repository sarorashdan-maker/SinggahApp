"use client";

import { Flame, Umbrella } from "lucide-react";

export function LureBadge({
  multiplier,
  label,
}: {
  multiplier: number;
  label?: string | null;
}) {
  if (multiplier <= 1) return null;
  return (
    <span
      title={label || "Off-peak XP Lure active"}
      className="inline-flex items-center gap-0.5 rounded-full border border-amber-300/60 bg-gradient-to-r from-amber-500 to-orange-500 px-2 py-0.5 text-[10px] font-black text-slate-950 shadow-sm shadow-amber-500/40 animate-lure-pulse"
    >
      <Flame className="w-3 h-3" />
      {multiplier}X XP
    </span>
  );
}

export function IndoorBadge() {
  return (
    <span
      title="Indoor / Rainy-day friendly"
      className="inline-flex items-center gap-0.5 rounded-full border border-sky-400/35 bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-bold text-sky-300"
    >
      <Umbrella className="w-2.5 h-2.5" />
      Indoor
    </span>
  );
}
