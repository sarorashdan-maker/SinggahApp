"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, QrCode, Sparkles, Stamp, User, WifiOff } from "lucide-react";
import { BRAND } from "@/config/brand";
import { useApp } from "@/components/providers/AppProvider";
import { getRankForXp } from "@/lib/rules/xp";
import { Locale } from "@/types/quest";

export function TopHUD() {
  const pathname = usePathname();
  const { profile, locale, setLocale, t, isOffline } = useApp();
  const xp = profile?.xp ?? 0;
  const rankInfo = getRankForXp(xp);

  const locales: Locale[] = ["en", "ms", "zh"];

  return (
    <>
      {isOffline && (
        <div className="bg-amber-950/95 border-b border-amber-500/40 px-3 py-1.5 text-[11px] text-amber-100 flex items-center gap-2">
          <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>{t.errors.offline}</span>
        </div>
      )}

      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#090D16]/92 backdrop-blur-xl px-3.5 pt-2.5 pb-2.5">
        <div className="flex items-center justify-between gap-2">
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 via-amber-500 to-orange-600 text-slate-950 font-black shadow-md shadow-amber-500/20">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-xs font-black tracking-wide uppercase text-amber-400">
                  {BRAND.appName}
                </span>
                <span className="rounded bg-teal-500/15 border border-teal-400/30 px-1.5 py-0.5 text-[9px] font-bold text-teal-300">
                  {rankInfo.rank}
                </span>
              </div>
              <div className="mt-1 flex items-center gap-2">
                <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-teal-400 to-amber-400 transition-all duration-500"
                    style={{ width: `${Math.max(8, rankInfo.progressPct)}%` }}
                  />
                </div>
                <span className="text-[10px] font-semibold text-slate-300 tabular-nums">
                  {xp} XP
                </span>
              </div>
            </div>
          </Link>

          {/* Compact Language Switcher EN / BM / ZH */}
          <div className="flex items-center rounded-lg border border-white/10 bg-white/[0.04] p-0.5">
            {locales.map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => setLocale(loc)}
                className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase transition ${
                  locale === loc
                    ? "bg-amber-500 text-slate-950"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {loc === "ms" ? "BM" : loc === "zh" ? "中文" : "EN"}
              </button>
            ))}
          </div>
        </div>

        {/* Mobile 4-Tab Nav */}
        <nav className="mt-2.5 grid grid-cols-4 gap-1 rounded-xl bg-white/[0.04] p-1 border border-white/5">
          {[
            { href: "/", label: t.nav.explore, icon: Compass, active: pathname === "/" || pathname.startsWith("/quest/") || pathname.startsWith("/place/") },
            { href: "/scan", label: t.nav.scan, icon: QrCode, active: pathname.startsWith("/scan") },
            { href: "/passport", label: t.nav.passport, icon: Stamp, active: pathname.startsWith("/passport") },
            { href: "/account", label: t.nav.account, icon: User, active: pathname.startsWith("/account") },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-bold transition ${
                  item.active
                    ? "bg-amber-500 text-slate-950 shadow-sm"
                    : "text-slate-300 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </header>
    </>
  );
}
