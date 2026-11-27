"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Star, X } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { VerifiedBadge } from "@/components/reviews/VerifiedBadge";
import { PublicReview, ReviewStatus } from "@/types/quest";

type AdminReview = PublicReview & { place_name: string };

export default function AdminReviewsPage() {
  const { apiFetch, notifyDataChanged } = useApp();
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [filter, setFilter] = useState<ReviewStatus>("pending");

  const load = useCallback(async () => {
    const res = await apiFetch("/api/admin", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      setReviews(json.reviews || []);
    }
  }, [apiFetch]);

  useEffect(() => {
    load();
  }, [load]);

  const handleModerate = async (reviewId: string, status: ReviewStatus) => {
    await apiFetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "moderate_review", reviewId, status }),
    });
    notifyDataChanged();
    load();
  };

  const shown = reviews.filter((r) => r.status === filter);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-base font-black text-white">
          Verified Review Moderation Queue
        </h1>
        <div className="flex gap-1 rounded-xl bg-white/5 p-1 text-xs font-bold">
          {(["pending", "published", "rejected"] as ReviewStatus[]).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilter(st)}
              className={`rounded-lg px-3 py-1 capitalize ${
                filter === st
                  ? "bg-purple-500 text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {st} ({reviews.filter((r) => r.status === st).length})
            </button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#0F172A] p-8 text-center text-xs text-slate-400">
          No {filter} reviews right now.
        </div>
      ) : (
        <div className="space-y-3">
          {shown.map((r) => (
            <div
              key={r.id}
              className="rounded-2xl border border-white/10 bg-[#0F172A] p-4 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-black text-amber-300">
                    {r.place_name}
                  </span>
                  <span className="text-xs font-bold text-white">
                    · {r.reviewer_name}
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

              <div className="flex items-center gap-2 pt-1">
                {r.status !== "published" && (
                  <button
                    type="button"
                    onClick={() => handleModerate(r.id, "published")}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-black text-slate-950 hover:bg-emerald-400"
                  >
                    <Check className="w-3.5 h-3.5" /> Publish
                  </button>
                )}
                {r.status !== "rejected" && (
                  <button
                    type="button"
                    onClick={() => handleModerate(r.id, "rejected")}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-200 hover:bg-rose-500/25"
                  >
                    <X className="w-3.5 h-3.5" /> Reject
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
