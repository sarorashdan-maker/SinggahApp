"use client";

import Link from "next/link";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Clock,
  Footprints,
  RotateCcw,
  Shield,
  Store,
  Wrench,
} from "lucide-react";
import { BRAND } from "@/config/brand";
import { useApp } from "@/components/providers/AppProvider";
import { KUCHING_DEFAULT_SPAWN } from "@/lib/mock/seedData";
import { DemoPersona } from "@/types/quest";

const LURE_MOCK_ISO = "2026-11-24T07:00:00.000Z"; // Tue 15:00 MYT (both lures active)

/**
 * DevBar: Role switcher, walk simulator, and mock MYT clock.
 * Strictly gated by BRAND.devToolsEnabled (build throws if enabled in production).
 */
export function DevBar() {
  const {
    persona,
    setPersona,
    walkSimEnabled,
    setWalkSimEnabled,
    nudge,
    setCoords,
    mockClockIso,
    setMockClockIso,
  } = useApp();

  if (!BRAND.devToolsEnabled) return null;

  return (
    <div className="no-print border-b border-teal-500/30 bg-[#0B1525] px-3 py-2 text-[10px]">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5">
          <Wrench className="w-3 h-3 text-teal-400" />
          <span className="font-black uppercase tracking-wider text-teal-300">
            DevBar
          </span>
          <select
            aria-label="Demo Persona"
            value={persona}
            onChange={(e) => setPersona(e.target.value as DemoPersona)}
            className="rounded-md border border-white/15 bg-[#090D16] px-1.5 py-0.5 text-[10px] font-bold text-amber-300 focus:outline-none"
          >
            <option value="guest">Guest (Anon)</option>
            <option value="linked_player">Linked Player</option>
            <option value="merchant_owner">Merchant Owner</option>
            <option value="merchant_staff">Merchant Staff</option>
            <option value="admin">ASAI Admin</option>
          </select>
        </div>

        <div className="flex items-center gap-1">
          <Link
            href="/merchant"
            onClick={() => {
              if (persona !== "merchant_owner" && persona !== "merchant_staff") {
                setPersona("merchant_owner");
              }
            }}
            className="inline-flex items-center gap-1 rounded-md border border-amber-400/30 bg-amber-500/10 px-1.5 py-0.5 font-bold text-amber-200 hover:bg-amber-500/20"
          >
            <Store className="w-3 h-3" />
            Merchant
          </Link>
          <Link
            href="/admin"
            onClick={() => setPersona("admin")}
            className="inline-flex items-center gap-1 rounded-md border border-purple-400/30 bg-purple-500/10 px-1.5 py-0.5 font-bold text-purple-200 hover:bg-purple-500/20"
          >
            <Shield className="w-3 h-3" />
            Admin
          </Link>
        </div>
      </div>

      {/* Walk Simulator + Mock MYT Clock */}
      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5 pt-1.5 border-t border-white/5">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setWalkSimEnabled(!walkSimEnabled)}
            className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-bold border ${
              walkSimEnabled
                ? "border-teal-400/40 bg-teal-500/20 text-teal-200"
                : "border-white/10 bg-white/5 text-slate-400"
            }`}
          >
            <Footprints className="w-3 h-3" />
            {walkSimEnabled ? "Walk Sim" : "Live GPS"}
          </button>

          {walkSimEnabled && (
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                aria-label="Walk North"
                onClick={() => nudge(30, 0)}
                className="rounded bg-white/10 p-1 text-slate-200 hover:bg-teal-500/30"
              >
                <ArrowUp className="w-3 h-3" />
              </button>
              <button
                type="button"
                aria-label="Walk South"
                onClick={() => nudge(-30, 0)}
                className="rounded bg-white/10 p-1 text-slate-200 hover:bg-teal-500/30"
              >
                <ArrowDown className="w-3 h-3" />
              </button>
              <button
                type="button"
                aria-label="Walk West"
                onClick={() => nudge(0, -30)}
                className="rounded bg-white/10 p-1 text-slate-200 hover:bg-teal-500/30"
              >
                <ArrowLeft className="w-3 h-3" />
              </button>
              <button
                type="button"
                aria-label="Walk East"
                onClick={() => nudge(0, 30)}
                className="rounded bg-white/10 p-1 text-slate-200 hover:bg-teal-500/30"
              >
                <ArrowRight className="w-3 h-3" />
              </button>
              <button
                type="button"
                aria-label="Reset Spawn"
                onClick={() => setCoords(KUCHING_DEFAULT_SPAWN)}
                className="rounded bg-white/10 p-1 text-slate-400 hover:text-amber-300"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMockClockIso(mockClockIso ? null : LURE_MOCK_ISO)}
          className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-bold border ${
            mockClockIso
              ? "border-amber-400/50 bg-amber-500/20 text-amber-200"
              : "border-white/10 bg-white/5 text-slate-300"
          }`}
          title="Toggle simulated Tue 3:00 PM MYT to test live 2X Lures"
        >
          <Clock className="w-3 h-3" />
          {mockClockIso ? "Tue 3PM MYT (2X)" : "Clock: Live"}
        </button>
      </div>
    </div>
  );
}
