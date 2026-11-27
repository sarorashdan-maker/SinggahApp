"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type maplibregl from "maplibre-gl";
import { Compass, Radio } from "lucide-react";
import { BRAND } from "@/config/brand";
import { formatDistance, getDistanceMeters } from "@/lib/rules/geofence";
import { Coordinates, NearbyPlaceDTO, Quest } from "@/types/quest";

interface RadarMapProps {
  places: NearbyPlaceDTO[];
  activeQuest: Quest | null;
  coords: Coordinates | null;
  selectedPlaceId: string | null;
  rainyOnly: boolean;
  walkSimEnabled: boolean;
  gpsStatus: "prompt" | "live" | "simulated" | "denied";
  onSelectPlace: (placeId: string) => void;
  onTeleport?: (coords: Coordinates) => void;
}

/**
 * Battery-safe Mode A Map: MapLibre GL JS + OpenFreeMap vector tiles (/map-style.json),
 * with an automatic Kuching Riverfront interactive SVG vector fallback if WebGL/tiles fail offline.
 */
export function RadarMap({
  places,
  activeQuest,
  coords,
  selectedPlaceId,
  rainyOnly,
  walkSimEnabled,
  gpsStatus,
  onSelectPlace,
  onTeleport,
}: RadarMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const playerMarkerRef = useRef<maplibregl.Marker | null>(null);

  const [mapReady, setMapReady] = useState(false);
  const [useFallback, setUseFallback] = useState(false);

  const visiblePlaces = useMemo(
    () => (rainyOnly ? places.filter((p) => p.is_indoor) : places),
    [places, rainyOnly]
  );

  const stepOrderByPlace = useMemo(() => {
    const m = new Map<string, number>();
    activeQuest?.stops.forEach((s) => m.set(s.place_id, s.step_order));
    return m;
  }, [activeQuest]);

  // Mount MapLibre GL JS once
  useEffect(() => {
    if (useFallback || !containerRef.current) return;
    let cancelled = false;

    async function init() {
      try {
        const ml = (await import("maplibre-gl")).default;
        if (cancelled || !containerRef.current) return;

        const map = new ml.Map({
          container: containerRef.current,
          style: BRAND.mapStyleUrl,
          center: [coords?.lng ?? 110.3455, coords?.lat ?? 1.5585],
          zoom: 15.8,
          attributionControl: { compact: true },
        });
        mapRef.current = map;

        const failTimer = setTimeout(() => {
          if (!mapReady && !cancelled) setUseFallback(true);
        }, 4500);

        map.on("error", () => {
          clearTimeout(failTimer);
          if (!cancelled) setUseFallback(true);
        });

        map.on("load", () => {
          clearTimeout(failTimer);
          if (!cancelled) setMapReady(true);
        });

        map.on("click", (e) => {
          if (walkSimEnabled && onTeleport) {
            onTeleport({ lat: e.lngLat.lat, lng: e.lngLat.lng, accuracy: 10 });
          }
        });
      } catch {
        if (!cancelled) setUseFallback(true);
      }
    }

    init();

    return () => {
      cancelled = true;
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      playerMarkerRef.current?.remove();
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [useFallback]);

  // Sync MapLibre markers
  useEffect(() => {
    if (!mapReady || !mapRef.current || useFallback) return;
    let active = true;

    async function syncMarkers() {
      const ml = (await import("maplibre-gl")).default;
      if (!active || !mapRef.current) return;

      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];

      for (const p of visiblePlaces) {
        const step = stepOrderByPlace.get(p.id);
        const selected = p.id === selectedPlaceId;
        const el = document.createElement("button");
        el.type = "button";
        el.style.position = "relative";
        el.style.display = "flex";
        el.style.alignItems = "center";
        el.style.justifyContent = "center";
        el.style.width = selected ? "38px" : "30px";
        el.style.height = selected ? "38px" : "30px";
        el.style.borderRadius = "9999px";
        el.style.fontWeight = "800";
        el.style.fontSize = "12px";
        el.style.color = "#F8FAFC";
        el.style.cursor = "pointer";
        el.style.border = p.visited
          ? "2px solid #34D399"
          : p.lure_active
          ? "2.5px solid #FDE047"
          : p.kind === "partner"
          ? "2px solid #F59E0B"
          : "2px solid #38BDF8";
        el.style.background = p.visited
          ? "#065F46"
          : p.kind === "partner"
          ? "#78350F"
          : "#0F172A";
        el.style.boxShadow = p.lure_active
          ? "0 0 18px rgba(245,158,11,0.9)"
          : "0 4px 12px rgba(0,0,0,0.6)";
        el.textContent = p.visited ? "✓" : step ? String(step) : p.kind === "partner" ? "★" : "•";

        if (p.lure_active) {
          const badge = document.createElement("span");
          badge.textContent = `${p.lure_multiplier}X`;
          badge.style.position = "absolute";
          badge.style.top = "-12px";
          badge.style.right = "-10px";
          badge.style.background = "#F59E0B";
          badge.style.color = "#090D16";
          badge.style.fontSize = "9px";
          badge.style.fontWeight = "900";
          badge.style.padding = "1px 4px";
          badge.style.borderRadius = "9999px";
          el.appendChild(badge);
        }

        el.addEventListener("click", (evt) => {
          evt.stopPropagation();
          onSelectPlace(p.id);
        });

        const marker = new ml.Marker({ element: el })
          .setLngLat([p.lng, p.lat])
          .addTo(mapRef.current!);
        markersRef.current.push(marker);
      }

      if (coords) {
        if (!playerMarkerRef.current) {
          const pEl = document.createElement("div");
          pEl.style.width = "16px";
          pEl.style.height = "16px";
          pEl.style.borderRadius = "9999px";
          pEl.style.background = "#14B8A6";
          pEl.style.border = "3px solid #FFFFFF";
          pEl.style.boxShadow = "0 0 18px rgba(20,184,166,0.95)";
          playerMarkerRef.current = new ml.Marker({ element: pEl })
            .setLngLat([coords.lng, coords.lat])
            .addTo(mapRef.current!);
        } else {
          playerMarkerRef.current.setLngLat([coords.lng, coords.lat]);
        }
      }
    }

    syncMarkers();
    return () => {
      active = false;
    };
  }, [mapReady, useFallback, visiblePlaces, stepOrderByPlace, selectedPlaceId, coords, onSelectPlace]);

  // SVG Kuching Heritage Vector Fallback projection
  const proj = useMemo(() => {
    const pts = [
      ...visiblePlaces.map((p) => ({ lat: p.lat, lng: p.lng })),
      ...(coords ? [coords] : []),
    ];
    const lats = pts.length ? pts.map((p) => p.lat) : [1.557, 1.56];
    const lngs = pts.length ? pts.map((p) => p.lng) : [110.342, 110.349];
    const minLat = Math.min(...lats) - 0.0008;
    const maxLat = Math.max(...lats) + 0.0008;
    const minLng = Math.min(...lngs) - 0.0008;
    const maxLng = Math.max(...lngs) + 0.0008;

    const toXY = (c: Coordinates) => ({
      x: ((c.lng - minLng) / Math.max(0.0001, maxLng - minLng)) * 360 + 20,
      y: (1 - (c.lat - minLat) / Math.max(0.0001, maxLat - minLat)) * 280 + 20,
    });
    const toCoord = (x: number, y: number): Coordinates => ({
      lng: ((x - 20) / 360) * (maxLng - minLng) + minLng,
      lat: (1 - (y - 20) / 280) * (maxLat - minLat) + minLat,
      accuracy: 10,
    });
    return { toXY, toCoord };
  }, [visiblePlaces, coords]);

  const playerXY = coords ? proj.toXY(coords) : null;

  return (
    <div className="relative h-[40vh] min-h-[260px] w-full overflow-hidden border-b border-white/10 bg-[#0A1120]">
      {!useFallback ? (
        <div ref={containerRef} className="h-full w-full" />
      ) : (
        <svg
          viewBox="0 0 400 320"
          className="h-full w-full cursor-crosshair select-none"
          preserveAspectRatio="xMidYMid slice"
          onClick={(e) => {
            if (!walkSimEnabled || !onTeleport) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const x = ((e.clientX - rect.left) / rect.width) * 400;
            const y = ((e.clientY - rect.top) / rect.height) * 320;
            onTeleport(proj.toCoord(x, y));
          }}
        >
          <defs>
            <linearGradient id="river" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#0C2440" />
              <stop offset="100%" stopColor="#0E2E4A" />
            </linearGradient>
          </defs>
          <rect width="400" height="320" fill="#090F1D" />
          {/* Sarawak River band along top */}
          <path d="M0 0 L400 0 L400 58 Q280 72 180 54 T0 64 Z" fill="url(#river)" />
          <text x="18" y="34" fill="#38BDF8" fontSize="9" fontWeight="700" opacity="0.55" letterSpacing="2">
            SARAWAK RIVER · KUCHING WATERFRONT
          </text>

          {/* Subtle street grid */}
          <g stroke="#1E293B" strokeWidth="1" opacity="0.55">
            {[50, 110, 170, 230, 290, 350].map((x) => (
              <line key={x} x1={x} y1="60" x2={x} y2="320" />
            ))}
            {[100, 155, 210, 265].map((y) => (
              <line key={y} x1="0" y1={y} x2="400" y2={y} />
            ))}
          </g>
          <text x="150" y="254" fill="#475569" fontSize="8" fontWeight="700" letterSpacing="1.5">
            CARPENTER STREET · MAIN BAZAAR
          </text>

          {/* Pins */}
          {visiblePlaces.map((p) => {
            const { x, y } = proj.toXY({ lat: p.lat, lng: p.lng });
            const step = stepOrderByPlace.get(p.id);
            const selected = p.id === selectedPlaceId;
            const dist = coords ? getDistanceMeters(coords, p) : null;

            return (
              <g
                key={p.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectPlace(p.id);
                }}
                className="cursor-pointer"
              >
                {selected && (
                  <circle cx={x} cy={y} r="20" fill="none" stroke="#FDE047" strokeWidth="1.5" opacity="0.8" />
                )}
                <circle
                  cx={x}
                  cy={y}
                  r={selected ? 14 : 11.5}
                  fill={p.visited ? "#065F46" : p.kind === "partner" ? "#78350F" : "#1E293B"}
                  stroke={p.visited ? "#34D399" : p.lure_active ? "#FDE047" : p.kind === "partner" ? "#F59E0B" : "#38BDF8"}
                  strokeWidth="2.2"
                />
                <text x={x} y={y + 4} textAnchor="middle" fill="#F8FAFC" fontSize="10" fontWeight="800">
                  {p.visited ? "✓" : step ?? (p.kind === "partner" ? "★" : "•")}
                </text>

                {p.lure_active && (
                  <g transform={`translate(${x + 14}, ${y - 14})`}>
                    <rect x="-13" y="-7" width="26" height="13" rx="6" fill="#F59E0B" />
                    <text x="0" y="2.5" textAnchor="middle" fill="#090D16" fontSize="7.5" fontWeight="900">
                      {p.lure_multiplier}X
                    </text>
                  </g>
                )}

                {selected && (
                  <g transform={`translate(${x}, ${y - 23})`}>
                    <rect x="-54" y="-11" width="108" height="17" rx="8" fill="#090D16" fillOpacity="0.92" stroke="#F59E0B" strokeWidth="0.9" />
                    <text x="0" y="0.5" textAnchor="middle" fill="#F8FAFC" fontSize="8" fontWeight="700">
                      {p.short_name}{dist !== null ? ` · ${formatDistance(dist)}` : ""}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {playerXY && (
            <g transform={`translate(${playerXY.x}, ${playerXY.y})`}>
              <circle r="18" fill="#14B8A6" fillOpacity="0.2">
                <animate attributeName="r" values="9;24;9" dur="2.2s" repeatCount="indefinite" />
                <animate attributeName="fill-opacity" values="0.35;0;0.35" dur="2.2s" repeatCount="indefinite" />
              </circle>
              <circle r="7" fill="#14B8A6" stroke="#FFFFFF" strokeWidth="2.2" />
            </g>
          )}
        </svg>
      )}

      {/* Telemetry overlays */}
      <div className="pointer-events-none absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 rounded-full border border-white/10 bg-[#090D16]/85 px-2.5 py-1 text-[10px] font-bold text-slate-200 backdrop-blur-md">
          <Radio
            className={`w-3 h-3 ${
              gpsStatus === "live"
                ? "text-emerald-400 animate-pulse"
                : gpsStatus === "simulated"
                ? "text-teal-400 animate-pulse"
                : "text-amber-400"
            }`}
          />
          <span>
            {gpsStatus === "live"
              ? "GPS Live · Camera Off"
              : gpsStatus === "simulated"
              ? "Walk Sim · Camera Off"
              : "List & QR Mode"}
          </span>
        </div>

        <div className="flex items-center gap-1 rounded-full border border-white/10 bg-[#090D16]/85 px-2.5 py-1 text-[10px] font-semibold text-amber-300 backdrop-blur-md">
          <Compass className="w-3 h-3" />
          <span>{useFallback ? "Kuching Vector" : "OpenFreeMap"}</span>
        </div>
      </div>

      <div className="pointer-events-none absolute bottom-1.5 right-2 rounded bg-black/60 px-1.5 py-0.5 text-[9px] text-slate-400">
        © OpenFreeMap · OpenStreetMap contributors
      </div>
    </div>
  );
}
