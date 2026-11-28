"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Flame, Gift, Plus, Trash2 } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { evaluateLureAt } from "@/lib/rules/lure";
import { LureWindow, Offer, OfferType, Place } from "@/types/quest";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const LURE_PRESETS = [
  { label: "Weekday afternoons 2–5 PM", days: [1, 2, 3, 4, 5], start: "14:00", end: "17:00" },
  { label: "Tue–Thu 2:30–5 PM", days: [2, 3, 4], start: "14:30", end: "17:00" },
  { label: "Weekend mornings 8–11 AM", days: [0, 6], start: "08:00", end: "11:00" },
];

export default function MerchantOffersPage() {
  const { apiFetch, notifyDataChanged, mockClockIso } = useApp();
  const [place, setPlace] = useState<Place | null>(null);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [lures, setLures] = useState<LureWindow[]>([]);
  const [role, setRole] = useState<"owner" | "staff">("owner");

  // Offer Builder form state
  const [offerType, setOfferType] = useState<OfferType>("free_item");
  const [headline, setHeadline] = useState("");
  const [terms, setTerms] = useState("");
  const [discountValue, setDiscountValue] = useState("MYR 4.50");
  const [dailyCap, setDailyCap] = useState(25);
  const [maxPerUser, setMaxPerUser] = useState(1);
  const [validDays, setValidDays] = useState(7);
  const [isActive, setIsActive] = useState(true);
  const [offerId, setOfferId] = useState<string | undefined>(undefined);

  // New Lure state
  const [lureLabel, setLureLabel] = useState("Weekday afternoons 2–5 PM");
  const [lureDays, setLureDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [lureStart, setLureStart] = useState("14:00");
  const [lureEnd, setLureEnd] = useState("17:00");
  const [lureMult, setLureMult] = useState(2.0);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await apiFetch("/api/merchant/stats", { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    setRole(data.role);
    setPlace(data.places?.[0] || null);
    setOffers(data.offers || []);
    setLures(data.lures || []);
    const primary: Offer | undefined = data.offers?.[0];
    if (primary) {
      setOfferId(primary.id);
      setOfferType(primary.offer_type);
      setHeadline(primary.headline);
      setTerms(primary.terms || "");
      setDiscountValue(primary.discount_value || "");
      setDailyCap(primary.daily_cap);
      setMaxPerUser(primary.max_per_user);
      setValidDays(primary.voucher_valid_days);
      setIsActive(primary.is_active);
    }
  }, [apiFetch]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaveOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!place) return;
    setMsg(null);
    const res = await apiFetch("/api/merchant/stats", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "upsert_offer",
        placeId: place.id,
        offer: {
          id: offerId,
          offer_type: offerType,
          headline,
          terms,
          discount_value: discountValue,
          daily_cap: dailyCap,
          max_per_user: maxPerUser,
          voucher_valid_days: validDays,
          is_active: isActive,
        },
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setMsg(json.error || "Failed to save offer");
    } else {
      notifyDataChanged();
      await load();
      setMsg("Offer saved and synced live to player maps!");
    }
  };

  const handleAddLure = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!place || lureDays.length === 0) return;
    const res = await apiFetch("/api/merchant/stats", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "upsert_lure",
        placeId: place.id,
        lure: {
          label: lureLabel,
          days_of_week: lureDays,
          start_time: lureStart,
          end_time: lureEnd,
          xp_multiplier: lureMult,
          is_enabled: true,
        },
      }),
    });
    if (res.ok) {
      notifyDataChanged();
      await load();
      setMsg("Off-peak lure window saved!");
    }
  };

  const nowDate = mockClockIso ? new Date(mockClockIso) : new Date();

  if (role !== "owner") {
    return (
      <div className="rounded-2xl border border-amber-400/30 bg-amber-950/20 p-5 text-xs text-amber-200">
        Only the merchant owner can edit offers and lure schedules.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {msg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-950/40 px-4 py-2.5 text-xs font-bold text-emerald-200">
          <CheckCircle2 className="w-4 h-4" />
          {msg}
        </div>
      )}

      {/* Offer Builder + Live Player Card Preview */}
      <div className="grid gap-6 lg:grid-cols-5">
        <form
          onSubmit={handleSaveOffer}
          className="lg:col-span-3 rounded-2xl border border-white/10 bg-[#0F172A] p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h1 className="flex items-center gap-2 text-sm font-black text-white">
              <Gift className="w-4 h-4 text-amber-400" />
              Partner Offer Builder ({offers.length > 0 ? "Active Config" : "New"})
            </h1>
            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="accent-amber-500 h-4 w-4"
              />
              {isActive ? "Active" : "Paused"}
            </label>
          </div>

          <p className="rounded-xl bg-white/[0.04] px-3 py-2 text-[11px] text-slate-300">
            Pausing stops new vouchers. Vouchers already issued stay valid until they expire.
          </p>

          <div className="grid grid-cols-4 gap-1.5">
            {(
              [
                ["free_item", "Free item"],
                ["percent_off", "% off"],
                ["flat_off", "Flat off"],
                ["secret_menu", "Secret menu"],
              ] as [OfferType, string][]
            ).map(([t, label]) => (
              <button
                key={t}
                type="button"
                onClick={() => setOfferType(t)}
                className={`rounded-xl border py-2 text-xs font-bold ${
                  offerType === t
                    ? "border-amber-400 bg-amber-500 text-slate-950"
                    : "border-white/10 bg-white/5 text-slate-300"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="space-y-2.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">
                Offer Headline
              </label>
              <input
                type="text"
                required
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#090D16] px-3 py-2 text-sm font-bold text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">
                Terms &amp; Conditions (frozen onto issued vouchers)
              </label>
              <input
                type="text"
                value={terms}
                onChange={(e) => setTerms(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#090D16] px-3 py-2 text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">
                  Est. Value
                </label>
                <input
                  type="text"
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#090D16] px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">
                  Max / Player
                </label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={maxPerUser}
                  onChange={(e) => setMaxPerUser(Number(e.target.value))}
                  className="w-full rounded-xl border border-white/15 bg-[#090D16] px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">
                  Valid Days
                </label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={validDays}
                  onChange={(e) => setValidDays(Number(e.target.value))}
                  className="w-full rounded-xl border border-white/15 bg-[#090D16] px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-bold text-slate-300 mb-1">
                <span>Daily Redemption Cap (MYT)</span>
                <span className="text-amber-300">{dailyCap} / day</span>
              </div>
              <input
                type="range"
                min={1}
                max={200}
                value={dailyCap}
                onChange={(e) => setDailyCap(Number(e.target.value))}
                className="w-full accent-amber-500"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-amber-500 py-2.5 text-xs font-black text-slate-950 hover:bg-amber-400"
          >
            Save &amp; Publish Offer Live
          </button>
        </form>

        {/* Live Player Card Preview */}
        <div className="lg:col-span-2 rounded-2xl border border-white/10 bg-[#0F172A] p-5 space-y-3">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
            Live Player Card Preview
          </p>
          <div className="rounded-2xl border border-amber-400/40 bg-gradient-to-br from-amber-500/15 via-[#10182B] to-teal-500/15 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase text-amber-400">
                {place?.name || "Your Venue"}
              </span>
              <span className="rounded-full bg-black/40 px-2 py-0.5 text-[10px] font-bold text-teal-300">
                {dailyCap} left today
              </span>
            </div>
            <h3 className="text-base font-black text-white">
              {headline || "Your headline appears here"}
            </h3>
            <p className="text-xs text-slate-300">{terms || "Terms snapshot"}</p>
            <div className="pt-2 flex items-center justify-between text-[11px] text-slate-400">
              <span>Status: {isActive ? "Issuing Vouchers" : "Paused"}</span>
              <span>Valid {validDays}d</span>
            </div>
          </div>
        </div>
      </div>

      {/* Off-Peak Lure Scheduler */}
      <section className="rounded-2xl border border-white/10 bg-[#0F172A] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-black text-white">
              <Flame className="w-4 h-4 text-amber-400" />
              Off-Peak XP Lure Windows (MYT)
            </h2>
            <p className="text-xs text-slate-400">
              Drive quiet-hour foot traffic with a pulsing 1.5× or 2× XP badge on the player map.
            </p>
          </div>
          {place && evaluateLureAt(lures, place.id, nowDate).active && (
            <span className="rounded-full bg-amber-500 px-3 py-1 text-xs font-black text-slate-950 animate-pulse">
              LIVE NOW · {evaluateLureAt(lures, place.id, nowDate).multiplier}X XP
            </span>
          )}
        </div>

        {/* Existing Lures */}
        <div className="space-y-2">
          {lures.map((l) => (
            <div
              key={l.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#090D16] px-3.5 py-2.5 text-xs"
            >
              <div>
                <span className="font-extrabold text-white">{l.label}</span>
                <span className="ml-2 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-black text-amber-300">
                  {l.xp_multiplier}× XP
                </span>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  {l.days_of_week.map((d) => DAYS[d]).join(", ")} · {l.start_time}–{l.end_time} MYT
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch("/api/merchant/stats", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        action: "upsert_lure",
                        placeId: l.place_id,
                        lure: { ...l, is_enabled: !l.is_enabled },
                      }),
                    });
                    notifyDataChanged();
                    load();
                  }}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                    l.is_enabled
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-slate-800 text-slate-400"
                  }`}
                >
                  {l.is_enabled ? "Enabled" : "Off"}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch("/api/merchant/stats", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ action: "delete_lure", lureId: l.id }),
                    });
                    notifyDataChanged();
                    load();
                  }}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Add Lure Form + Presets */}
        <form
          onSubmit={handleAddLure}
          className="rounded-xl border border-white/10 bg-[#090D16] p-4 space-y-3"
        >
          <div className="flex flex-wrap gap-1.5">
            {LURE_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setLureLabel(p.label);
                  setLureDays(p.days);
                  setLureStart(p.start);
                  setLureEnd(p.end);
                }}
                className="rounded-lg border border-amber-400/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-bold text-amber-200 hover:bg-amber-500/20"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <input
              type="text"
              value={lureLabel}
              onChange={(e) => setLureLabel(e.target.value)}
              placeholder="Window label"
              className="sm:col-span-2 rounded-xl border border-white/15 bg-[#0F172A] px-3 py-2 text-xs text-white"
            />
            <div className="flex items-center gap-1.5">
              <input
                type="time"
                value={lureStart}
                onChange={(e) => setLureStart(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#0F172A] px-2 py-2 text-xs text-white"
              />
              <input
                type="time"
                value={lureEnd}
                onChange={(e) => setLureEnd(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#0F172A] px-2 py-2 text-xs text-white"
              />
            </div>
            <select
              value={lureMult}
              onChange={(e) => setLureMult(Number(e.target.value))}
              className="rounded-xl border border-white/15 bg-[#0F172A] px-3 py-2 text-xs font-bold text-amber-300"
            >
              <option value={1.5}>1.5× XP</option>
              <option value={2.0}>2.0× XP</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1">
              {DAYS.map((d, idx) => {
                const on = lureDays.includes(idx);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() =>
                      setLureDays((prev) =>
                        on ? prev.filter((x) => x !== idx) : [...prev, idx].sort()
                      )
                    }
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold border ${
                      on
                        ? "border-teal-400 bg-teal-500/20 text-teal-200"
                        : "border-white/10 bg-white/5 text-slate-400"
                    }`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-xl bg-teal-400 px-3.5 py-2 text-xs font-black text-slate-950"
            >
              <Plus className="w-3.5 h-3.5" /> Add Lure Window
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
