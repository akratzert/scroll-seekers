import catalogFile from "../data/treasures.json";
import { makeRng } from "./rng.ts";

export type TreasureRarity = "common" | "uncommon" | "rare" | "priceless";
export type TreasureChannel = "chest" | "door" | "boss" | "streak";

export type TreasureDef = {
  id: string;
  name: string;
  rarity: TreasureRarity;
  unique: boolean;
  free: boolean;
  reference: string;
  quote: string;
  note: string;
};

export type TreasureState = {
  counts: Record<string, number>;
};

type WeightRow = Record<"none" | TreasureRarity, number>;

/** Chances out of the row's total. Priceless stays rare. Commons can repeat. */
export const TREASURE_WEIGHTS: Record<TreasureChannel, WeightRow> = {
  chest: { none: 22, common: 48, uncommon: 22, rare: 7, priceless: 1 },
  door: { none: 58, common: 28, uncommon: 10, rare: 3, priceless: 1 },
  boss: { none: 18, common: 32, uncommon: 28, rare: 16, priceless: 6 },
  streak: { none: 20, common: 34, uncommon: 28, rare: 14, priceless: 4 },
};

const RARITY_ORDER: TreasureRarity[] = ["priceless", "rare", "uncommon", "common"];

/** "an" before a vowel sound, so uncommon is "an uncommon treasure". */
export function treasureArticle(rarity: TreasureRarity): "a" | "an" {
  return /^[aeiou]/i.test(rarity) ? "an" : "a";
}

export function treasureRarityLabel(rarity: TreasureRarity): string {
  return `${treasureArticle(rarity)} ${rarity} treasure`;
}

export function treasureFindLine(rarity: TreasureRarity): string {
  return `You found ${treasureRarityLabel(rarity)}!`;
}

export function treasureRarityTitle(rarity: TreasureRarity): string {
  const label = treasureRarityLabel(rarity);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export const treasureCatalog: TreasureDef[] = (catalogFile as { treasures: TreasureDef[] }).treasures;

export function emptyTreasures(): TreasureState {
  return { counts: {} };
}

export function treasureById(id: string): TreasureDef | undefined {
  return treasureCatalog.find((item) => item.id === id);
}

function pickWeighted(seedRng: { next(): number }, row: WeightRow): "none" | TreasureRarity {
  const entries = Object.entries(row) as ["none" | TreasureRarity, number][];
  const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
  let cursor = seedRng.next() * total;
  for (const [key, weight] of entries) {
    cursor -= weight;
    if (cursor < 0) return key;
  }
  return "none";
}

export function rollTreasure(input: {
  seed: string;
  salt: string;
  channel: TreasureChannel;
  fullVersion: boolean;
  owned: TreasureState;
  weights?: Record<TreasureChannel, WeightRow>;
  catalog?: TreasureDef[];
}): TreasureDef | null {
  const weights = input.weights ?? TREASURE_WEIGHTS;
  const catalog = input.catalog ?? treasureCatalog;
  const rng = makeRng(`${input.seed}:treasure:${input.salt}`);
  const rolled = pickWeighted(rng, weights[input.channel]);
  if (rolled === "none") return null;
  const allow = (item: TreasureDef) =>
    (input.fullVersion || item.free) && (!item.unique || (input.owned.counts[item.id] ?? 0) === 0);
  const start = RARITY_ORDER.indexOf(rolled);
  for (let index = start; index < RARITY_ORDER.length; index++) {
    const pool = catalog.filter((item) => item.rarity === RARITY_ORDER[index] && allow(item));
    if (pool.length > 0) return rng.pick(pool);
  }
  return null;
}

export function addTreasure(state: TreasureState, id: string): TreasureState {
  return { counts: { ...state.counts, [id]: (state.counts[id] ?? 0) + 1 } };
}
