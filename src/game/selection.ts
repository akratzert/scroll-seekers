import type { Verse } from "../scoring/types.ts";

/** Verses the traveler has turned off. Missing ids stay selected, so new pack verses start on. */
export type Selection = {
  deselected: string[];
};

export function defaultSelection(): Selection {
  return { deselected: [] };
}

export function isSelected(selection: Selection, verseId: string): boolean {
  return !selection.deselected.includes(verseId);
}

export function selectedVerses(verses: readonly Verse[], selection: Selection): Verse[] {
  const off = new Set(selection.deselected);
  return verses.filter((verse) => !off.has(verse.id));
}

export function versesInBook(verses: readonly Verse[], bookId: string): Verse[] {
  return verses.filter((verse) => verse.bookId === bookId);
}

export function versesInSection(verses: readonly Verse[], sectionId: string): Verse[] {
  return verses.filter((verse) => verse.section === sectionId);
}

export function versesInTopic(verses: readonly Verse[], topicId: string): Verse[] {
  return verses.filter((verse) => verse.topics.includes(topicId));
}

export function pathPool(selection: Selection, members: readonly Verse[]): Verse[] {
  const off = new Set(selection.deselected);
  return members.filter((verse) => !off.has(verse.id));
}

export function pathIsAvailable(pool: readonly Verse[]): boolean {
  return pool.length > 0;
}

export const UNAVAILABLE_NOTE = "No verses selected — adjust in Options";

export function setVerse(selection: Selection, verseId: string, on: boolean): Selection {
  const deselected = new Set(selection.deselected);
  if (on) deselected.delete(verseId);
  else deselected.add(verseId);
  return { deselected: [...deselected] };
}

export function setMany(selection: Selection, verseIds: readonly string[], on: boolean): Selection {
  const deselected = new Set(selection.deselected);
  for (const id of verseIds) {
    if (on) deselected.delete(id);
    else deselected.add(id);
  }
  return { deselected: [...deselected] };
}

export function selectionState(selection: Selection, verseIds: readonly string[]): "all" | "some" | "none" {
  if (verseIds.length === 0) return "none";
  const off = new Set(selection.deselected);
  const selected = verseIds.filter((id) => !off.has(id)).length;
  if (selected === 0) return "none";
  if (selected === verseIds.length) return "all";
  return "some";
}
