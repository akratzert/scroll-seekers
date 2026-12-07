import type { ContentPack } from "../data/contentTypes.ts";
import type { Locale } from "./detect.ts";
import es from "./flavor/es.json";

const ARRAYS = [
  "roomNames",
  "descriptionTemplates",
  "materials",
  "lights",
  "details",
  "inscriptions",
  "questIntros",
  "bossIntros",
  "crackedLines",
  "sideNotes",
  "entranceLines",
  "wordLockHints",
  "fillGapHints",
  "firstLetterHints",
  "referenceHints",
  "bossHints",
] as const;

type Flavor = Partial<Record<(typeof ARRAYS)[number], string[]>>;

const FLAVOR: Partial<Record<Locale, Flavor>> = {
  es: es as Flavor,
};

/** Room copy is stored in English and replaced by index, so a seed still picks the same line. */
export function localizeContent(content: ContentPack, locale: Locale): ContentPack {
  const flavor = FLAVOR[locale];
  if (!flavor) return content;
  const next: ContentPack = { ...content };
  for (const key of ARRAYS) {
    const rows = flavor[key];
    if (!rows) continue;
    next[key] = content[key].map((line, index) => rows[index] ?? line);
  }
  return next;
}
