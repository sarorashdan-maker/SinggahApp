"use client";

import { useState } from "react";
import { Star, ThumbsUp } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { PublicReview } from "@/types/quest";
import { VerifiedBadge } from "./VerifiedBadge";

export function ReviewList({
  reviews,
  onChanged,
}: {
  reviews: PublicReview[];
  onChanged?: () => void;
}) {
  const { apiFetch, userId } = useApp();
  const [votingId, setVotingId] = useState<string | null>(null);

  if (reviews.length === 0) {
    return (
      <p className="rounded-2xl border border-white/5 bg-white/[0.02] p-4 text-center text-xs text-slate-400">
        No published verified reviews yet. Be the first visitor to share a tip!
      </p>
    );
  }

  const handleVote = async (reviewId: string) => {
    setVotingId(reviewId);
    try {
      await apiFetch("/api/reviews", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewId }),
      });
      onChanged?.();
    } finally {
      setVotingId(null);
    }
  };

  return (
    <div className="space-y-2.5">
      {reviews.map((rev) => (
        <article
          key={rev.id}
          className="rounded-2xl border border-white/10 bg-[#0F172A]/80 p-3.5 space-y-2"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-extrabold text-white">
                  {rev.reviewer_name}
                </span>
                <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                  {rev.reviewer_rank}
                </span>
                {rev.status === "pending" && (
                  <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                    Pending Moderation
                  </span>
                )}
              </div>
              <div className="mt-1">
                <VerifiedBadge visitedDate={rev.visited_date} />
              </div>
            </div>

            <div className="flex items-center gap-0.5 text-amber-400">
              {Array.from({ length: rev.rating }).map((_, idx) => (
                <Star key={idx} className="w-3.5 h-3.5 fill-amber-400" />
              ))}
            </div>
          </div>

          <p className="text-xs leading-relaxed text-slate-200">{rev.body}</p>

          {rev.status === "published" && rev.user_id !== userId && (
            <div className="flex justify-end">
              <button
                type="button"
                disabled={votingId === rev.id}
                onClick={() => handleVote(rev.id)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold transition ${
                  rev.user_voted
                    ? "border-teal-400/50 bg-teal-500/20 text-teal-200"
                    : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                }`}
              >
                <ThumbsUp className="w-3 h-3" />
                Helpful ({rev.helpful_count})
              </button>
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
