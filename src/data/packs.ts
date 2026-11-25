import contentRaw from "./content.json";
import type { ContentPack } from "./contentTypes.ts";
import verseRaw from "./verses.json";
import { parseContentPack, parseVersePack, type ParseResult } from "./validate.ts";
import type { Verse } from "../scoring/types.ts";

function must<T>(result: ParseResult<T>): T {
  if (!result.ok) throw new Error(result.error);
  return result.value;
}

export const builtinVersePack = must(parseVersePack(verseRaw));
export const builtinContentPack = must(parseContentPack(contentRaw));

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

  const load = async (path: string) => {
    const response = await fetch(path, { cache: "no-store", signal: AbortSignal.timeout(2500) });
    if (!response.ok) return null;
    const type = response.headers.get("content-type") ?? "";
    if (!type.includes("json")) return null;
    return response.json() as Promise<unknown>;
  };

  try {
    const raw = await load("/packs/verses.json");
    if (raw) {
      const parsed = parseVersePack(raw);
      if (parsed.ok) verses = parsed.value.verses;
      else notes.push(parsed.error);
    }
  } catch (error) {
    if (error instanceof SyntaxError) notes.push("The optional verse pack is not valid JSON.");
  }

  try {
    const raw = await load("/packs/content.json");
    if (raw) {
      const parsed = parseContentPack(raw);
      if (parsed.ok) content = parsed.value;
      else notes.push(parsed.error);
    }
  } catch (error) {
    if (error instanceof SyntaxError) notes.push("The optional content pack is not valid JSON.");
  }

  return { verses, content, note: notes[0] ?? null };
}
