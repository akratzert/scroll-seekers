import { defaultSelection, type Selection } from "./selection.ts";
import { emptyProgress, type Progress } from "./mastery.ts";
import type { Run } from "./types.ts";

const PROGRESS_KEY = "lintel.progress.v1";
const RUN_KEY = "lintel.run.v1";
const SELECTION_KEY = "lintel.selection.v1";

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Private mode and full storage should not stop a run.
  }
}

export function loadProgress(): Progress {
  const raw = read(PROGRESS_KEY);
  if (!raw) return emptyProgress();
  try {
    const parsed = JSON.parse(raw) as Progress;
    if (!parsed || typeof parsed !== "object" || !parsed.verses) return emptyProgress();
    return {
      ...emptyProgress(),
      ...parsed,
      verses: parsed.verses,
    };
  } catch {
    return emptyProgress();
  }
}

export function saveProgress(progress: Progress) {
  write(PROGRESS_KEY, JSON.stringify(progress));
}

export function loadRun(): Run | null {
  const raw = read(RUN_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Run;
    if (!parsed || !Array.isArray(parsed.rooms) || !Array.isArray(parsed.links)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveRun(run: Run | null) {
  write(RUN_KEY, run ? JSON.stringify(run) : null);
}

export function loadSelection(): Selection {
  const raw = read(SELECTION_KEY);
  if (!raw) return defaultSelection();
  try {
    const parsed = JSON.parse(raw) as Selection;
    if (!parsed || !Array.isArray(parsed.deselected)) return defaultSelection();
    return { deselected: parsed.deselected.filter((id) => typeof id === "string") };
  } catch {
    return defaultSelection();
  }
}

export function saveSelection(selection: Selection) {
  write(SELECTION_KEY, JSON.stringify(selection));
}
