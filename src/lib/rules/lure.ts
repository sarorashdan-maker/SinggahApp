import { LureWindow } from "@/types/quest";

const MYT_OFFSET_MS = 8 * 60 * 60 * 1000;

/**
 * Returns Malaysia Time (UTC+8) date parts without relying on host OS timezone.
 */
export function getMytParts(at: Date = new Date()): {
  localDate: string; // YYYY-MM-DD
  dayOfWeek: number; // 0 = Sun .. 6 = Sat
  timeHHMMSS: string; // HH:MM:SS
  minutesSinceMidnight: number;
} {
  const shifted = new Date(at.getTime() + MYT_OFFSET_MS);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const day = String(shifted.getUTCDate()).padStart(2, "0");
  const hours = shifted.getUTCHours();
  const mins = shifted.getUTCMinutes();
  const secs = shifted.getUTCSeconds();

  return {
    localDate: `${year}-${month}-${day}`,
    dayOfWeek: shifted.getUTCDay(),
    timeHHMMSS: `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`,
    minutesSinceMidnight: hours * 60 + mins,
  };
}

function parseTimeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

/**
 * Mirrors SQL lure_multiplier(place_id, p_at) evaluated in Asia/Kuala_Lumpur (UTC+8).
 */
export function evaluateLureAt(
  lures: LureWindow[],
  placeId: string,
  at: Date = new Date()
): { active: boolean; multiplier: number; label: string | null } {
  const { dayOfWeek, minutesSinceMidnight } = getMytParts(at);

  let bestMultiplier = 1.0;
  let bestLabel: string | null = null;

  for (const w of lures) {
    if (!w.is_enabled || w.place_id !== placeId) continue;
    if (!w.days_of_week.includes(dayOfWeek)) continue;

    const startMin = parseTimeToMinutes(w.start_time);
    const endMin = parseTimeToMinutes(w.end_time);
    if (minutesSinceMidnight >= startMin && minutesSinceMidnight < endMin) {
      if (w.xp_multiplier > bestMultiplier) {
        bestMultiplier = w.xp_multiplier;
        bestLabel = w.label;
      }
    }
  }

  return {
    active: bestMultiplier > 1.0,
    multiplier: bestMultiplier,
    label: bestLabel,
  };
}
