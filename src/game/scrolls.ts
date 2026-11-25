import { makeRng } from "./rng.ts";

export type ScrollEntry = {
  id: string;
  title: string;
  reference: string;
  note: string;
  sources: string;
  free: boolean;
};

export type ScrollPack = {
  id: string;
  name: string;
  scrolls: ScrollEntry[];
};

export type ScrollState = {
  found: string[];
};

/**
 * About one new scroll every this many expeditions.
 * 2 is a little more often, 4 is rarer, 3 is the middle of "every 2–4 runs".
 * Drop a new JSON file in src/data/scrolls and it joins the library with no code change.
 */
export const SCROLL_DROP_CONFIG = {
  averageRunsPerScroll: 3,
};

const files = import.meta.glob("../data/scrolls/*.json", { eager: true }) as Record<string, { default: ScrollPack }>;

export const scrollPacks: ScrollPack[] = Object.keys(files)
  .sort()
  .map((key) => files[key]!.default);

export const scrollCatalog: ScrollEntry[] = scrollPacks.flatMap((pack) => pack.scrolls);

export function emptyScrolls(): ScrollState {
  return { found: [] };
}

export function scrollById(id: string): ScrollEntry | undefined {
  return scrollCatalog.find((scroll) => scroll.id === id);
}

export function planScrollDrop(input: {
  seed: string;
  places: readonly string[];
  ownedIds: readonly string[];
  fullVersion: boolean;
  catalog?: readonly ScrollEntry[];
  config?: { averageRunsPerScroll: number };
}): { placeId: string; scrollId: string } | null {
  const config = input.config ?? SCROLL_DROP_CONFIG;
  if (config.averageRunsPerScroll <= 0 || input.places.length === 0) return null;
  const rng = makeRng(`${input.seed}:scroll`);
  if (rng.next() >= 1 / config.averageRunsPerScroll) return null;
  const owned = new Set(input.ownedIds);
  const catalog = input.catalog ?? scrollCatalog;
  const eligible = catalog.filter((scroll) => !owned.has(scroll.id) && (input.fullVersion || scroll.free));
  if (eligible.length === 0) return null;
  return {
    placeId: rng.pick(input.places),
    scrollId: rng.pick(eligible).id,
  };
}

export function grantScroll(found: readonly string[], id: string): string[] {
  return found.includes(id) ? [...found] : [...found, id];
}
