"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, Store } from "lucide-react";
import { BRAND } from "@/config/brand";
import { useApp } from "@/components/providers/AppProvider";

export default function MerchantLoginPage() {
  const router = useRouter();
  const { setPersona } = useApp();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  return (
    <div className="mx-auto max-w-md py-12">
      <div className="rounded-3xl border border-white/10 bg-[#0F172A] p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500 text-slate-950">
            <Store className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-amber-400">
              {BRAND.appName}
            </p>
            <h1 className="text-lg font-black text-white">Merchant Sign In</h1>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSent(true);
          }}
          className="space-y-3"
        >
          <label className="block text-xs font-semibold text-slate-300">
            Business Email (Magic Link / OTP)
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="owner@kopitiamcarpenter.my"
            className="w-full rounded-xl border border-white/15 bg-[#090D16] px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
          />
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-2.5 text-xs font-black text-slate-950 hover:bg-amber-400"
          >
            <Mail className="w-4 h-4" />
            Send Login OTP
          </button>
        </form>

        {sent && (
          <p className="rounded-xl border border-emerald-400/35 bg-emerald-950/30 p-3 text-xs text-emerald-200">
            OTP link sent to <span className="font-bold">{email}</span>. In mock mode, use the quick demo buttons below.
          </p>
        )}

        <div className="border-t border-white/10 pt-4 space-y-2">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Demo Mode Quick Access (Kopitiam Carpenter)
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setPersona("merchant_owner");
                router.push("/merchant");
              }}
              className="rounded-xl border border-teal-400/40 bg-teal-500/15 py-2 text-xs font-bold text-teal-200 hover:bg-teal-500/25"
            >
              Sign in as Owner
            </button>
            <button
              type="button"
              onClick={() => {
                setPersona("merchant_staff");
                router.push("/merchant");
              }}
              className="rounded-xl border border-white/15 bg-white/5 py-2 text-xs font-bold text-slate-200 hover:bg-white/10"
            >
              Sign in as Staff
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
