import actsRaw from "./canon/acts.json";
import deuterocanonRaw from "./canon/deuterocanon.json";
import generalRaw from "./canon/general.json";
import gospelsRaw from "./canon/gospels.json";
import historyRaw from "./canon/history.json";
import lawRaw from "./canon/law.json";
import majorRaw from "./canon/major-prophets.json";
import minorRaw from "./canon/minor-prophets.json";
import paulineRaw from "./canon/pauline.json";
import revelationRaw from "./canon/revelation.json";
import wisdomRaw from "./canon/wisdom.json";
import apostlesRaw from "./charter/apostles.json";
import athanasianRaw from "./charter/athanasian.json";
import commandsRaw from "./charter/commands.json";
import heidelbergRaw from "./charter/heidelberg.json";
import keachRaw from "./charter/keach.json";
import niceneRaw from "./charter/nicene.json";
import prayerRaw from "./charter/prayer.json";
import wscRaw from "./charter/wsc.json";
import contentRaw from "./content.json";
import type { ContentPack } from "./contentTypes.ts";
import verseRaw from "./verses.json";
import { parseContentPack, parseVersePack, type ParseResult } from "./validate.ts";
import type { Verse } from "../scoring/types.ts";

const CANON_PACKS = [
  lawRaw,
  historyRaw,
  wisdomRaw,
  majorRaw,
  minorRaw,
  gospelsRaw,
  actsRaw,
  paulineRaw,
  generalRaw,
  revelationRaw,
];

function must<T>(result: ParseResult<T>): T {
  if (!result.ok) throw new Error(result.error);
  return result.value;
}

export const builtinVersePack = must(parseVersePack(verseRaw));
export const canonVersePacks = CANON_PACKS.map((raw) => must(parseVersePack(raw)));
export const builtinVerses: Verse[] = canonVersePacks.reduce(
  (verses, pack) => mergeVerses(verses, pack.verses),
  builtinVersePack.verses,
);
export const deuterocanonVerses: Verse[] = must(parseVersePack(deuterocanonRaw)).verses;
const CHARTER_PACKS = [apostlesRaw, niceneRaw, athanasianRaw, wscRaw, heidelbergRaw, keachRaw, prayerRaw, commandsRaw];
export const charterItems: Verse[] = CHARTER_PACKS.flatMap((raw) => must(parseVersePack(raw)).verses);
export const builtinContentPack = must(parseContentPack(contentRaw));

export function bibleShelf(base: Verse[], showDeuterocanon: boolean): Verse[] {
  const protestant = base.filter((verse) => verse.collection !== "deuterocanon" && verse.section !== "deuterocanon");
  return showDeuterocanon ? mergeVerses(protestant, deuterocanonVerses) : protestant;
}

export function mergeVerses(base: Verse[], extra: Verse[]): Verse[] {
  const map = new Map(base.map((verse) => [verse.id, verse]));
  for (const verse of extra) map.set(verse.id, verse);
  return [...map.values()];
}

function joinLists(base: string[], extra: string[]): string[] {
  return [...base, ...extra.filter((item) => !base.includes(item))];
}

export function mergeContent(base: ContentPack, extra: ContentPack): ContentPack {
  return {
    id: base.id,
    name: base.name,
    roomNames: joinLists(base.roomNames, extra.roomNames),
    descriptionTemplates: joinLists(base.descriptionTemplates, extra.descriptionTemplates),
    materials: joinLists(base.materials, extra.materials),
    lights: joinLists(base.lights, extra.lights),
    details: joinLists(base.details, extra.details),
    inscriptions: joinLists(base.inscriptions, extra.inscriptions),
    questIntros: joinLists(base.questIntros, extra.questIntros),
    bossIntros: joinLists(base.bossIntros, extra.bossIntros),
    crackedLines: joinLists(base.crackedLines, extra.crackedLines),
    sideNotes: joinLists(base.sideNotes, extra.sideNotes),
    entranceLines: joinLists(base.entranceLines, extra.entranceLines),
    wordLockHints: joinLists(base.wordLockHints, extra.wordLockHints),
    fillGapHints: joinLists(base.fillGapHints, extra.fillGapHints),
    firstLetterHints: joinLists(base.firstLetterHints, extra.firstLetterHints),
    referenceHints: joinLists(base.referenceHints, extra.referenceHints),
    bossHints: joinLists(base.bossHints, extra.bossHints),
  };
}

export async function loadOptionalPacks(): Promise<{
  verses: Verse[];
  content: ContentPack | null;
  note: string | null;
}> {
  const notes: string[] = [];
  let verses: Verse[] = [];
  let content: ContentPack | null = null;

  // public/packs is empty unless someone drops a file in before the build.
  // Skip the request then, so a static host does not 404 for a pack that was never shipped.
  if (!__OPTIONAL_VERSE_PACK__ && !__OPTIONAL_CONTENT_PACK__) {
    return { verses, content, note: null };
  }

  const load = async (file: string) => {
    const path = `${import.meta.env.BASE_URL}${file}`;
    const response = await fetch(path, { cache: "no-store", signal: AbortSignal.timeout(2500) });
    if (!response.ok) return null;
    const type = response.headers.get("content-type") ?? "";
    if (!type.includes("json")) return null;
    return response.json() as Promise<unknown>;
  };

  if (__OPTIONAL_VERSE_PACK__) {
    try {
      const raw = await load("packs/verses.json");
      if (raw) {
        const parsed = parseVersePack(raw);
        if (parsed.ok) verses = parsed.value.verses;
        else notes.push(parsed.error);
      }
    } catch (error) {
      if (error instanceof SyntaxError) notes.push("The optional verse pack is not valid JSON.");
    }
  }

  if (__OPTIONAL_CONTENT_PACK__) {
    try {
      const raw = await load("packs/content.json");
      if (raw) {
        const parsed = parseContentPack(raw);
        if (parsed.ok) content = parsed.value;
        else notes.push(parsed.error);
      }
    } catch (error) {
      if (error instanceof SyntaxError) notes.push("The optional content pack is not valid JSON.");
    }
  }

  return { verses, content, note: notes[0] ?? null };
}
