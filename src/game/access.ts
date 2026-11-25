import type { Verse } from "../scoring/types.ts";
import { pathIsAvailable, pathPool, type Selection } from "./selection.ts";

export type PathGate = "open" | "unavailable" | "locked";

export type GateResult = {
  gate: PathGate;
  pool: Verse[];
};

export const LOCKED_NOTE = "Unlock the full expedition";

export function isEntitled(verse: Verse, fullVersion: boolean): boolean {
  if (fullVersion) return true;
  return (verse.collection ?? "bible") === "bible" && verse.bookId === "john";
}

function selectionGate(members: Verse[], selection: Selection): GateResult {
  const pool = pathPool(selection, members);
  if (!pathIsAvailable(pool)) return { gate: "unavailable", pool: [] };
  return { gate: "open", pool };
}

/** A Bible book or region. John is free. Everything else needs the full expedition. */
export function bibleGate(members: Verse[], selection: Selection, fullVersion: boolean): GateResult {
  const entitled = members.filter((verse) => isEntitled(verse, fullVersion));
  if (entitled.length === 0) return { gate: "locked", pool: [] };
  return selectionGate(entitled, selection);
}

/** Every shrine is part of the full expedition, even when it contains a John verse. */
export function shrineGate(members: Verse[], selection: Selection, fullVersion: boolean): GateResult {
  if (!fullVersion) return { gate: "locked", pool: [] };
  return selectionGate(members, selection);
}

export function charterGate(members: Verse[], selection: Selection, fullVersion: boolean): GateResult {
  if (!fullVersion) return { gate: "locked", pool: [] };
  return selectionGate(members, selection);
}
