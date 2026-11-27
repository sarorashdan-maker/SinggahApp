"use client";

import { useCallback, useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Check, Copy, ShieldCheck, Sun } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";

/**
 * Staff Counter Live Rotating QR Screen (/merchant/counter):
 * Polls /api/merchant/counter-token every 10s, displays a 30s countdown ring,
 * and requests Screen Wake Lock so counter tablets stay awake.
 */
export default function MerchantCounterPage() {
  const { apiFetch } = useApp();
  const [tokenData, setTokenData] = useState<{
    payload: string;
    secondsLeft: number;
    redeemedToday: number;
    dailyCap: number;
    businessName: string;
  } | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(30);
  const [copied, setCopied] = useState(false);
  const [wakeLocked, setWakeLocked] = useState(false);

  const fetchToken = useCallback(async () => {
    const res = await apiFetch("/api/merchant/counter-token", {
      cache: "no-store",
    });
    if (res.ok) {
      const json = await res.json();
      setTokenData(json);
      setSecondsLeft(json.secondsLeft);
    }
  }, [apiFetch]);

  useEffect(() => {
    fetchToken();
    const pollId = setInterval(fetchToken, 10_000);
    const tickId = setInterval(() => {
      setSecondsLeft((s) => (s > 1 ? s - 1 : 30));
    }, 1000);

    // Keep counter tablet awake via Wake Lock API where available
    let sentinel: { release: () => Promise<void> } | null = null;
    if ("wakeLock" in navigator) {
      (
        navigator as Navigator & {
          wakeLock: { request: (type: string) => Promise<{ release: () => Promise<void> }> };
        }
      ).wakeLock
        .request("screen")
        .then((wl) => {
          sentinel = wl;
          setWakeLocked(true);
        })
        .catch(() => {});
    }

    return () => {
      clearInterval(pollId);
      clearInterval(tickId);
      sentinel?.release().catch(() => {});
    };
  }, [fetchToken]);

  if (!tokenData) {
    return (
      <p className="py-12 text-center text-xs text-slate-400">
        Generating live counter redemption code...
      </p>
    );
  }

  const remaining = Math.max(0, tokenData.dailyCap - tokenData.redeemedToday);
  const ringPct = Math.round((secondsLeft / 30) * 100);

  return (
    <div className="mx-auto max-w-md">
      <div className="rounded-3xl border border-teal-400/40 bg-gradient-to-b from-[#132038] to-[#090D16] p-6 text-center shadow-2xl space-y-4">
        <div className="flex items-center justify-between text-[11px]">
          <span className="inline-flex items-center gap-1 rounded-full bg-teal-500/15 border border-teal-400/35 px-2.5 py-0.5 font-bold text-teal-200">
            <ShieldCheck className="w-3.5 h-3.5" />
            Live Rotating Counter QR
          </span>
          {wakeLocked && (
            <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
              <Sun className="w-3.5 h-3.5" /> Awake
            </span>
          )}
        </div>

        <div>
          <h1 className="text-xl font-black text-white">
            {tokenData.businessName}
          </h1>
          <p className="text-xs text-slate-300">
            Ask the explorer to scan this screen to redeem their voucher
          </p>
        </div>

        <div className="inline-block rounded-3xl bg-white p-5 shadow-xl">
          <QRCodeSVG
            value={tokenData.payload}
            size={230}
            level="M"
            bgColor="#FFFFFF"
            fgColor="#090D16"
          />
        </div>

        {/* 30s Rotation Progress */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-bold">
            <span className="text-slate-400">Rotates every 30 seconds</span>
            <span className="font-mono text-teal-300">{secondsLeft}s</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-teal-400 to-amber-400 transition-all duration-1000 ease-linear"
              style={{ width: `${ringPct}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#090D16] p-3 flex items-center justify-between text-xs">
          <span className="text-slate-400">Remaining Today (MYT)</span>
          <span className="font-black text-amber-300">
            {remaining} / {tokenData.dailyCap}
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(tokenData.payload).catch(() => {});
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          }}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 py-2 font-mono text-[11px] text-slate-300 hover:bg-white/10"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? "Copied Token!" : tokenData.payload}
        </button>
      </div>
    </div>
  );
}
