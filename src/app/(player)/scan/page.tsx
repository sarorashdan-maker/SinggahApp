"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, QrCode, Sparkles } from "lucide-react";
import { BRAND } from "@/config/brand";
import { useApp } from "@/components/providers/AppProvider";
import { StateScreen } from "@/components/ui/StateScreen";
import { trackClientEvent } from "@/lib/analytics";

const DEMO_STANDEES = [
  { label: "Kopitiam Carpenter", code: "kopi-carp-qr03" },
  { label: "Kek Lapis Corner", code: "kek-lapis-qr04" },
  { label: "Old Courthouse Café", code: "courthouse-qr07" },
  { label: "Tenun Pua Studio", code: "pua-studio-qr01" },
  { label: "Gerai Laksa Mak Su", code: "laksa-msu-qr06" },
];

/**
 * Mode B Camera QR Scanner (R3):
 * Opens camera ONLY while mounted on /scan, releases tracks cleanly on unmount.
 * Accepts standee URLs (/c/<code>) and rotating staff counter tokens (RDM:...).
 */
export default function ScanPage() {
  const router = useRouter();
  const { t } = useApp();
  const scannerHostId = "kq-html5-qrcode-reader";
  const scannerRef = useRef<{ stop: () => Promise<void>; clear: () => void } | null>(null);

  const [cameraState, setCameraState] = useState<"starting" | "live" | "denied">("starting");
  const [manualInput, setManualInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleDecoded = (rawText: string) => {
    const trimmed = rawText.trim();
    setError(null);

    // 1. Rotating staff redemption token: RDM:<merchant>:<window>:<token>
    if (trimmed.startsWith("RDM:")) {
      router.push(`/passport?counter_token=${encodeURIComponent(trimmed)}`);
      return;
    }

    // 2. Standee URL: https://.../c/<code> or /c/<code>
    const match = trimmed.match(/\/c\/([A-Za-z0-9_-]+)/);
    if (match?.[1]) {
      router.push(`/c/${encodeURIComponent(match[1])}`);
      return;
    }

    // 3. Direct standee code entered manually
    if (/^[A-Za-z0-9_-]{6,32}$/.test(trimmed)) {
      router.push(`/c/${encodeURIComponent(trimmed)}`);
      return;
    }

    setError(t.errors.notOurs);
  };

  useEffect(() => {
    let active = true;

    async function mountScanner() {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        if (!active) return;
        const qr = new Html5Qrcode(scannerHostId);
        scannerRef.current = qr;
        await qr.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 220, height: 220 } },
          (decoded) => {
            qr.stop().catch(() => {});
            handleDecoded(decoded);
          },
          () => {}
        );
        if (active) setCameraState("live");
      } catch {
        if (active) {
          setCameraState("denied");
          trackClientEvent("camera_denied");
        }
      }
    }

    mountScanner();

    return () => {
      active = false;
      const inst = scannerRef.current;
      scannerRef.current = null;
      if (inst) {
        inst
          .stop()
          .then(() => inst.clear())
          .catch(() => {});
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 py-4 pb-8">
      <div>
        <span className="text-[10px] font-black uppercase tracking-wider text-amber-400">
          Tier 2 Check-In &amp; Tier 3 Counter Scanner
        </span>
        <h1 className="text-lg font-black text-white">Scan QR Code</h1>
        <p className="mt-0.5 text-xs text-slate-400">
          Point at a partner table standee to check in, or scan the live staff counter screen to redeem.
        </p>
      </div>

      {/* Camera Viewfinder */}
      <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#0B1220]">
        <div
          id={scannerHostId}
          className={cameraState === "denied" ? "hidden" : "min-h-[260px] w-full"}
        />
        {cameraState === "denied" && (
          <div className="p-4">
            <StateScreen
              variant="camera"
              title="Camera Unavailable"
              description={t.errors.cameraDenied}
            />
          </div>
        )}
        {cameraState === "live" && (
          <div className="flex items-center justify-center gap-1.5 border-t border-white/10 py-2 text-[11px] font-bold text-emerald-300">
            <Camera className="w-3.5 h-3.5" /> Rear Camera Active
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-950/50 px-3.5 py-2.5 text-xs font-bold text-rose-200">
          {error}
        </div>
      )}

      {/* Manual Code Fallback */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleDecoded(manualInput);
        }}
        className="rounded-2xl border border-white/10 bg-[#0F172A] p-3.5 space-y-2.5"
      >
        <label className="block text-[11px] font-bold text-slate-300">
          Paste Standee URL / Code
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            placeholder="e.g. kopi-carp-qr03"
            className="flex-1 rounded-xl border border-white/15 bg-[#090D16] px-3 py-2 font-mono text-xs text-white focus:border-amber-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!manualInput.trim()}
            className="inline-flex items-center gap-1 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-black text-slate-950 disabled:opacity-50"
          >
            <QrCode className="w-3.5 h-3.5" /> Go
          </button>
        </div>
      </form>

      {/* Demo Quick-Scan Buttons (DevTools / Mock Demo only) */}
      {BRAND.devToolsEnabled && (
        <div className="rounded-2xl border border-teal-400/30 bg-teal-950/20 p-3.5 space-y-2">
          <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-teal-300">
            <Sparkles className="w-3.5 h-3.5" />
            Demo Standee Shortcuts (Dev Mode)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {DEMO_STANDEES.map((s) => (
              <button
                key={s.code}
                type="button"
                onClick={() => router.push(`/c/${s.code}`)}
                className="rounded-xl border border-teal-400/30 bg-[#090D16] px-2.5 py-1.5 text-[11px] font-bold text-teal-200 hover:bg-teal-500/20"
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
