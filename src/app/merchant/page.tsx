"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  CheckCircle2,
  QrCode,
  Star,
  Ticket,
  TrendingUp,
  Users,
} from "lucide-react";
import { formatMYR, formatVoucherCode } from "@/config/brand";
import { useApp } from "@/components/providers/AppProvider";
import { MerchantStatsDTO } from "@/types/quest";

export default function MerchantOverviewPage() {
  const { apiFetch, syncTick } = useApp();
  const [stats, setStats] = useState<MerchantStatsDTO | null>(null);

  const load = useCallback(async () => {
    const res = await apiFetch("/api/merchant/stats", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      setStats(json.stats);
    }
  }, [apiFetch]);

  useEffect(() => {
    load();
    const id = setInterval(load, 8000);
    return () => clearInterval(id);
  }, [load, syncTick]);

  if (!stats) {
    return <p className="text-xs text-slate-400">Loading merchant KPIs...</p>;
  }

  const capPct =
    stats.daily_cap > 0
      ? Math.min(100, Math.round((stats.redeemed_today / stats.daily_cap) * 100))
      : 0;

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: "QR Check-ins", val: stats.qr_checkins, icon: QrCode, color: "text-teal-300" },
          { label: "Unique Visitors", val: stats.unique_visitors, icon: Users, color: "text-sky-300" },
          { label: "Vouchers Issued", val: stats.vouchers_issued, icon: Ticket, color: "text-amber-300" },
          { label: "Redemptions", val: stats.redemptions, icon: CheckCircle2, color: "text-emerald-300" },
          { label: "Conversion", val: `${stats.conversion_pct}%`, icon: TrendingUp, color: "text-white" },
          {
            label: "Avg Rating",
            val: stats.avg_rating !== null ? `${stats.avg_rating}★ (${stats.review_count})` : "—",
            icon: Star,
            color: "text-amber-300",
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-2xl border border-white/10 bg-[#0F172A] p-4"
            >
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-[10px] font-bold uppercase tracking-wider">
                  {kpi.label}
                </span>
                <Icon className="w-4 h-4" />
              </div>
              <div className={`mt-2 text-xl font-black tabular-nums ${kpi.color}`}>
                {kpi.val}
              </div>
            </div>
          );
        })}
      </section>

      {/* Accrued CPA & Daily Cap Progress */}
      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-amber-400/35 bg-gradient-to-r from-amber-500/10 to-[#0F172A] p-5">
          <p className="text-[10px] font-black uppercase tracking-wider text-amber-400">
            Accrued CPA This Month (Pay-Per-Verified-Redemption)
          </p>
          <div className="mt-2 flex items-baseline gap-2.5">
            <span className="text-3xl font-black text-white tabular-nums">
              {formatMYR(stats.accrued_cpa_cents)}
            </span>
            <span className="text-xs font-semibold text-slate-300">
              {stats.redemptions} × {formatMYR(stats.cpa_rate_cents)}
            </span>
          </div>
          <p className="mt-1.5 text-[11px] text-slate-400">
            Only staff-confirmed counter redemptions are billed. Standee scans and stamps are free.
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0F172A] p-5">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-black uppercase tracking-wider text-teal-400">
              Today&apos;s Daily Cap (MYT UTC+8)
            </p>
            <span className="font-mono text-sm font-black text-white">
              {stats.redeemed_today} / {stats.daily_cap}
            </span>
          </div>
          <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-teal-400 to-amber-400 transition-all"
              style={{ width: `${capPct}%` }}
            />
          </div>
          <p className="mt-2 text-[11px] text-slate-400">
            Resets automatically at 00:00 Malaysia Time. Atomic lock prevents exceeding your cap.
          </p>
        </div>
      </section>

      {/* Live Counter Activity Feed (No PII) */}
      <section className="rounded-2xl border border-white/10 bg-[#0F172A] p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-white">
            <Activity className="w-4 h-4 text-teal-400" />
            Live Activity Feed (Realtime · No Player PII)
          </h2>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
            Live
          </span>
        </div>

        {stats.live_feed.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400">
            Waiting for your first counter scan or redemption...
          </p>
        ) : (
          <div className="divide-y divide-white/5">
            {stats.live_feed.map((ev) => (
              <div
                key={ev.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                      ev.kind === "voucher_redeemed"
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-amber-500/20 text-amber-300"
                    }`}
                  >
                    {ev.status}
                  </span>
                  <span className="font-mono font-bold text-teal-300">
                    {ev.voucher_code ? formatVoucherCode(ev.voucher_code) : "—"}
                  </span>
                  <span className="text-slate-300">{ev.headline}</span>
                </div>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {new Date(ev.timestamp).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
