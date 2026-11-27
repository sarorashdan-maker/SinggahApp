"use client";

import { Suspense, use, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CollectibleReveal } from "@/components/reveal/CollectibleReveal";
import { useApp } from "@/components/providers/AppProvider";
import { NearbyPlaceDTO } from "@/types/quest";

function RevealInner({ placeId }: { placeId: string }) {
  const searchParams = useSearchParams();
  const { apiFetch } = useApp();
  const [place, setPlace] = useState<NearbyPlaceDTO | null>(null);

  useEffect(() => {
    apiFetch(`/api/places/${placeId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setPlace(d?.place || null))
      .catch(() => {});
  }, [apiFetch, placeId]);

  if (!place) {
    return (
      <div className="p-8 text-center text-xs text-slate-400">
        Loading your Kuching Cat reveal...
      </div>
    );
  }

  return (
    <CollectibleReveal
      place={place}
      xpAwarded={Number(searchParams.get("xp") || place.xp_reward)}
      lureMultiplier={Number(searchParams.get("mult") || 1)}
      firstVisit={searchParams.get("first") !== "0"}
      voucherCode={searchParams.get("voucher")}
      voucherHeadline={searchParams.get("headline")}
      voucherExpiresAt={searchParams.get("expires")}
    />
  );
}

export default function RevealPage({
  params,
}: {
  params: Promise<{ placeId: string }>;
}) {
  const { placeId } = use(params);
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-xs text-slate-400">
          Opening reveal...
        </div>
      }
    >
      <RevealInner placeId={placeId} />
    </Suspense>
  );
}
