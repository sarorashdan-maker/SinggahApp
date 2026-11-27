"use client";

import React from "react";
import { AlertTriangle, CameraOff, Compass, Lock, WifiOff } from "lucide-react";

type Variant = "empty" | "error" | "gps" | "camera" | "offline" | "locked";

interface StateScreenProps {
  variant?: Variant;
  title: string;
  description: string;
  action?: React.ReactNode;
}

const ICONS: Record<Variant, React.ReactNode> = {
  empty: <Compass className="w-8 h-8 text-amber-400" />,
  error: <AlertTriangle className="w-8 h-8 text-rose-400" />,
  gps: <Compass className="w-8 h-8 text-teal-400" />,
  camera: <CameraOff className="w-8 h-8 text-amber-400" />,
  offline: <WifiOff className="w-8 h-8 text-amber-400" />,
  locked: <Lock className="w-8 h-8 text-rose-400" />,
};

export function StateScreen({
  variant = "empty",
  title,
  description,
  action,
}: StateScreenProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#0F172A]/80 p-6 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/5 border border-white/10">
        {ICONS[variant]}
      </div>
      <h2 className="mt-3 text-sm font-extrabold text-white">{title}</h2>
      <p className="mt-1.5 max-w-[300px] text-xs leading-relaxed text-slate-300">
        {description}
      </p>
      {action && <div className="mt-4 w-full">{action}</div>}
    </div>
  );
}
