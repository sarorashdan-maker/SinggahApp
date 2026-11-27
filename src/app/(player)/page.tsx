"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Compass, MapPin, ShieldCheck, X } from "lucide-react";
import { QuestDrawer } from "@/components/map/QuestDrawer";
import { RadarMap } from "@/components/map/RadarMap";
import { useApp } from "@/components/providers/AppProvider";
import { StateScreen } from "@/components/ui/StateScreen";
import { trackClientEvent } from "@/lib/analytics";
import { NearbyPlaceDTO, Quest } from "@/types/quest";

export default function ExploreMapPage() {
  const router = useRouter();
  const {
    coords,
    gpsStatus,
    walkSimEnabled,
    setCoords,
    requestLiveGps,
    dismissLocationExplainer,
    locationExplainerSeen,
    syncTick,
    notifyDataChanged,
    refreshProfile,
    apiFetch,
    t,
  } = useApp();

  const [quests, setQuests] = useState<Quest[]>([]);
  const [places, setPlaces] = useState<NearbyPlaceDTO[]>([]);
  const [activeQuestId, setActiveQuestId] = useState<string | null>(null);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [rainyOnly, setRainyOnly] = useState(false);
  const [unlockingPlaceId, setUnlockingPlaceId] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  const fetchNearby = useCallback(async () => {
    const query = coords ? `?lat=${coords.lat}&lng=${coords.lng}` : "";
    try {
      const res = await apiFetch(`/api/places/nearby${query}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setQuests(data.quests || []);
        setPlaces(data.places || []);
        setActiveQuestId((prev) => prev || data.quests?.[0]?.id || null);
      }
    } catch {}
  }, [apiFetch, coords]);

  useEffect(() => {
    fetchNearby();
  }, [fetchNearby, syncTick]);

  // Refetch on focus & every 60s (fallback if Realtime socket drops, §4.1)
  useEffect(() => {
    trackClientEvent("app_open", { utm_source: "organic" });
    const onFocus = () => fetchNearby();
    window.addEventListener("focus", onFocus);
    const interval = setInterval(fetchNearby, 60_000);
    return () => {
      window.removeEventListener("focus", onFocus);
      clearInterval(interval);
    };
  }, [fetchNearby]);

  const activeQuest =
    quests.find((q) => q.id === activeQuestId) || quests[0] || null;

  const handleUnlockLandmark = async (place: NearbyPlaceDTO) => {
    if (!coords) {
      setBanner(t.errors.gpsDenied);
      return;
    }
    setUnlockingPlaceId(place.id);
    setBanner(null);
    try {
      const res = await apiFetch("/api/checkin/gps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          placeId: place.id,
          lat: coords.lat,
          lng: coords.lng,
          accuracy: coords.accuracy ?? 12,
        }),
      });
      const data = await res.json();
      if (data.status === "unlocked") {
        await refreshProfile();
        notifyDataChanged();
        router.push(
          `/reveal/${place.id}?xp=${data.xp || 0}&mult=${data.lure_multiplier || 1}&first=${data.first_visit ? "1" : "0"}`
        );
      } else if (data.status === "already_checked_in_today") {
        setBanner(t.unlock.alreadyVisitedToday);
      } else if (data.status === "qr_required") {
        setBanner(t.map.scanAtCounter);
      } else if (data.status === "accuracy_too_low") {
        setBanner(t.errors.gpsWeak);
      } else if (data.status === "too_far") {
        setBanner(`You are ${data.distance_m}m away — get within ${place.unlock_radius_m}m.`);
      } else {
        setBanner(data.error || "Could not unlock right now.");
      }
    } finally {
      setUnlockingPlaceId(null);
    }
  };

  return (
    <div className="flex flex-1 flex-col">
      {/* PDPA Location Explainer before browser geolocation prompt (R9) */}
      {!walkSimEnabled && !locationExplainerSeen && gpsStatus === "prompt" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-[380px] rounded-3xl border border-teal-400/35 bg-[#0F172A] p-5 shadow-2xl">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-500/15 text-teal-300">
              <MapPin className="w-6 h-6" />
            </div>
            <h2 className="mt-3 text-base font-black text-white">
              {t.map.locationTitle}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              {t.map.locationBody}
            </p>
            <div className="mt-3 flex items-center gap-1.5 rounded-xl bg-white/5 px-3 py-2 text-[11px] text-teal-200">
              <ShieldCheck className="w-4 h-4 shrink-0 text-teal-400" />
              <span>Coordinates stored only at check-in moments.</span>
            </div>
            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={requestLiveGps}
                className="w-full rounded-xl bg-teal-400 py-2.5 text-xs font-black text-slate-950 hover:bg-teal-300"
              >
                {t.map.allowLocation}
              </button>
              <button
                type="button"
                onClick={dismissLocationExplainer}
                className="w-full rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-bold text-slate-300 hover:bg-white/10"
              >
                {t.map.continueWithoutLocation}
              </button>
            </div>
          </div>
        </div>
      )}

      {banner && (
        <div className="mx-3 mt-2 flex items-center justify-between gap-2 rounded-xl border border-amber-400/40 bg-amber-950/60 px-3 py-2 text-xs text-amber-100">
          <span>{banner}</span>
          <button type="button" onClick={() => setBanner(null)}>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <RadarMap
        places={places}
        activeQuest={activeQuest}
        coords={coords}
        selectedPlaceId={selectedPlaceId}
        rainyOnly={rainyOnly}
        walkSimEnabled={walkSimEnabled}
        gpsStatus={gpsStatus}
        onSelectPlace={setSelectedPlaceId}
        onTeleport={setCoords}
      />

      {gpsStatus === "denied" && (
        <div className="px-3.5 pt-3">
          <StateScreen
            variant="gps"
            title="Location Off — List & QR Mode"
            description={t.errors.gpsDenied}
            action={
              <button
                type="button"
                onClick={requestLiveGps}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-400 px-4 py-2 text-xs font-black text-slate-950"
              >
                <Compass className="w-3.5 h-3.5" />
                Retry Location
              </button>
            }
          />
        </div>
      )}

      <QuestDrawer
        quests={quests}
        activeQuest={activeQuest}
        places={places}
        coords={coords}
        selectedPlaceId={selectedPlaceId}
        rainyOnly={rainyOnly}
        unlockingPlaceId={unlockingPlaceId}
        onSelectQuest={setActiveQuestId}
        onToggleRainy={() => setRainyOnly((v) => !v)}
        onSelectPlace={setSelectedPlaceId}
        onUnlockLandmark={handleUnlockLandmark}
      />
    </div>
  );
}
