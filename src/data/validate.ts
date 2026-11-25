import type { ContentPack } from "./contentTypes.ts";
import type { KeyIdea, Phrase, PhraseInput, Verse, VersePack } from "../scoring/types.ts";

export type ParseOk<T> = { ok: true; value: T };
export type ParseFail = { ok: false; error: string };
export type ParseResult<T> = ParseOk<T> | ParseFail;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function stringList(value: unknown, label: string): string[] | string {
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string" || item.trim() === "")) {
    return `${label} must be a list of strings`;
  }
  return value;
}

function phrase(value: unknown, label: string): PhraseInput | string {
  if (Array.isArray(value)) {
    if (value.length === 0 || value.some((item) => typeof item !== "string" || item.trim() === "")) {
      return `${label} phrase needs words`;
    }
    return value;
  }
  if (!isRecord(value)) return `${label} phrase is not a phrase`;
  const phraseValue: Phrase = {};
  if (value.all !== undefined) {
    const all = stringList(value.all, `${label} all`);
    if (typeof all === "string") return all;
    phraseValue.all = all;
  }
  if (value.sequence !== undefined) {
    const sequence = stringList(value.sequence, `${label} sequence`);
    if (typeof sequence === "string") return sequence;
    phraseValue.sequence = sequence;
  }
  if (value.notBetween !== undefined) {
    if (typeof value.notBetween === "string") phraseValue.notBetween = value.notBetween;
    else if (Array.isArray(value.notBetween)) {
      const bars = stringList(value.notBetween, `${label} notBetween`);
      if (typeof bars === "string") return bars;
      phraseValue.notBetween = bars;
    } else return `${label} notBetween must be a word or a list`;
  }
  if ((phraseValue.all?.length ?? 0) === 0 && (phraseValue.sequence?.length ?? 0) === 0) {
    return `${label} phrase is empty`;
  }
  return phraseValue;
}

function idea(value: unknown, label: string): KeyIdea | string {
  if (!isRecord(value)) return `${label} is not an idea`;
  if (typeof value.id !== "string" || typeof value.label !== "string") return `${label} needs an id and a label`;
  if (typeof value.weight !== "number" || value.weight <= 0) return `${label} weight must be above zero`;
  if (typeof value.required !== "boolean") return `${label} required must be true or false`;
  if (!Array.isArray(value.phrases) || value.phrases.length === 0) return `${label} needs phrases`;
  const phrases: PhraseInput[] = [];
  for (let index = 0; index < value.phrases.length; index++) {
    const parsed = phrase(value.phrases[index], `${label} phrase ${index + 1}`);
    if (typeof parsed === "string") return parsed;
    phrases.push(parsed);
  }
  const parsed: KeyIdea = {
    id: value.id,
    label: value.label,
    weight: value.weight,
    required: value.required,
    phrases,
  };
  if (value.contradictPhrases !== undefined) {
    if (!Array.isArray(value.contradictPhrases)) return `${label} contradictPhrases must be a list`;
    const contradict: PhraseInput[] = [];
    for (let index = 0; index < value.contradictPhrases.length; index++) {
      const item = phrase(value.contradictPhrases[index], `${label} contradiction ${index + 1}`);
      if (typeof item === "string") return item;
      contradict.push(item);
    }
    parsed.contradictPhrases = contradict;
  }
  for (const key of ["unnegatedStems", "negatedStems"] as const) {
    if (value[key] === undefined) continue;
    const stems = stringList(value[key], `${label} ${key}`);
    if (typeof stems === "string") return stems;
    parsed[key] = stems;
  }
  if (value.window !== undefined) {
    if (typeof value.window !== "number") return `${label} window must be a number`;
    parsed.window = value.window;
  }
  if (value.lookahead !== undefined) {
    if (typeof value.lookahead !== "number") return `${label} lookahead must be a number`;
    parsed.lookahead = value.lookahead;
  }
  return parsed;
}

export function parseVersePack(value: unknown): ParseResult<VersePack> {
  if (!isRecord(value)) return { ok: false, error: "A verse pack must be an object." };
  if (typeof value.id !== "string" || typeof value.name !== "string") {
    return { ok: false, error: "A verse pack needs an id and a name." };
  }
  if (typeof value.translation !== "string" || typeof value.source !== "string") {
    return { ok: false, error: "A verse pack needs a translation and a source note." };
  }
  if (!Array.isArray(value.verses) || value.verses.length === 0) {
    return { ok: false, error: "A verse pack needs at least one verse." };
  }
  const verses: Verse[] = [];
  const seen = new Set<string>();
  for (let index = 0; index < value.verses.length; index++) {
    const entry = value.verses[index];
    if (!isRecord(entry)) return { ok: false, error: `Verse ${index + 1} is not an object.` };
    if (typeof entry.id !== "string" || typeof entry.reference !== "string" || typeof entry.text !== "string") {
      return { ok: false, error: `Verse ${index + 1} needs an id, reference, and text.` };
    }
    if (seen.has(entry.id)) return { ok: false, error: `Duplicate verse id ${entry.id}.` };
    seen.add(entry.id);
    if (typeof entry.bookId !== "string" || typeof entry.book !== "string" || typeof entry.section !== "string") {
      return { ok: false, error: `${entry.reference} needs a book, book id, and section.` };
    }
    const topics = stringList(entry.topics, `${entry.reference} topics`);
    if (typeof topics === "string") return { ok: false, error: topics };
    if (topics.length === 0) return { ok: false, error: `${entry.reference} needs at least one topic.` };
    if (!Array.isArray(entry.ideas) || entry.ideas.length === 0) {
      return { ok: false, error: `${entry.reference} needs key ideas.` };
    }
    const ideas: KeyIdea[] = [];
    for (let ideaIndex = 0; ideaIndex < entry.ideas.length; ideaIndex++) {
      const parsed = idea(entry.ideas[ideaIndex], `${entry.reference} idea ${ideaIndex + 1}`);
      if (typeof parsed === "string") return { ok: false, error: parsed };
      ideas.push(parsed);
    }
    const clues = entry.clues === undefined ? [] : stringList(entry.clues, `${entry.reference} clues`);
    if (typeof clues === "string") return { ok: false, error: clues };
    const verse: Verse = {
      id: entry.id,
      reference: entry.reference,
      text: entry.text,
      clues,
      ideas,
      bookId: entry.bookId,
      book: entry.book,
      section: entry.section,
      topics,
    };
    if (typeof entry.prompt === "string" && entry.prompt.trim()) verse.prompt = entry.prompt.trim();
    if (entry.portion === true) verse.portion = true;
    if (entry.collection === "bible" || entry.collection === "charter" || entry.collection === "deuterocanon") {
      verse.collection = entry.collection;
    }
    verses.push(verse);
  }
  return {
    ok: true,
    value: {
      id: value.id,
      name: value.name,
      translation: value.translation,
      source: value.source,
      verses,
    },
  };
}

function takeList(source: Record<string, unknown>, key: string): string[] | string {
  return stringList(source[key], key);
}

export function parseContentPack(value: unknown): ParseResult<ContentPack> {
  if (!isRecord(value)) return { ok: false, error: "A content pack must be an object." };
  if (typeof value.id !== "string" || typeof value.name !== "string") {
    return { ok: false, error: "A content pack needs an id and a name." };
  }
  const keys = [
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
  const lists: Record<string, string[]> = {};
  for (const key of keys) {
    const parsed = takeList(value, key);
    if (typeof parsed === "string") return { ok: false, error: parsed };
    if (parsed.length === 0) return { ok: false, error: `${key} needs at least one line.` };
    lists[key] = parsed;
  }
  return { ok: true, value: { id: value.id, name: value.name, ...lists } as ContentPack };
}
