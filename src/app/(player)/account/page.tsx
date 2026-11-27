"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Globe,
  Mail,
  Shield,
  Trash2,
  UserCheck,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { Locale } from "@/types/quest";

export default function AccountPage() {
  const { profile, refreshProfile, locale, setLocale, apiFetch, notifyDataChanged } =
    useApp();

  const [email, setEmail] = useState(profile?.email || "");
  const [visitorType, setVisitorType] = useState<"local" | "visitor">(
    profile?.visitor_type || "local"
  );
  const [displayName, setDisplayName] = useState(profile?.display_name || "");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleLinkEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes("@")) return;
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await apiFetch("/api/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, visitor_type: visitorType }),
      });
      if (res.ok) {
        await refreshProfile();
        notifyDataChanged();
        setStatusMsg("Account linked! Your stamps, Kuching Cats, and XP were preserved.");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiFetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ display_name: displayName, visitor_type: visitorType }),
      });
      if (res.ok) {
        await refreshProfile();
        setStatusMsg("Profile saved.");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (
      !window.confirm(
        "Delete your account and personal check-in history? (PDPA right to erasure. Cannot be undone.)"
      )
    ) {
      return;
    }
    setBusy(true);
    try {
      await apiFetch("/api/account/delete", { method: "POST" });
      await refreshProfile();
      notifyDataChanged();
      setStatusMsg("Your personal profile and activity have been deleted.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 py-4 pb-10">
      <div>
        <p className="text-[10px] font-black uppercase tracking-wider text-amber-400">
          Player Account &amp; PDPA Controls
        </p>
        <h1 className="text-lg font-black text-white">Account &amp; Preferences</h1>
      </div>

      {statusMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-950/40 px-3.5 py-2.5 text-xs font-semibold text-emerald-200">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* Guest → Linked Account Identity Linking (R6) */}
      <section className="rounded-2xl border border-white/10 bg-[#0F172A] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-white">
            <UserCheck className="w-4 h-4 text-teal-400" />
            Identity Status
          </h2>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
              profile?.is_anonymous
                ? "bg-amber-500/20 text-amber-300"
                : "bg-emerald-500/20 text-emerald-300"
            }`}
          >
            {profile?.is_anonymous ? "Anonymous Guest" : "Linked Account"}
          </span>
        </div>

        {profile?.is_anonymous ? (
          <form onSubmit={handleLinkEmail} className="space-y-3">
            <p className="text-xs text-slate-300 leading-relaxed">
              Link an email (OTP) or Google account to redeem partner vouchers and post verified-visit reviews. All your existing Kuching Cats and XP stay attached to your account.
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(["local", "visitor"] as const).map((vt) => (
                <button
                  key={vt}
                  type="button"
                  onClick={() => setVisitorType(vt)}
                  className={`rounded-xl border py-2 text-xs font-bold capitalize ${
                    visitorType === vt
                      ? "border-teal-400 bg-teal-500/20 text-teal-200"
                      : "border-white/10 bg-white/5 text-slate-400"
                  }`}
                >
                  {vt === "local" ? "Kuching Local" : "Sarawak Visitor"}
                </button>
              ))}
            </div>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-white/15 bg-[#090D16] px-3.5 py-2.5 text-xs text-white focus:border-amber-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-500 py-2.5 text-xs font-black text-slate-950 hover:bg-amber-400 disabled:opacity-50"
            >
              <Mail className="w-4 h-4" />
              Link Email (Keep Progress)
            </button>
          </form>
        ) : (
          <form onSubmit={handleSaveName} className="space-y-2.5">
            <p className="text-xs text-slate-400">
              Linked as <span className="font-bold text-white">{profile?.email || "Verified User"}</span>
            </p>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Display name on verified reviews"
              className="w-full rounded-xl border border-white/15 bg-[#090D16] px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-teal-400 px-4 py-2 text-xs font-black text-slate-950"
            >
              Save Display Name
            </button>
          </form>
        )}
      </section>

      {/* Language Selector */}
      <section className="rounded-2xl border border-white/10 bg-[#0F172A] p-4 space-y-2.5">
        <h2 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-white">
          <Globe className="w-4 h-4 text-amber-400" />
          Language
        </h2>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { code: "en", label: "English" },
              { code: "ms", label: "Bahasa Melayu" },
              { code: "zh", label: "中文" },
            ] as { code: Locale; label: string }[]
          ).map((item) => (
            <button
              key={item.code}
              type="button"
              onClick={() => setLocale(item.code)}
              className={`rounded-xl border py-2 text-xs font-bold ${
                locale === item.code
                  ? "border-amber-400 bg-amber-500 text-slate-950"
                  : "border-white/10 bg-white/5 text-slate-300"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>

      {/* Privacy & PDPA Account Deletion */}
      <section className="rounded-2xl border border-white/10 bg-[#0F172A] p-4 space-y-3">
        <Link
          href="/privacy"
          className="flex items-center justify-between text-xs font-bold text-teal-300 hover:underline"
        >
          <span className="inline-flex items-center gap-1.5">
            <Shield className="w-4 h-4" />
            Read PDPA Privacy Notice
          </span>
          <span>→</span>
        </Link>
        <button
          type="button"
          disabled={busy}
          onClick={handleDeleteAccount}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 py-2.5 text-xs font-bold text-rose-300 hover:bg-rose-500/20"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Delete My Account &amp; Data (PDPA)
        </button>
      </section>
    </div>
  );
}
