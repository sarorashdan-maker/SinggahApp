"use client";

import { useState } from "react";
import Link from "next/link";
import { Lock, Send, Star } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";

interface ReviewFormProps {
  placeId: string;
  canReview: boolean;
  hasReviewed: boolean;
  onSubmitted: () => void;
}

export function ReviewForm({
  placeId,
  canReview,
  hasReviewed,
  onSubmitted,
}: ReviewFormProps) {
  const { profile, apiFetch, t } = useApp();
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  if (hasReviewed || submitted) {
    return (
      <div className="rounded-2xl border border-emerald-400/30 bg-emerald-950/20 p-4 text-xs text-emerald-200">
        Thank you! Your verified-visit review has been submitted for ASAI moderation.
      </div>
    );
  }

  if (!canReview) {
    return (
      <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-4 text-xs text-slate-300 flex items-start gap-2.5">
        <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <div>
          <p className="font-bold text-white">Verified Visitors Only</p>
          <p className="mt-0.5 text-slate-400">
            Check in at this spot first (GPS for landmarks, QR standee for partners) to unlock a verified-visit review.
          </p>
        </div>
      </div>
    );
  }

  if (profile?.is_anonymous) {
    return (
      <div className="rounded-2xl border border-amber-400/35 bg-amber-500/10 p-4 text-xs">
        <p className="font-bold text-amber-200">{t.voucher.needsAccount}</p>
        <Link
          href="/account"
          className="mt-2.5 inline-flex rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-black text-slate-950"
        >
          {t.voucher.linkNow}
        </Link>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiFetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ placeId, rating, body }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit review");
      } else {
        setSubmitted(true);
        onSubmitted();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-white/10 bg-[#0F172A] p-4 space-y-3"
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-extrabold text-white">
          Write a Verified Review
        </span>
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setRating(n)}
              aria-label={`${n} stars`}
              className="p-0.5"
            >
              <Star
                className={`w-5 h-5 ${
                  n <= rating
                    ? "fill-amber-400 text-amber-400"
                    : "text-slate-600"
                }`}
              />
            </button>
          ))}
        </div>
      </div>

      <textarea
        rows={3}
        minLength={10}
        maxLength={1000}
        required
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="Share what stood out — food, atmosphere, or tips for fellow explorers (10–1000 chars)..."
        className="w-full rounded-xl border border-white/15 bg-[#090D16] p-3 text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
      />

      {error && (
        <p className="rounded-lg bg-rose-500/15 px-3 py-1.5 text-xs text-rose-200">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting || body.trim().length < 10}
        className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-teal-400 py-2.5 text-xs font-black text-slate-950 hover:bg-teal-300 disabled:opacity-50"
      >
        <Send className="w-3.5 h-3.5" />
        {submitting ? "Submitting..." : "Post Verified Review"}
      </button>
    </form>
  );
}
