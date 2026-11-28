"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, MapPin, Plus } from "lucide-react";
import { formatMYR } from "@/config/brand";
import { useApp } from "@/components/providers/AppProvider";
import { Collectible, Merchant, Place, Quest } from "@/types/quest";

export default function AdminPlacesCrudPage() {
  const { apiFetch, notifyDataChanged } = useApp();
  const [places, setPlaces] = useState<Place[]>([]);
  const [quests, setQuests] = useState<Quest[]>([]);
  const [collectibles, setCollectibles] = useState<Collectible[]>([]);
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  // Add Place Form (Gate 6: add place + quest stop + collectible from UI)
  const [name, setName] = useState("");
  const [shortName, setShortName] = useState("");
  const [kind, setKind] = useState<"landmark" | "partner">("landmark");
  const [lat, setLat] = useState(1.5588);
  const [lng, setLng] = useState(110.3468);
  const [radius, setRadius] = useState(75);
  const [isIndoor, setIsIndoor] = useState(true);
  const [isHidden, setIsHidden] = useState(false);
  const [questId, setQuestId] = useState("");
  const [collectibleId, setCollectibleId] = useState("");
  const [merchantId, setMerchantId] = useState("");
  const [clueText, setClueText] = useState("");

  const load = useCallback(async () => {
    const res = await apiFetch("/api/admin", { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    setPlaces(data.places || []);
    setQuests(data.quests || []);
    setCollectibles(data.collectibles || []);
    setMerchants(data.merchants || []);
    setQuestId((prev) => prev || data.quests?.[0]?.id || "");
    setCollectibleId((prev) => prev || data.collectibles?.[0]?.id || "");
    setMerchantId((prev) => prev || data.merchants?.[0]?.id || "");
  }, [apiFetch]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreatePlace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const res = await apiFetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create_place",
        payload: {
          name: name.trim(),
          short_name: (shortName || name).trim(),
          description: `Curated Kuching pilot stop: ${name.trim()}.`,
          mascot_tip: "Added by ASAI pilot operations.",
          kind,
          merchant_id: kind === "partner" ? merchantId : null,
          is_hidden_gem: isHidden,
          lat: Number(lat),
          lng: Number(lng),
          unlock_radius_m: Number(radius),
          reveal_radius_m: 200,
          is_indoor: isIndoor,
          collectible_id: collectibleId || null,
          xp_reward: kind === "partner" ? 150 : 100,
          photo_url: null,
          is_active: true,
          quest_id: questId || undefined,
          clue_text: clueText || undefined,
          is_rainy_day_pick: isIndoor,
        },
      }),
    });

    if (res.ok) {
      setName("");
      setShortName("");
      setClueText("");
      notifyDataChanged();
      await load();
      setMsg("New place & quest stop published! It is now live on the player map.");
    }
  };

  return (
    <div className="space-y-6">
      {msg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-950/40 px-4 py-2.5 text-xs font-bold text-emerald-200">
          <CheckCircle2 className="w-4 h-4" />
          {msg}
        </div>
      )}

      {/* Add Place + Quest Stop Form */}
      <form
        onSubmit={handleCreatePlace}
        className="rounded-2xl border border-white/10 bg-[#0F172A] p-5 space-y-3"
      >
        <h1 className="flex items-center gap-2 text-sm font-black text-white">
          <MapPin className="w-4 h-4 text-purple-400" />
          Add Place &amp; Attach to Quest
        </h1>

        <div className="grid gap-3 sm:grid-cols-3">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Place name (e.g. Brooke Gallery)"
            className="rounded-xl border border-white/15 bg-[#090D16] px-3 py-2 text-xs text-white"
          />
          <input
            type="text"
            value={shortName}
            onChange={(e) => setShortName(e.target.value)}
            placeholder="Short map label"
            className="rounded-xl border border-white/15 bg-[#090D16] px-3 py-2 text-xs text-white"
          />
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as "landmark" | "partner")}
            className="rounded-xl border border-white/15 bg-[#090D16] px-3 py-2 text-xs text-white"
          >
            <option value="landmark">Landmark (T1 GPS)</option>
            <option value="partner">Partner Venue (T2 QR)</option>
          </select>

          <input
            type="number"
            step="0.0001"
            value={lat}
            onChange={(e) => setLat(Number(e.target.value))}
            placeholder="Latitude"
            className="rounded-xl border border-white/15 bg-[#090D16] px-3 py-2 font-mono text-xs text-white"
          />
          <input
            type="number"
            step="0.0001"
            value={lng}
            onChange={(e) => setLng(Number(e.target.value))}
            placeholder="Longitude"
            className="rounded-xl border border-white/15 bg-[#090D16] px-3 py-2 font-mono text-xs text-white"
          />
          <input
            type="number"
            min={30}
            max={300}
            value={radius}
            onChange={(e) => setRadius(Number(e.target.value))}
            placeholder="Unlock radius (m)"
            className="rounded-xl border border-white/15 bg-[#090D16] px-3 py-2 text-xs text-white"
          />

          <select
            value={questId}
            onChange={(e) => setQuestId(e.target.value)}
            className="rounded-xl border border-white/15 bg-[#090D16] px-3 py-2 text-xs text-white"
          >
            <option value="">(Do not add to quest)</option>
            {quests.map((q) => (
              <option key={q.id} value={q.id}>
                Quest: {q.title}
              </option>
            ))}
          </select>

          <select
            value={collectibleId}
            onChange={(e) => setCollectibleId(e.target.value)}
            className="rounded-xl border border-white/15 bg-[#090D16] px-3 py-2 text-xs text-white"
          >
            {collectibles.map((c) => (
              <option key={c.id} value={c.id}>
                Cat: {c.name} ({c.rarity})
              </option>
            ))}
          </select>

          {kind === "partner" ? (
            <select
              value={merchantId}
              onChange={(e) => setMerchantId(e.target.value)}
              className="rounded-xl border border-white/15 bg-[#090D16] px-3 py-2 text-xs text-white"
            >
              {merchants.map((m) => (
                <option key={m.id} value={m.id}>
                  Merchant: {m.business_name}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              value={clueText}
              onChange={(e) => setClueText(e.target.value)}
              placeholder="Quest clue text"
              className="rounded-xl border border-white/15 bg-[#090D16] px-3 py-2 text-xs text-white"
            />
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-4 text-xs text-slate-300">
            <label className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={isIndoor}
                onChange={(e) => setIsIndoor(e.target.checked)}
                className="accent-sky-400"
              />
              Indoor (Rainy-day pick)
            </label>
            <label className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={isHidden}
                onChange={(e) => setIsHidden(e.target.checked)}
                className="accent-amber-400"
              />
              Hidden Gem (200m reveal)
            </label>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-purple-500 px-4 py-2 text-xs font-black text-white hover:bg-purple-400"
          >
            <Plus className="w-3.5 h-3.5" />
            Publish Place
          </button>
        </div>
      </form>

      {/* Inventory Tables */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-white/10 bg-[#0F172A] p-4">
          <h2 className="mb-3 text-xs font-black uppercase tracking-wider text-slate-300">
            Places ({places.length})
          </h2>
          <div className="max-h-80 overflow-y-auto divide-y divide-white/5 text-xs">
            {places.map((p) => (
              <div key={p.id} className="flex items-center justify-between py-2">
                <div>
                  <span className="font-bold text-white">{p.name}</span>
                  <span className="ml-1.5 text-[10px] text-slate-400 uppercase">
                    {p.kind}
                    {p.is_indoor ? " · indoor" : ""}
                    {p.is_hidden_gem ? " · hidden" : ""}
                  </span>
                </div>
                <span className="font-mono text-[10px] text-slate-400">
                  {p.lat.toFixed(4)}, {p.lng.toFixed(4)}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#0F172A] p-4">
          <h2 className="mb-3 text-xs font-black uppercase tracking-wider text-slate-300">
            Partner Merchants ({merchants.length}) · Admin CPA Rates (MYR)
          </h2>
          <div className="max-h-80 overflow-y-auto divide-y divide-white/5 text-xs">
            {merchants.map((m) => (
              <div key={m.id} className="flex items-center justify-between py-2">
                <div>
                  <span className="font-bold text-white">{m.business_name}</span>
                  <span className="ml-2 text-[10px] text-slate-400">{m.category}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-amber-300">
                    {formatMYR(m.cpa_rate_cents)}
                  </span>
                  <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] uppercase text-teal-300">
                    {m.billing_status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
