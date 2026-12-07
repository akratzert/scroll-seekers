import { charterItems, deuterocanonVerses, builtinVerses } from "../data/packs.ts";
import rvFile from "../data/es/rv1909.json";
import torresFile from "../data/es/torres-amat.json";
import type { Verse } from "../scoring/types.ts";
import type { Locale } from "./detect.ts";
import { placeName } from "./names.ts";

const englishVerse = new Map<string, Verse>(
  [...builtinVerses, ...charterItems, ...deuterocanonVerses].map((verse) => [verse.id, verse]),
);

type Row = { reference: string; text: string; book: string };
const rv = (rvFile as { verses: Record<string, Row> }).verses;
const torres = (torresFile as { verses: Record<string, Row> }).verses;

export function spanishVerse(id: string): Row | null {
  return rv[id] ?? torres[id] ?? null;
}

/** English stays the stored verse. Spanish uses RV1909 or Torres Amat when we have that line. */
export function localizeVerse(verse: Verse, locale: Locale): Verse {
  const base = englishVerse.get(verse.id) ?? verse;
  if (locale !== "es") return base;
  const row = spanishVerse(verse.id);
  if (!row) return base;
  return { ...base, text: row.text, reference: row.reference, book: row.book };
}

export function verseInEnglish(verse: Verse, locale: Locale): boolean {
  return locale === "es" && !spanishVerse(verse.id);
}

export function localizedBook(locale: Locale, bookId: string, fallback: string): string {
  return placeName(locale, "book", bookId, fallback);
}
