import type { Tier } from "../scoring/types.ts";

export const AWARD_CONFIG = {
  occasionsNeeded: 3,
  masteryThreshold: 0.85,
  reviewFailsToDim: 2,
  hardKinds: ["first-letter", "boss", "answer", "practice"] as const,
};

export type RelicRecord = {
  clears: number;
  occasions: string[];
  earned: boolean;
  dimmed: boolean;
  reviewFails: number;
};

export type Awards = {
  relics: Record<string, RelicRecord>;
  trophies: string[];
  badges: string[];
  lastSuccessDay: string;
  streak: number;
};

export type AwardGroup = {
  id: string;
  name: string;
  itemIds: string[];
};

export type AwardEvent =
  | { kind: "relic"; id: string; name: string; reference: string }
  | { kind: "restored"; id: string; name: string }
  | { kind: "dimmed"; id: string; name: string }
  | { kind: "trophy"; id: string; name: string }
  | { kind: "badge"; id: string; name: string };

const BADGES: { id: string; name: string; test: (awards: Awards) => boolean }[] = [
  { id: "hard-original", name: "Original lamp", test: (awards) => earnedScript(awards, "#original") },
  { id: "hard-latin", name: "Latin lamp", test: (awards) => earnedScript(awards, "#latin") },
  { id: "first-line", name: "First lamp", test: (awards) => earnedCount(awards) >= 1 },
  { id: "lines-10", name: "Ten lines kept", test: (awards) => earnedCount(awards) >= 10 },
  { id: "lines-50", name: "Fifty lines kept", test: (awards) => earnedCount(awards) >= 50 },
  { id: "lines-100", name: "A hundred lines kept", test: (awards) => earnedCount(awards) >= 100 },
  { id: "streak-3", name: "Three-day path", test: (awards) => awards.streak >= 3 },
  { id: "streak-7", name: "Seven-day path", test: (awards) => awards.streak >= 7 },
];

export function emptyAwards(): Awards {
  return { relics: {}, trophies: [], badges: [], lastSuccessDay: "", streak: 0 };
}

export function relicName(reference: string, collection: string | undefined, script?: string): string {
  if (script === "latin") return `Latin lamp of ${reference}`;
  if (script === "original" || script === "greek" || script === "hebrew") return `Original lamp of ${reference}`;
  return collection === "charter" ? `Seal of ${reference}` : `Lamp of ${reference}`;
}

export function awardScript(id: string): "original" | "latin" | undefined {
  if (id.endsWith("#latin")) return "latin";
  if (id.endsWith("#original")) return "original";
  return undefined;
}

function earnedScript(awards: Awards, suffix: "#original" | "#latin"): boolean {
  return Object.entries(awards.relics).some(([id, relic]) => relic.earned && id.endsWith(suffix));
}

export function earnedCount(awards: Awards): number {
  return Object.values(awards.relics).filter((relic) => relic.earned).length;
}

function blank(): RelicRecord {
  return { clears: 0, occasions: [], earned: false, dimmed: false, reviewFails: 0 };
}

function previousDay(day: string): string {
  const [year, month, date] = day.split("-").map(Number);
  const value = new Date(Date.UTC(year || 1970, (month || 1) - 1, date || 1));
  value.setUTCDate(value.getUTCDate() - 1);
  return value.toISOString().slice(0, 10);
}

export function isHardKind(kind: string): boolean {
  return (AWARD_CONFIG.hardKinds as readonly string[]).includes(kind);
}

export function recordRecall(input: {
  awards: Awards;
  itemId: string;
  reference: string;
  collection?: string;
  tier: Tier;
  peeked: boolean;
  kind: string;
  cracked: boolean;
  day: string;
  seed: string;
  mastery: number;
  groups: AwardGroup[];
}): { awards: Awards; events: AwardEvent[] } {
  const awards: Awards = {
    ...input.awards,
    relics: { ...input.awards.relics },
    trophies: input.awards.trophies.slice(),
    badges: input.awards.badges.slice(),
  };
  const events: AwardEvent[] = [];
  const relic = { ...(awards.relics[input.itemId] ?? blank()) };
  const clean = (input.tier === "perfect" || input.tier === "meaning") && !input.peeked;
  const hard = isHardKind(input.kind);
  const name = relicName(input.reference, input.collection, awardScript(input.itemId));

  if (clean) {
    relic.clears += 1;
    if (hard) {
      const occasion = `${input.day}|${input.seed}`;
      if (!relic.occasions.includes(occasion)) relic.occasions = [...relic.occasions, occasion];
      if (input.day === awards.lastSuccessDay) {
        // The same day does not lengthen a streak.
      } else if (awards.lastSuccessDay === previousDay(input.day)) {
        awards.streak += 1;
      } else {
        awards.streak = 1;
      }
      awards.lastSuccessDay = input.day;
    }
    if (relic.dimmed) {
      relic.dimmed = false;
      relic.reviewFails = 0;
      events.push({ kind: "restored", id: input.itemId, name });
    } else {
      relic.reviewFails = 0;
    }
    const memorized =
      relic.occasions.length >= AWARD_CONFIG.occasionsNeeded ||
      (input.mastery >= AWARD_CONFIG.masteryThreshold && relic.occasions.length >= 1);
    if (hard && memorized && !relic.earned) {
      relic.earned = true;
      events.push({ kind: "relic", id: input.itemId, name, reference: input.reference });
    }
  } else if (input.cracked && (input.tier === "miss" || input.tier === "almost")) {
    relic.reviewFails += 1;
    if (relic.earned && !relic.dimmed && relic.reviewFails >= AWARD_CONFIG.reviewFailsToDim) {
      relic.dimmed = true;
      events.push({ kind: "dimmed", id: input.itemId, name });
    }
  }

  awards.relics[input.itemId] = relic;

  for (const group of input.groups) {
    if (awards.trophies.includes(group.id) || group.itemIds.length === 0) continue;
    const complete = group.itemIds.every((id) => (awards.relics[id]?.clears ?? 0) >= 1);
    if (complete) {
      awards.trophies.push(group.id);
      events.push({ kind: "trophy", id: group.id, name: group.name });
    }
  }

  for (const badge of BADGES) {
    if (!awards.badges.includes(badge.id) && badge.test(awards)) {
      awards.badges.push(badge.id);
      events.push({ kind: "badge", id: badge.id, name: badge.name });
    }
  }

  return { awards, events };
}
