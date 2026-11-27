"use client";

import { useCallback, useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { CheckCircle2, KeyRound, Printer, RefreshCw, ShieldAlert } from "lucide-react";
import { BRAND } from "@/config/brand";
import { useApp } from "@/components/providers/AppProvider";
import { Place } from "@/types/quest";

export default function MerchantKitPage() {
  const { apiFetch } = useApp();
  const [place, setPlace] = useState<Place | null>(null);
  const [qrCode, setQrCode] = useState<string>("");
  const [role, setRole] = useState<"owner" | "staff">("staff");
  const [hasPin, setHasPin] = useState(false);
  const [newPin, setNewPin] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await apiFetch("/api/merchant/stats", { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    const firstPlace: Place | undefined = data.places?.[0];
    setPlace(firstPlace || null);
    setRole(data.role || "staff");
    setHasPin(Boolean(data.hasPin));
    if (firstPlace && data.qrCodes?.[firstPlace.id]) {
      setQrCode(data.qrCodes[firstPlace.id]);
    }
  }, [apiFetch]);

  useEffect(() => {
    load();
  }, [load]);

  const standeeUrl = `${BRAND.siteUrl.replace(/\/$/, "")}/c/${qrCode}`;

  const handleRotateQr = async () => {
    if (
      !place ||
      !window.confirm(
        "Rotate standee QR code? All previously printed table tents will immediately stop working."
      )
    ) {
      return;
    }
    setErr(null);
    setMsg(null);
    const res = await apiFetch("/api/merchant/qr/rotate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ placeId: place.id }),
    });
    const data = await res.json();
    if (res.ok && data.code) {
      setQrCode(data.code);
      setMsg("Standee QR code rotated! Print and replace your table tent.");
    } else {
      setErr(data.error || "Could not rotate QR");
    }
  };

  const handleSetPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    const res = await apiFetch("/api/merchant/pin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin: newPin }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Could not update PIN");
    } else {
      setHasPin(true);
      setNewPin("");
      setMsg("4-digit staff redemption PIN updated securely.");
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Printable A6 Table Tent Standee */}
      <div className="space-y-3">
        <div className="no-print flex items-center justify-between">
          <h1 className="text-sm font-black text-white">
            Printable A6 Table-Tent Standee
          </h1>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-black text-slate-950 hover:bg-amber-400"
          >
            <Printer className="w-3.5 h-3.5" />
            Print / Save PDF
          </button>
        </div>

        <div className="print-standee rounded-3xl border-2 border-amber-400/50 bg-white p-8 text-center text-slate-950 shadow-2xl">
          <p className="text-xs font-black uppercase tracking-[0.22em] text-amber-600">
            {BRAND.appName}
          </p>
          <h2 className="mt-2 text-2xl font-black text-slate-950">
            {place?.name || "Partner Venue"}
          </h2>
          <p className="mt-1 text-sm font-bold text-slate-600">
            Scan to unlock your Kuching Cat &amp; Counter Perk!
          </p>

          <div className="my-6 inline-block rounded-3xl border-4 border-slate-950 bg-white p-4">
            <QRCodeSVG
              value={standeeUrl}
              size={200}
              level="M"
              bgColor="#FFFFFF"
              fgColor="#090D16"
            />
          </div>

          <p className="font-mono text-xs font-bold text-slate-500">
            {standeeUrl}
          </p>
          <p className="mt-3 text-[11px] text-slate-500">
            No app download needed · Point your phone camera here
          </p>
        </div>
      </div>

      {/* Security Controls: Rotate Standee QR + Owner Staff PIN */}
      <div className="no-print space-y-4">
        {msg && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-950/40 px-3.5 py-2.5 text-xs font-bold text-emerald-200">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {msg}
          </div>
        )}
        {err && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-3.5 py-2.5 text-xs font-bold text-rose-200">
            {err}
          </div>
        )}

        <section className="rounded-2xl border border-white/10 bg-[#0F172A] p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-black text-white">
            <RefreshCw className="w-4 h-4 text-amber-400" />
            Rotate Standee QR Code
          </div>
          <p className="text-xs leading-relaxed text-slate-300">
            If someone posts a photo of your table tent online, rotate the code immediately. Old standees stop working right away; redemptions still require your live counter screen or PIN.
          </p>
          <div className="rounded-xl bg-[#090D16] px-3 py-2 font-mono text-xs text-teal-300">
            Active code: {qrCode}
          </div>
          <button
            type="button"
            onClick={handleRotateQr}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/15 px-4 py-2 text-xs font-extrabold text-amber-200 hover:bg-amber-500/25"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Rotate Standee QR
          </button>
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#0F172A] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-black text-white">
              <KeyRound className="w-4 h-4 text-teal-400" />
              4-Digit Staff Fallback PIN
            </div>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                hasPin
                  ? "bg-emerald-500/20 text-emerald-300"
                  : "bg-slate-700 text-slate-300"
              }`}
            >
              {hasPin ? "PIN Active" : "Not Set"}
            </span>
          </div>

          {role !== "owner" ? (
            <p className="flex items-center gap-2 text-xs text-slate-400">
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
              Only the business owner can set or change the staff PIN.
            </p>
          ) : (
            <form onSubmit={handleSetPin} className="space-y-3">
              <p className="text-xs text-slate-300">
                Used only when a player&apos;s camera cannot scan your live Counter QR. Stored hashed (`bcrypt`); weak PINs like `1234` or `0000` are rejected.
              </p>
              <div className="flex gap-2">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  required
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))}
                  placeholder="4 digits (e.g. 2468)"
                  className="flex-1 rounded-xl border border-white/15 bg-[#090D16] px-3.5 py-2 font-mono text-sm tracking-widest text-white"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-teal-400 px-4 py-2 text-xs font-black text-slate-950 hover:bg-teal-300"
                >
                  Save PIN
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
