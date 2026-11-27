"use client";

import { Delete } from "lucide-react";

export function PinPad({
  value,
  disabled,
  onChange,
  onSubmit,
}: {
  value: string;
  disabled?: boolean;
  onChange: (next: string) => void;
  onSubmit: (pin: string) => void;
}) {
  const push = (digit: string) => {
    if (disabled || value.length >= 4) return;
    const next = value + digit;
    onChange(next);
    if (next.length === 4) {
      onSubmit(next);
    }
  };

  const pop = () => {
    if (disabled || !value.length) return;
    onChange(value.slice(0, -1));
  };

  return (
    <div className="space-y-3">
      {/* 4-dot PIN display */}
      <div className="flex justify-center gap-3">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className={`flex h-12 w-12 items-center justify-center rounded-2xl border text-lg font-black ${
              value[idx]
                ? "border-amber-400 bg-amber-500/20 text-amber-200"
                : "border-white/15 bg-[#090D16] text-slate-600"
            }`}
          >
            {value[idx] ? "•" : ""}
          </div>
        ))}
      </div>

      {/* Numeric keypad */}
      <div className="grid grid-cols-3 gap-2">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
          <button
            key={d}
            type="button"
            disabled={disabled}
            onClick={() => push(d)}
            className="h-12 rounded-xl border border-white/10 bg-white/5 text-base font-black text-white hover:bg-white/10 active:scale-95 disabled:opacity-40 transition"
          >
            {d}
          </button>
        ))}
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChange("")}
          className="h-12 rounded-xl border border-white/10 bg-white/[0.03] text-xs font-bold text-slate-400 hover:bg-white/10"
        >
          Clear
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => push("0")}
          className="h-12 rounded-xl border border-white/10 bg-white/5 text-base font-black text-white hover:bg-white/10 active:scale-95 disabled:opacity-40 transition"
        >
          0
        </button>
        <button
          type="button"
          aria-label="Backspace"
          disabled={disabled}
          onClick={pop}
          className="flex h-12 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/10"
        >
          <Delete className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
