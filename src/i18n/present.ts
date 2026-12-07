import { charterItems, deuterocanonVerses, builtinVerses } from "../data/packs.ts";
import creedsFile from "../data/es/creeds.json";
import rvFile from "../data/es/rv1909.json";
import torresFile from "../data/es/torres-amat.json";
import deFile from "../data/texts/de.json";
import faFile from "../data/texts/fa.json";
import frFile from "../data/texts/fr.json";
import heFile from "../data/texts/he.json";
import jaFile from "../data/texts/ja.json";
import koFile from "../data/texts/ko.json";
import ptFile from "../data/texts/pt.json";
import ruFile from "../data/texts/ru.json";
import tlFile from "../data/texts/tl.json";
import zhHansFile from "../data/texts/zh-Hans.json";
import zhFile from "../data/texts/zh.json";
import originalFile from "../data/texts/original.json";
import vulgateFile from "../data/texts/vulgate.json";
import type { HardMode } from "../game/settings.ts";
import type { Verse } from "../scoring/types.ts";
import type { Locale } from "./detect.ts";
import { placeName } from "./names.ts";

const englishVerse = new Map<string, Verse>(
  [...builtinVerses, ...charterItems, ...deuterocanonVerses].map((verse) => [verse.id, verse]),
);

type Row = { reference: string; text: string; book: string; script?: "greek" | "hebrew" | "latin" };
type CorpusFile = { verses: Record<string, Row> };

const original = (originalFile as CorpusFile).verses;
const vulgate = (vulgateFile as CorpusFile).verses;

const canon: Partial<Record<Locale, Record<string, Row>>> = {
  es: (rvFile as CorpusFile).verses,
  pt: (ptFile as CorpusFile).verses,
  tl: (tlFile as CorpusFile).verses,
  zh: (zhFile as CorpusFile).verses,
  "zh-Hans": (zhHansFile as CorpusFile).verses,
  de: (deFile as CorpusFile).verses,
  ru: (ruFile as CorpusFile).verses,
  fr: (frFile as CorpusFile).verses,
  he: (heFile as CorpusFile).verses,
  fa: (faFile as CorpusFile).verses,
  ko: (koFile as CorpusFile).verses,
  ja: (jaFile as CorpusFile).verses,
};

const deut: Partial<Record<Locale, Record<string, Row>>> = {
  es: (torresFile as CorpusFile).verses,
};

const creeds: Partial<Record<Locale, Record<string, Row>>> = {
  es: (creedsFile as CorpusFile).verses,
};

/**
 * Several texts can sit behind one locale: a Protestant canon, a deuterocanon,
 * and creed lines. English stays the stored verse so a run can flip back.
 * A later original-language mode can register another corpus on the same map.
 */
export function lookupVerse(locale: Locale, id: string): Row | null {
  return creeds[locale]?.[id] ?? canon[locale]?.[id] ?? deut[locale]?.[id] ?? null;
}

export function spanishVerse(id: string): Row | null {
  return lookupVerse("es", id);
}

/**
 * Locale text first, then a Hard Mode corpus when that line exists.
 * The translation stays on the verse as a hint. Creeds with no Greek,
 * Hebrew, or Latin line stay in the active language.
 */
export function presentVerse(verse: Verse, locale: Locale, hardMode: HardMode = "off"): Verse {
  const translated = localizeVerse(verse, locale);
  if (hardMode === "off") return translated;
  const row = (hardMode === "latin" ? vulgate : original)[verse.id];
  if (!row?.script) return translated;
  return {
    ...translated,
    text: row.text,
    reference: row.reference,
    book: row.book,
    script: row.script,
    hintText: translated.text,
    hintReference: translated.reference,
    awardId: `${verse.id}#${hardMode === "latin" ? "latin" : "original"}`,
  };
}

export function localizeVerse(verse: Verse, locale: Locale): Verse {
  const base = englishVerse.get(verse.id) ?? verse;
  if (locale === "en") return base;
  const row = lookupVerse(locale, verse.id);
  if (!row) return base;
  return { ...base, text: row.text, reference: row.reference, book: row.book };
}

export function verseInEnglish(verse: Verse, locale: Locale): boolean {
  return locale !== "en" && !lookupVerse(locale, verse.id);
}

/** Spanish has Torres Amat. Other locales still read the Hidden Archive in English. */
export function hasDeuterocanon(locale: Locale): boolean {
  return locale === "en" || locale === "es";
}

export function localizedBook(locale: Locale, bookId: string, fallback: string): string {
  return placeName(locale, "book", bookId, fallback);
}
