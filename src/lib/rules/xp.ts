export interface RankTier {
  name: string;
  minXp: number;
  nextMinXp: number | null;
}

export const RANKS: RankTier[] = [
  { name: "Explorer", minXp: 0, nextMinXp: 300 },
  { name: "Pathfinder", minXp: 300, nextMinXp: 800 },
  { name: "Trailblazer", minXp: 800, nextMinXp: 1500 },
  { name: "Local Legend", minXp: 1500, nextMinXp: null },
];

export function getRankForXp(xp: number): {
  rank: string;
  minXp: number;
  nextMinXp: number | null;
  progressPct: number;
} {
  const safeXp = Math.max(0, Math.floor(xp));
  let current = RANKS[0];
  for (const tier of RANKS) {
    if (safeXp >= tier.minXp) current = tier;
  }
  if (current.nextMinXp === null) {
    return {
      rank: current.name,
      minXp: current.minXp,
      nextMinXp: null,
      progressPct: 100,
    };
  }
  const span = current.nextMinXp - current.minXp;
  const pct = Math.min(100, Math.round(((safeXp - current.minXp) / span) * 100));
  return {
    rank: current.name,
    minXp: current.minXp,
    nextMinXp: current.nextMinXp,
    progressPct: pct,
  };
}

/**
 * Mirrors SQL record_checkin() XP formula:
 * - First visit: 100% of base XP * lure multiplier
 * - Repeat visit (another MYT day): 25% of base XP * lure multiplier
 */
export function calculateCheckinXp(
  baseXp: number,
  isFirstVisit: boolean,
  lureMultiplier: number
): number {
  const base = isFirstVisit ? baseXp : baseXp * 0.25;
  return Math.round(base * Math.max(1, lureMultiplier));
}
