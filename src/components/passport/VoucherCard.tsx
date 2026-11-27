"use client";

import Link from "next/link";
import { CheckCircle2, Clock, Ticket } from "lucide-react";
import { formatVoucherCode } from "@/config/brand";
import { useApp } from "@/components/providers/AppProvider";
import { interpolate } from "@/lib/i18n";
import { Voucher } from "@/types/quest";

export function VoucherCard({
  voucher,
  placeName,
  remainingToday,
}: {
  voucher: Voucher;
  placeName: string;
  remainingToday: number | null;
}) {
  const { t } = useApp();
  const isUsed = Boolean(voucher.redeemed_at);
  const isExpired = !isUsed && new Date(voucher.expires_at).getTime() < Date.now();

  return (
    <div
      className={`rounded-2xl border p-3.5 transition ${
        isUsed || isExpired
          ? "border-white/10 bg-white/[0.02] opacity-70"
          : "border-amber-400/40 bg-gradient-to-r from-amber-500/10 via-[#10182B] to-teal-500/10"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] font-black uppercase tracking-wider text-amber-400">
            {placeName}
          </p>
          <h3
            className={`mt-0.5 text-sm font-extrabold ${
              isUsed || isExpired ? "text-slate-400 line-through" : "text-white"
            }`}
          >
            {voucher.headline_snapshot}
          </h3>
          {voucher.terms_snapshot && (
            <p className="mt-0.5 text-[11px] text-slate-400">
              {voucher.terms_snapshot}
            </p>
          )}
        </div>

        {isUsed ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-black text-emerald-300">
            <CheckCircle2 className="w-3 h-3" />
            {t.voucher.usedStamp}
          </span>
        ) : isExpired ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-700 px-2 py-0.5 text-[10px] font-black text-slate-300">
            <Clock className="w-3 h-3" />
            {t.voucher.expiredStamp}
          </span>
        ) : remainingToday !== null ? (
          <span className="shrink-0 rounded-full border border-teal-400/35 bg-teal-500/15 px-2 py-0.5 text-[10px] font-bold text-teal-200">
            {interpolate(t.voucher.leftToday, { n: remainingToday })}
          </span>
        ) : null}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/5 pt-2.5">
        <div>
          <span className="font-mono text-xs font-black tracking-wider text-teal-300">
            {formatVoucherCode(voucher.code)}
          </span>
          <p className="text-[10px] text-slate-400">
            {isUsed && voucher.redeemed_at
              ? `Used ${new Date(voucher.redeemed_at).toLocaleString()}`
              : `Valid until ${new Date(voucher.expires_at).toLocaleDateString()}`}
          </p>
        </div>

        {!isUsed && !isExpired && (
          <Link
            href={`/passport/voucher/${encodeURIComponent(voucher.code)}`}
            className="inline-flex items-center gap-1 rounded-xl bg-amber-500 px-3 py-2 text-xs font-black text-slate-950 hover:bg-amber-400"
          >
            <Ticket className="w-3.5 h-3.5" />
            Redeem
          </Link>
        )}
      </div>
    </div>
  );
}
