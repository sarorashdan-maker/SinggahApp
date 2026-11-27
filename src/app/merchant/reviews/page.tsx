"use client";

import { useEffect, useState } from "react";
import { MessageSquare, Star } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { VerifiedBadge } from "@/components/reviews/VerifiedBadge";
import { PublicReview } from "@/types/quest";

export default function MerchantReviewsPage() {
  const { apiFetch, syncTick } = useApp();
  const [reviews, setReviews] = useState<PublicReview[]>([]);

  useEffect(() => {
    apiFetch("/api/merchant/stats", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setReviews(d?.reviews || []))
      .catch(() => {});
  }, [apiFetch, syncTick]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-base font-black text-white">
          <MessageSquare className="w-4 h-4 text-amber-400" />
          Verified Visitor Reviews ({reviews.length})
        </h1>
        <p className="text-xs text-slate-400">
          Read-only during pilot. Every review is tied to a real QR standee check-in and moderated by ASAI.
        </p>
      </div>

      {reviews.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#0F172A] p-8 text-center text-xs text-slate-400">
          No published reviews yet.
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((r) => (
            <div
              key={r.id}
              className="rounded-2xl border border-white/10 bg-[#0F172A] p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-extrabold text-white">
                    {r.reviewer_name}
                  </span>
                  <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                    {r.reviewer_rank}
                  </span>
                  <VerifiedBadge visitedDate={r.visited_date} />
                </div>
                <div className="flex items-center gap-0.5 text-amber-400">
                  {Array.from({ length: r.rating }).map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                  ))}
                </div>
              </div>
              <p className="text-xs leading-relaxed text-slate-200">{r.body}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
