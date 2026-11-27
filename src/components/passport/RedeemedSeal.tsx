"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, ShieldCheck } from "lucide-react";
import { formatVoucherCode } from "@/config/brand";
import { useApp } from "@/components/providers/AppProvider";

/**
 * Full-screen live holographic verification seal shown for 60s AFTER Postgres redeem_voucher()
 * has atomically marked the voucher used (A5: 60s animation is UX proof for staff; DB guarantees single-use).
 */
export function RedeemedSeal({
  merchantName,
  headline,
  voucherCode,
  redeemedAt,
}: {
  merchantName: string;
  headline: string;
  voucherCode: string;
  redeemedAt: string;
}) {
  const { t } = useApp();
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [liveClock, setLiveClock] = useState("");

  useEffect(() => {
    const tick = () => {
      setLiveClock(
        new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    };
    tick();
    const id = setInterval(() => {
      tick();
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="overflow-hidden rounded-3xl border-2 border-emerald-400/60 bg-[#0B1220] shadow-2xl">
      <div
        className={`relative px-5 py-6 text-center ${
          secondsLeft > 0 ? "holo-foil" : "bg-slate-900"
        }`}
      >
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 text-slate-950 shadow-xl ring-4 ring-emerald-300/40">
          <CheckCircle2 className="w-9 h-9" />
        </div>
        <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-emerald-300">
          <ShieldCheck className="w-3.5 h-3.5" />
          {secondsLeft > 0 ? t.voucher.redeemedConfirmed : "USED"}
        </div>
        <h2 className="mt-2 text-lg font-black text-white">{merchantName}</h2>
        <p className="mt-0.5 text-sm font-bold text-amber-200">{headline}</p>

        {secondsLeft > 0 && (
          <div className="mt-4 flex items-center justify-between rounded-xl bg-black/55 px-3.5 py-2 font-mono text-xs text-white border border-white/15">
            <span className="flex items-center gap-1.5 text-emerald-300 font-bold">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
              LIVE {liveClock}
            </span>
            <span className="inline-flex items-center gap-1 text-amber-300 font-black">
              <Clock className="w-3.5 h-3.5" />
              00:{String(secondsLeft).padStart(2, "0")}
            </span>
          </div>
        )}
      </div>

      <div className="p-4 text-center space-y-3">
        <p className="text-xs text-slate-300">
          {secondsLeft > 0
            ? t.voucher.showToCashier
            : `USED · ${new Date(redeemedAt).toLocaleString()}`}
        </p>
        <div className="rounded-xl bg-[#090D16] px-3 py-2 font-mono text-sm font-black tracking-widest text-teal-300">
          {formatVoucherCode(voucherCode)}
        </div>
        <Link
          href="/passport"
          className="block w-full rounded-xl bg-white/10 py-2.5 text-xs font-bold text-white hover:bg-white/15"
        >
          Back to Passport
        </Link>
      </div>
    </div>
  );
}
