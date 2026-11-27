"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, Target } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { PilotFunnelDTO } from "@/types/quest";

export default function AdminFunnelPage() {
  const { apiFetch, syncTick } = useApp();
  const [funnel, setFunnel] = useState<PilotFunnelDTO | null>(null);
  const [willingInput, setWillingInput] = useState(67);

  const load = useCallback(async () => {
    const res = await apiFetch("/api/admin", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      setFunnel(json.funnel);
      setWillingInput(json.funnel.merchants_willing_to_pay_pct);
    }
  }, [apiFetch]);

  useEffect(() => {
    load();
  }, [load, syncTick]);

  const handleExportCsv = async () => {
    const res = await apiFetch("/api/admin?export=csv");
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "kuching-pilot-funnel.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!funnel) {
    return <p className="text-xs text-slate-400">Loading pilot metrics...</p>;
  }

  const rows = [
    { label: "Quest Starts", value: funnel.quest_starts, target: "1,000+", pct: Math.min(100, Math.round((funnel.quest_starts / 1000) * 100)) },
    { label: "Quest Completion Rate", value: `${funnel.quest_completion_rate_pct}%`, target: "≥ 30%", pct: Math.min(100, Math.round((funnel.quest_completion_rate_pct / 30) * 100)) },
    { label: "Verified Check-Ins", value: funnel.verified_checkins, target: "1,500+", pct: Math.min(100, Math.round((funnel.verified_checkins / 1500) * 100)) },
    { label: "Reward Redemptions", value: funnel.reward_redemptions, target: "300+", pct: Math.min(100, Math.round((funnel.reward_redemptions / 300) * 100)) },
    { label: "Verified Reviews (Published)", value: funnel.verified_reviews_published, target: "200+", pct: Math.min(100, Math.round((funnel.verified_reviews_published / 200) * 100)) },
    { label: "Players Visiting 3+ Businesses", value: `${funnel.players_3plus_venues_pct}%`, target: "Report %", pct: funnel.players_3plus_venues_pct },
    { label: "Guest → Linked Account Rate", value: `${funnel.guest_to_linked_pct}%`, target: "Report %", pct: funnel.guest_to_linked_pct },
    { label: "Businesses Willing to Pay", value: `${funnel.merchants_willing_to_pay_pct}%`, target: "≥ 50%", pct: Math.min(100, Math.round((funnel.merchants_willing_to_pay_pct / 50) * 100)) },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="flex items-center gap-2 text-lg font-black text-white">
            <Target className="w-5 h-5 text-purple-400" />
            90-Day Kuching Pilot Funnel vs Targets
          </h1>
          <p className="text-xs text-slate-400">
            Live funnel aggregated from `events`, `checkins`, `vouchers`, and `reviews`.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 rounded-xl bg-purple-500 px-3.5 py-2 text-xs font-black text-white hover:bg-purple-400"
        >
          <Download className="w-3.5 h-3.5" />
          Export CSV
        </button>
      </div>

      {/* Funnel Progress Grid */}
      <div className="grid gap-3 sm:grid-cols-2">
        {rows.map((r) => (
          <div
            key={r.label}
            className="rounded-2xl border border-white/10 bg-[#0F172A] p-4 space-y-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300">{r.label}</span>
              <span className="rounded bg-white/5 px-2 py-0.5 text-[10px] font-bold text-slate-400">
                Target: {r.target}
              </span>
            </div>
            <div className="text-2xl font-black text-white tabular-nums">
              {r.value}
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-purple-400 to-amber-400"
                style={{ width: `${Math.max(4, r.pct)}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Acquisition Sources, Audience Split & Manual Merchant Survey Input */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-[#0F172A] p-4 space-y-2">
          <h2 className="text-xs font-black uppercase tracking-wider text-teal-300">
            Acquisition Source
          </h2>
          <div className="flex justify-between text-xs">
            <span className="text-slate-400">Standee QR Scans</span>
            <span className="font-black text-white">{funnel.sources.standee_qr}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-slate-400">Organic Opens</span>
            <span className="font-black text-white">{funnel.sources.organic}</span>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0F172A] p-4 space-y-2">
          <h2 className="text-xs font-black uppercase tracking-wider text-amber-300">
            Local vs Visitor Split
          </h2>
          <div className="flex justify-between text-xs">
            <span className="text-slate-400">Kuching Locals</span>
            <span className="font-black text-white">{funnel.audience.local}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-slate-400">Visitors / Tourists</span>
            <span className="font-black text-white">{funnel.audience.visitor}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-slate-400">Undeclared</span>
            <span className="font-black text-slate-400">{funnel.audience.unknown}</span>
          </div>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await apiFetch("/api/admin", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "set_willing_pct", pct: willingInput }),
            });
            load();
          }}
          className="rounded-2xl border border-white/10 bg-[#0F172A] p-4 space-y-2.5"
        >
          <h2 className="text-xs font-black uppercase tracking-wider text-purple-300">
            Merchant Willingness Survey
          </h2>
          <div className="flex gap-2">
            <input
              type="number"
              min={0}
              max={100}
              value={willingInput}
              onChange={(e) => setWillingInput(Number(e.target.value))}
              className="w-full rounded-xl border border-white/15 bg-[#090D16] px-3 py-1.5 text-xs font-bold text-white"
            />
            <button
              type="submit"
              className="rounded-xl bg-purple-500 px-3 py-1.5 text-xs font-black text-white"
            >
              Update %
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
