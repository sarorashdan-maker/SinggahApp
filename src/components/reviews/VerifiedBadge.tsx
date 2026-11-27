"use client";

import { ShieldCheck } from "lucide-react";

export function VerifiedBadge({ visitedDate }: { visitedDate: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-extrabold text-emerald-300">
      <ShieldCheck className="w-3 h-3" />
      Verified visit · {visitedDate}
    </span>
  );
}
