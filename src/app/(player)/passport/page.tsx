"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Compass, Sparkles, Stamp, Ticket } from "lucide-react";
import { CatCollection } from "@/components/passport/CatCollection";
import { VoucherCard } from "@/components/passport/VoucherCard";
import { useApp } from "@/components/providers/AppProvider";
import { getRankForXp } from "@/lib/rules/xp";
import {
  Checkin,
  Collectible,
  Profile,
  QuestCompletion,
  UserCollectible,
  Voucher,
} from "@/types/quest";

type VoucherRow = Voucher & {
  place_name: string;
  remaining_today: number | null;
};

export default function PassportPage() {
  const { apiFetch, syncTick } = useApp();
  const [tab, setTab] = useState<"active" | "used" | "expired">("active");
  const [data, setData] = useState<{
    profile: Profile;
    checkins: Checkin[];
    collectibles: Collectible[];
    userCollectibles: UserCollectible[];
    questCompletions: QuestCompletion[];
    vouchers: VoucherRow[];
  } | null>(null);

  useEffect(() => {
    apiFetch("/api/passport", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => setData(json))
      .catch(() => {});
  }, [apiFetch, syncTick]);

  if (!data) {
    return (
      <div className="p-8 text-center text-xs text-slate-400">
        Loading your Explorer Passport...
      </div>
    );
  }

  const rank = getRankForXp(data.profile.xp);
  const nowMs = Date.now();
  const activeVouchers = data.vouchers.filter(
    (v) => !v.redeemed_at && new Date(v.expires_at).getTime() >= nowMs
  );
  const usedVouchers = data.vouchers.filter((v) => Boolean(v.redeemed_at));
  const expiredVouchers = data.vouchers.filter(
    (v) => !v.redeemed_at && new Date(v.expires_at).getTime() < nowMs
  );

  const displayedVouchers =
    tab === "active"
      ? activeVouchers
      : tab === "used"
      ? usedVouchers
      : expiredVouchers;

  return (
    <div className="flex flex-1 flex-col gap-5 px-4 py-4 pb-10">
      {/* Rank & Passport Summary Card */}
      <section className="relative overflow-hidden rounded-3xl border border-amber-400/35 bg-gradient-to-br from-[#141F36] via-[#0E1629] to-[#090D16] p-4 shadow-xl">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-amber-400">
              Kuching Explorer Passport
            </p>
            <h1 className="mt-0.5 text-lg font-black text-white">{rank.rank}</h1>
            <p className="text-[11px] text-slate-400">
              {rank.nextMinXp
                ? `${rank.nextMinXp - data.profile.xp} XP to next rank`
                : "Maximum Pioneer Rank achieved!"}
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-xl bg-amber-500/15 border border-amber-400/35 px-2.5 py-1 text-xs font-black text-amber-300">
            <Sparkles className="w-3.5 h-3.5" />
            {data.profile.xp} XP
          </span>
        </div>

        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-teal-400 to-amber-400 transition-all duration-500"
            style={{ width: `${Math.max(6, rank.progressPct)}%` }}
          />
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-[#090D16]/75 border border-white/5 p-2">
            <div className="text-sm font-black text-teal-300">
              {data.userCollectibles.length}/{data.collectibles.length}
            </div>
            <div className="text-[10px] text-slate-400">Kuching Cats</div>
          </div>
          <div className="rounded-xl bg-[#090D16]/75 border border-white/5 p-2">
            <div className="text-sm font-black text-amber-300">
              {data.checkins.length}
            </div>
            <div className="text-[10px] text-slate-400">Check-Ins</div>
          </div>
          <div className="rounded-xl bg-[#090D16]/75 border border-white/5 p-2">
            <div className="text-sm font-black text-emerald-300">
              {activeVouchers.length}
            </div>
            <div className="text-[10px] text-slate-400">Active Perks</div>
          </div>
        </div>
      </section>

      {/* Voucher Wallet with Active / Used / Expired Tabs */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-300">
            <Ticket className="w-4 h-4 text-teal-400" />
            Partner Voucher Wallet
          </h2>
        </div>

        <div className="grid grid-cols-3 gap-1 rounded-xl bg-white/[0.04] p-1 border border-white/5 text-xs font-bold">
          {(
            [
              { id: "active", label: `Active (${activeVouchers.length})` },
              { id: "used", label: `Used (${usedVouchers.length})` },
              { id: "expired", label: `Expired (${expiredVouchers.length})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-lg py-1.5 text-[11px] transition ${
                tab === item.id
                  ? "bg-amber-500 text-slate-950"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {displayedVouchers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-5 text-center">
            <p className="text-xs font-bold text-slate-300">
              No {tab} vouchers yet
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              Scan a partner&apos;s printed standee QR at any participating Kuching stop to unlock their counter perk.
            </p>
            <Link
              href="/scan"
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-black text-slate-950"
            >
              <Compass className="w-3.5 h-3.5" /> Scan Standee QR
            </Link>
          </div>
        ) : (
          <div className="space-y-2.5">
            {displayedVouchers.map((v) => (
              <VoucherCard
                key={v.id}
                voucher={v}
                placeName={v.place_name}
                remainingToday={v.remaining_today}
              />
            ))}
          </div>
        )}
      </section>

      {/* Kuching Cats Collectible Grid */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-300">
            <Stamp className="w-4 h-4 text-amber-400" />
            Kuching Cats Collection
          </h2>
          <span className="text-[11px] font-semibold text-slate-400">
            {data.userCollectibles.length}/{data.collectibles.length} collected
          </span>
        </div>
        <CatCollection
          collectibles={data.collectibles}
          unlocked={data.userCollectibles}
        />
      </section>
    </div>
  );
}
