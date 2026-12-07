export type Rng = {
  next(): number;
  int(max: number): number;
  pick<T>(items: readonly T[]): T;
  shuffle<T>(items: readonly T[]): T[];
};

export function hashSeed(seed: string): number {
  let hash = 2166136261;
  for (let index = 0; index < seed.length; index++) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function makeRng(seed: string): Rng {
  let state = hashSeed(seed) || 1;
  const next = () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int(max: number) {
      return Math.min(max - 1, Math.floor(next() * max));
    },
    pick(items) {
      if (items.length === 0) throw new Error("Cannot pick from an empty list.");
      return items[Math.floor(next() * items.length)]!;
    },
    shuffle(items) {
      const copy = items.slice();
      for (let index = copy.length - 1; index > 0; index--) {
        const swap = Math.floor(next() * (index + 1));
        const current = copy[index]!;
        copy[index] = copy[swap]!;
        copy[swap] = current;
      }
      return copy;
    },
  };
}

const ADJECTIVES = ["olive", "cedar", "quiet", "golden", "linen", "amber", "river", "clay", "palm", "dawn", "honey", "ink"];
const NOUNS = ["lamp", "lintel", "scroll", "court", "path", "well", "arch", "leaf", "gate", "cistern", "vine", "star"];

export function randomSeed(): string {
  const adjective = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)]!;
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)]!;
  const number = Math.floor(Math.random() * 90 + 10);
  return `${adjective}-${noun}-${number}`;
}

export function normalizeSeed(input: string | undefined): string | null {
  if (!input) return null;
  const cleaned = input
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  if (!cleaned) return null;
  return cleaned.slice(0, 48);
}
