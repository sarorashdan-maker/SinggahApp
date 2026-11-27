import Link from "next/link";
import { ArrowLeft, MapPinOff, Server, ShieldCheck, Trash2 } from "lucide-react";
import { BRAND } from "@/config/brand";

export default function PrivacyPage() {
  return (
    <div className="flex flex-1 flex-col gap-4 px-4 py-4 pb-10">
      <Link
        href="/account"
        className="inline-flex items-center gap-1 text-xs font-bold text-slate-300 hover:text-amber-300"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Account
      </Link>

      <div>
        <p className="text-[10px] font-black uppercase tracking-wider text-teal-400">
          Malaysia PDPA Notice
        </p>
        <h1 className="text-lg font-black text-white">
          {BRAND.appName} Privacy Policy
        </h1>
      </div>

      <div className="space-y-3 text-xs leading-relaxed text-slate-300">
        <div className="rounded-2xl border border-white/10 bg-[#0F172A] p-4 flex gap-3">
          <MapPinOff className="w-5 h-5 text-teal-400 shrink-0 mt-0.5" />
          <div>
            <h2 className="font-extrabold text-white">No Continuous Location Tracking</h2>
            <p className="mt-1">
              We only store your GPS coordinates at the exact moment you unlock a landmark or check in via QR, solely to verify proximity and prevent automated abuse. Background or continuous trails are never recorded.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0F172A] p-4 flex gap-3">
          <ShieldCheck className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <h2 className="font-extrabold text-white">Merchant Privacy Boundary</h2>
            <p className="mt-1">
              Partner businesses see anonymized redemption totals and voucher codes for billing verification—never your email address, full travel history, or personal profile details.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0F172A] p-4 flex gap-3">
          <Server className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
          <div>
            <h2 className="font-extrabold text-white">Regional Hosting (Singapore)</h2>
            <p className="mt-1">
              Application data is hosted on Supabase Singapore (`ap-southeast-1`) with Row-Level Security enforced on all player records.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0F172A] p-4 flex gap-3">
          <Trash2 className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div>
            <h2 className="font-extrabold text-white">Right to Erasure</h2>
            <p className="mt-1">
              You can delete your account at any time from the Account page. Your personal profile, check-ins, and reviews are permanently erased while anonymized merchant billing totals remain intact.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
