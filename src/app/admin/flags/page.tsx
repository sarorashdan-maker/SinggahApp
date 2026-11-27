"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Ban, Check, Trash2 } from "lucide-react";
import { formatVoucherCode } from "@/config/brand";
import { useApp } from "@/components/providers/AppProvider";
import { Checkin, Voucher } from "@/types/quest";

interface FlagRow {
  checkin: Checkin;
  place_name: string;
  user_name: string;
  user_suspended: boolean;
  voucher: Voucher | null;
}

export default function AdminFraudFlagsPage() {
  const { apiFetch } = useApp();
  const [flags, setFlags] = useState<FlagRow[]>([]);

  const load = useCallback(async () => {
    const res = await apiFetch("/api/admin", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      setFlags(json.flags || []);
    }
  }, [apiFetch]);

  useEffect(() => {
    load();
  }, [load]);

  const resolve = async (
    checkinId: string,
    resolution: "dismiss" | "void_voucher" | "suspend_user"
  ) => {
    await apiFetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "resolve_flag", checkinId, resolution }),
    });
    load();
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-base font-black text-white">
          <AlertTriangle className="w-4 h-4 text-rose-400" />
          Anti-Fraud Flags Queue ({flags.length})
        </h1>
        <p className="text-xs text-slate-400">
          Automatic server flags (`qr_far_from_venue` &gt; 500m, `impossible_speed` &gt; 120 km/h).
        </p>
      </div>

      {flags.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#0F172A] p-8 text-center text-xs text-slate-400">
          All clear — no open fraud flags.
        </div>
      ) : (
        <div className="space-y-3">
          {flags.map((row) => (
            <div
              key={row.checkin.id}
              className="rounded-2xl border border-rose-500/30 bg-[#0F172A] p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {row.checkin.flags.map((f) => (
                      <span
                        key={f}
                        className="rounded-full bg-rose-500/20 px-2 py-0.5 font-mono text-[10px] font-black text-rose-300"
                      >
                        {f}
                      </span>
                    ))}
                    <span className="text-xs font-extrabold text-white">
                      {row.place_name}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    Player: <span className="text-slate-200 font-semibold">{row.user_name}</span> · Method: {row.checkin.method.toUpperCase()} · {new Date(row.checkin.created_at).toLocaleString()}
                  </p>
                  {row.voucher && (
                    <p className="mt-0.5 text-[11px] font-mono text-amber-300">
                      Linked Voucher: {formatVoucherCode(row.voucher.code)} ({row.voucher.headline_snapshot})
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => resolve(row.checkin.id, "dismiss")}
                  className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-white/10"
                >
                  <Check className="w-3.5 h-3.5" /> Dismiss
                </button>
                {row.voucher && (
                  <button
                    type="button"
                    onClick={() => resolve(row.checkin.id, "void_voucher")}
                    className="inline-flex items-center gap-1 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Void Voucher
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => resolve(row.checkin.id, "suspend_user")}
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-200 hover:bg-rose-500/25"
                >
                  <Ban className="w-3.5 h-3.5" /> Suspend User
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
