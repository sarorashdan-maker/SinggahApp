import { bearing as turfBearing, distance as turfDistance, point } from "@turf/turf";
import { Coordinates, Place } from "@/types/quest";

export const DEFAULT_UNLOCK_RADIUS_M = 75;
export const MAX_GPS_ACCURACY_M = 100;
export const MAX_ACCURACY_ALLOWANCE_M = 30;
export const IMPOSSIBLE_SPEED_KMH = 120;
export const QR_FAR_FLAG_METERS = 500;

export function getDistanceMeters(from: Coordinates, to: Coordinates): number {
  const km = turfDistance(point([from.lng, from.lat]), point([to.lng, to.lat]), {
    units: "kilometers",
  });
  return Math.round(km * 1000);
}

export function getBearingDegrees(from: Coordinates, to: Coordinates): number {
  const raw = turfBearing(point([from.lng, from.lat]), point([to.lng, to.lat]));
  return (raw + 360) % 360;
}

export function bearingToCompass(deg: number): string {
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return dirs[Math.round(((deg % 360) / 45)) % 8];
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.max(0, Math.round(meters))}m`;
  return `${(meters / 1000).toFixed(2)}km`;
}

/**
 * Mirrors SQL record_checkin() GPS validation:
 * - Partners NEVER unlock via GPS (R1)
 * - Accuracy must be <= 100m
 * - Effective radius = unlock_radius_m + clamp(accuracy, 0, 30)
 */
export function evaluateGpsUnlock(
  player: Coordinates | null,
  place: Pick<Place, "kind" | "lat" | "lng" | "unlock_radius_m">
):
  | { ok: true; distance_m: number }
  | {
      ok: false;
      status: "qr_required" | "location_required" | "accuracy_too_low" | "too_far";
      distance_m?: number;
      accuracy_m?: number;
    } {
  if (place.kind === "partner") {
    return { ok: false, status: "qr_required" };
  }
  if (!player) {
    return { ok: false, status: "location_required" };
  }
  const accuracy = player.accuracy ?? 9999;
  if (accuracy > MAX_GPS_ACCURACY_M) {
    return { ok: false, status: "accuracy_too_low", accuracy_m: Math.round(accuracy) };
  }
  const dist = getDistanceMeters(player, { lat: place.lat, lng: place.lng });
  const allowance = Math.max(0, Math.min(accuracy, MAX_ACCURACY_ALLOWANCE_M));
  const allowedRadius = (place.unlock_radius_m || DEFAULT_UNLOCK_RADIUS_M) + allowance;
  if (dist > allowedRadius) {
    return { ok: false, status: "too_far", distance_m: dist };
  }
  return { ok: true, distance_m: dist };
}

/**
 * Computes anti-spoof speed flag between two consecutive located check-ins.
 */
export function isImpossibleTravel(
  prev: { coords: Coordinates; timestamp: string },
  next: { coords: Coordinates; timestamp: string }
): boolean {
  const distM = getDistanceMeters(prev.coords, next.coords);
  const secs = Math.max(
    (new Date(next.timestamp).getTime() - new Date(prev.timestamp).getTime()) / 1000,
    1
  );
  const kmh = (distM / secs) * 3.6;
  return kmh > IMPOSSIBLE_SPEED_KMH;
}

/** Helper for Walk Simulator */
export function nudgeCoordinates(
  current: Coordinates,
  dNorthMeters: number,
  dEastMeters: number
): Coordinates {
  const R = 6378137;
  const dLat = (dNorthMeters / R) * (180 / Math.PI);
  const dLng =
    (dEastMeters / (R * Math.cos((Math.PI * current.lat) / 180))) * (180 / Math.PI);
  return {
    lat: current.lat + dLat,
    lng: current.lng + dLng,
    accuracy: current.accuracy ?? 12,
  };
}

export function stepToward(
  current: Coordinates,
  target: Coordinates,
  stepMeters = 25
): Coordinates {
  const dist = getDistanceMeters(current, target);
  if (dist <= stepMeters || dist === 0) {
    return { lat: target.lat, lng: target.lng, accuracy: 10 };
  }
  const frac = stepMeters / dist;
  return {
    lat: current.lat + (target.lat - current.lat) * frac,
    lng: current.lng + (target.lng - current.lng) * frac,
    accuracy: 12,
  };
}
