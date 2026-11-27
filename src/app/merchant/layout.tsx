"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Gift,
  MessageSquare,
  Printer,
  QrCode,
  Store,
} from "lucide-react";
import { BRAND } from "@/config/brand";
import { DevBar } from "@/components/dev/DevBar";
import { useApp } from "@/components/providers/AppProvider";
import { StateScreen } from "@/components/ui/StateScreen";
import { MerchantRole } from "@/types/quest";

export default function MerchantLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { apiFetch, syncTick, setPersona, t } = useApp();
  const [authState, setAuthState] = useState<{
    loading: boolean;
    allowed: boolean;
    businessName: string;
    role: MerchantRole;
  }>({ loading: true, allowed: false, businessName: "", role: "staff" });

  useEffect(() => {
    if (pathname === "/merchant/login") {
      setAuthState((s) => ({ ...s, loading: false, allowed: true }));
      return;
    }
    apiFetch("/api/merchant/stats", { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) {
          setAuthState({
            loading: false,
            allowed: false,
            businessName: "",
            role: "staff",
          });
          return;
        }
        const data = await r.json();
        setAuthState({
          loading: false,
          allowed: true,
          businessName: data.merchant?.business_name || "Merchant Portal",
          role: data.role || "staff",
        });
      })
      .catch(() =>
        setAuthState({
          loading: false,
          allowed: false,
          businessName: "",
          role: "staff",
        })
      );
  }, [apiFetch, syncTick, pathname]);

  const tabs = [
    { href: "/merchant", label: "Overview", icon: BarChart3, ownerOnly: false },
    { href: "/merchant/offers", label: "Offers & Lures", icon: Gift, ownerOnly: true },
    { href: "/merchant/reviews", label: "Reviews", icon: MessageSquare, ownerOnly: false },
    { href: "/merchant/kit", label: "Kit & PIN", icon: Printer, ownerOnly: false },
    { href: "/merchant/counter", label: "Counter QR", icon: QrCode, ownerOnly: false },
  ].filter((tab) => !tab.ownerOnly || authState.role === "owner");

  return (
    <div className="min-h-screen bg-[#090D16] text-slate-100">
      <DevBar />

      {pathname !== "/merchant/login" && (
        <header className="no-print sticky top-0 z-30 border-b border-white/10 bg-[#0B1220]/95 backdrop-blur-xl">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500 text-slate-950 font-black">
                <Store className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-amber-400">
                  {BRAND.appName} Partner Portal
                </p>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-black text-white">
                    {authState.businessName || "Merchant Console"}
                  </span>
                  {authState.allowed && (
                    <span className="rounded-full border border-teal-400/35 bg-teal-500/15 px-2 py-0.5 text-[10px] font-bold uppercase text-teal-200">
                      {authState.role}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <nav className="flex flex-wrap items-center gap-1">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = pathname === tab.href;
                return (
                  <Link
                    key={tab.href}
                    href={tab.href}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                      active
                        ? "bg-amber-500 text-slate-950"
                        : "bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {tab.label}
                  </Link>
                );
              })}
              <Link
                href="/"
                className="ml-1 rounded-xl border border-white/10 px-3 py-1.5 text-xs font-semibold text-slate-400 hover:text-white"
              >
                Player App →
              </Link>
            </nav>
          </div>
        </header>
      )}

      <main className="mx-auto max-w-5xl px-4 py-6">
        {authState.loading ? (
          <p className="py-12 text-center text-xs text-slate-400">
            Verifying merchant membership...
          </p>
        ) : !authState.allowed ? (
          <div className="mx-auto max-w-md py-8">
            <StateScreen
              variant="locked"
              title="Merchant Access Required"
              description={t.errors.merchantNotMember}
              action={
                <div className="flex flex-col gap-2">
                  <Link
                    href="/merchant/login"
                    className="w-full rounded-xl bg-amber-500 py-2.5 text-xs font-black text-slate-950"
                  >
                    Sign In with Merchant Email OTP
                  </Link>
                  {BRAND.devToolsEnabled && (
                    <button
                      type="button"
                      onClick={() => setPersona("merchant_owner")}
                      className="w-full rounded-xl border border-teal-400/40 bg-teal-500/15 py-2 text-xs font-bold text-teal-200"
                    >
                      Switch to Demo Merchant Owner (Kopitiam Carpenter)
                    </button>
                  )}
                </div>
              }
            />
          </div>
        ) : (
          children
        )}
      </main>
    </div>
  );
}
