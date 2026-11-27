"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  MapPin,
  MessageSquare,
  Shield,
} from "lucide-react";
import { BRAND } from "@/config/brand";
import { DevBar } from "@/components/dev/DevBar";
import { useApp } from "@/components/providers/AppProvider";
import { StateScreen } from "@/components/ui/StateScreen";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { apiFetch, syncTick, setPersona } = useApp();
  const [allowed, setAllowed] = useState<boolean | null>(null);

  useEffect(() => {
    apiFetch("/api/admin", { cache: "no-store" })
      .then((r) => setAllowed(r.ok))
      .catch(() => setAllowed(false));
  }, [apiFetch, syncTick]);

  const tabs = [
    { href: "/admin", label: "Pilot Funnel", icon: BarChart3 },
    { href: "/admin/places", label: "Content CRUD", icon: MapPin },
    { href: "/admin/reviews", label: "Reviews", icon: MessageSquare },
    { href: "/admin/flags", label: "Fraud Flags", icon: AlertTriangle },
  ];

  return (
    <div className="min-h-screen bg-[#090D16] text-slate-100">
      <DevBar />

      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0B1220]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-500 text-white">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-purple-300">
                ASAI Operations
              </p>
              <span className="text-sm font-black text-white">
                {BRAND.appName} Admin
              </span>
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
                      ? "bg-purple-500 text-white"
                      : "bg-white/5 text-slate-300 hover:bg-white/10"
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

      <main className="mx-auto max-w-5xl px-4 py-6">
        {allowed === null ? (
          <p className="py-12 text-center text-xs text-slate-400">
            Checking admin role...
          </p>
        ) : !allowed ? (
          <div className="mx-auto max-w-md py-8">
            <StateScreen
              variant="locked"
              title="ASAI Admin Access Only"
              description="This console is restricted to accounts with profiles.is_admin = true."
              action={
                BRAND.devToolsEnabled ? (
                  <button
                    type="button"
                    onClick={() => setPersona("admin")}
                    className="w-full rounded-xl bg-purple-500 py-2.5 text-xs font-black text-white"
                  >
                    Switch to Demo ASAI Admin
                  </button>
                ) : undefined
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
