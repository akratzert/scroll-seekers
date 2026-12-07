import type { Tier } from "../scoring/types.ts";

export type VerseRecord = {
  mastery: number;
  attempts: number;
  successes: number;
  perfects: number;
  lapses: number;
  lastTier?: Tier;
  lastSeen: number;
};

export type Progress = {
  verses: Record<string, VerseRecord>;
  runsStarted: number;
  runsCompleted: number;
  doorsOpened: number;
  pureSeals: number;
  lampOil: number;
};

export function emptyProgress(): Progress {
  return {
    verses: {},
    runsStarted: 0,
    runsCompleted: 0,
    doorsOpened: 0,
    pureSeals: 0,
    lampOil: 0,
  };
}

const GAIN: Record<Tier, number> = {
  perfect: 0.22,
  meaning: 0.14,
  almost: 0.03,
  miss: -0.08,
};

const MULTIPLIER: Record<string, number> = {
  "word-lock": 1,
  "fill-gaps": 1.05,
  "first-letter": 1.15,
  "reference-match": 0.85,
  boss: 1.3,
  answer: 1.2,
  practice: 1.1,
};

export function applyMastery(
  record: VerseRecord | undefined,
  tier: Tier,
  puzzle: string,
  now = Date.now(),
): VerseRecord {
  const previous = record ?? {
    mastery: 0,
    attempts: 0,
    successes: 0,
    perfects: 0,
    lapses: 0,
  };
  const delta = GAIN[tier] * (MULTIPLIER[puzzle] ?? 1);
  const success = tier === "perfect" || tier === "meaning";
  return {
    mastery: clamp(previous.mastery + delta),
    attempts: previous.attempts + 1,
    successes: previous.successes + (success ? 1 : 0),
    perfects: previous.perfects + (tier === "perfect" ? 1 : 0),
    lapses: previous.lapses + (tier === "miss" ? 1 : 0),
    lastTier: tier,
    lastSeen: now,
  };
}

export function verseWeight(record: VerseRecord | undefined): number {
  if (!record || record.attempts === 0) return 3;
  const weakness = 1 - record.mastery;
  return 0.35 + weakness * weakness * 2.5 + Math.min(record.lapses, 4) * 0.12;
}

export function masteryLabel(record: VerseRecord | undefined): string {
  if (!record || record.attempts === 0) return "Not yet";
  if (record.mastery < 0.25) return "Learning";
  if (record.mastery < 0.5) return "Familiar";
  if (record.mastery < 0.8) return "Steady";
  return "Kept";
}

function clamp(value: number): number {
  return Math.min(1, Math.max(0, value));
}

const RANK: Record<Tier, number> = { miss: 0, almost: 1, meaning: 2, perfect: 3 };

export function betterTier(current: Tier | undefined, next: Tier): Tier {
  if (!current) return next;
  return RANK[current] >= RANK[next] ? current : next;
}

export function awardFor(tier: Tier, boss: boolean): { oil: number; seal: boolean } {
  if (tier !== "perfect" && tier !== "meaning") return { oil: 0, seal: false };
  const seal = tier === "perfect";
  return { oil: (boss ? 16 : 10) + (seal ? 6 : 0), seal };
}
