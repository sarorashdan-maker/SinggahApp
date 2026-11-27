"use client";

import { Sparkles } from "lucide-react";

export function MascotBubble({
  tip,
  venueName,
}: {
  tip: string;
  venueName: string;
}) {
  return (
    <div className="flex items-start gap-2.5 rounded-2xl border border-amber-400/35 bg-[#0F172A]/90 p-3 shadow-lg">
      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-xl">
        <span role="img" aria-label="Kopi Cat Guide">
          🐱
        </span>
        <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-teal-400 text-slate-950 ring-2 ring-[#0F172A]">
          <Sparkles className="w-2.5 h-2.5" />
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-black uppercase tracking-wider text-amber-400">
          Kopi Cat Tip · {venueName}
        </p>
        <p className="mt-0.5 text-xs leading-relaxed text-slate-200">{tip}</p>
      </div>
    </div>
  );
}
