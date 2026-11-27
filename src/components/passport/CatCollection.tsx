"use client";

import { Lock } from "lucide-react";
import { Collectible, UserCollectible } from "@/types/quest";

export function CatCollection({
  collectibles,
  unlocked,
}: {
  collectibles: Collectible[];
  unlocked: UserCollectible[];
}) {
  const unlockedSet = new Set(unlocked.map((u) => u.collectible_id));

  return (
    <div className="grid grid-cols-3 gap-2.5">
      {collectibles.map((cat) => {
        const owned = unlockedSet.has(cat.id);
        return (
          <div
            key={cat.id}
            className={`relative overflow-hidden rounded-2xl border p-2 text-center transition ${
              owned
                ? "border-amber-400/45 bg-[#10182B] shadow-md shadow-amber-500/10"
                : "border-dashed border-white/10 bg-white/[0.02]"
            }`}
          >
            {owned && (
              <div className="holo-foil pointer-events-none absolute inset-0 opacity-20" />
            )}
            <div className="relative z-10 flex flex-col items-center">
              {owned ? (
                <img
                  src={cat.image_url}
                  alt={cat.name}
                  className="h-20 w-20 rounded-xl border border-amber-400/40"
                />
              ) : (
                <div className="relative flex h-20 w-20 items-center justify-center rounded-xl bg-slate-900/90 border border-white/5">
                  <img
                    src={cat.image_url}
                    alt="Locked Kuching Cat"
                    className="h-16 w-16 opacity-15 grayscale contrast-200"
                  />
                  <Lock className="absolute w-5 h-5 text-slate-500" />
                </div>
              )}
              <span
                className={`mt-1.5 line-clamp-1 text-[11px] font-extrabold ${
                  owned ? "text-white" : "text-slate-500"
                }`}
              >
                {owned ? cat.name : "???"}
              </span>
              <span
                className={`text-[9px] font-bold uppercase ${
                  cat.rarity === "legendary"
                    ? "text-amber-400"
                    : cat.rarity === "rare"
                    ? "text-teal-300"
                    : "text-slate-400"
                }`}
              >
                {cat.rarity}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
