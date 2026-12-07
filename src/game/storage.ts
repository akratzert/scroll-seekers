import { emptyAwards, type Awards } from "./awards.ts";
import { emptyEntitlement, type Entitlement } from "./entitlement.ts";
import { emptyProgress, type Progress } from "./mastery.ts";
import { defaultSelection, type Selection } from "./selection.ts";
import { defaultSettings, readHardMode, type Settings } from "./settings.ts";
import { emptyScrolls, type ScrollState } from "./scrolls.ts";
import { emptyTreasures, type TreasureState } from "./treasures.ts";
import type { Run } from "./types.ts";

const PROGRESS_KEY = "scrollseekers.progress.v1";
const RUN_KEY = "scrollseekers.run.v1";
const SELECTION_KEY = "scrollseekers.selection.v1";
const SETTINGS_KEY = "scrollseekers.settings.v1";
const ENTITLEMENT_KEY = "scrollseekers.entitlement.v1";
const AWARDS_KEY = "scrollseekers.awards.v1";
const TREASURES_KEY = "scrollseekers.treasures.v1";
const SCROLLS_KEY = "scrollseekers.scrolls.v1";

const LEGACY_KEYS: Record<string, string[]> = {
  [PROGRESS_KEY]: ["lintel.progress.v1"],
  [RUN_KEY]: ["lintel.run.v1"],
  [SELECTION_KEY]: ["lintel.selection.v1"],
};

type KeyValueStore = {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem?: (key: string) => void;
};

function browserStore(): KeyValueStore {
  return localStorage;
}

/**
 * Read the current key. If it is missing, copy a legacy Lintel key forward.
 * The old key is left in place so nothing already saved is deleted.
 */
export function readMigrated(store: KeyValueStore, key: string, legacy: readonly string[] = LEGACY_KEYS[key] ?? []): string | null {
  const current = store.getItem(key);
  if (current !== null) return current;
  for (const oldKey of legacy) {
    const value = store.getItem(oldKey);
    if (value !== null) {
      store.setItem(key, value);
      return value;
    }
  }
  return null;
}

function read(key: string): string | null {
  try {
    return readMigrated(browserStore(), key);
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

export function loadSettings(): Settings {
  const raw = read(SETTINGS_KEY);
  if (!raw) return defaultSettings();
  try {
    const parsed = JSON.parse(raw) as Settings;
    return { showDeuterocanon: parsed?.showDeuterocanon === true, hardMode: readHardMode(parsed?.hardMode) };
  } catch {
    return defaultSettings();
  }
}

export function saveSettings(settings: Settings) {
  write(SETTINGS_KEY, JSON.stringify(settings));
}

export function loadEntitlement(): Entitlement {
  const raw = read(ENTITLEMENT_KEY);
  if (!raw) return emptyEntitlement();
  try {
    const parsed = JSON.parse(raw) as Entitlement;
    if (parsed?.fullVersion === true) return { fullVersion: true, source: "web-preview" };
    return emptyEntitlement();
  } catch {
    return emptyEntitlement();
  }
}

export function saveEntitlement(entitlement: Entitlement) {
  write(ENTITLEMENT_KEY, JSON.stringify(entitlement));
}

export function loadAwards(): Awards {
  const raw = read(AWARDS_KEY);
  if (!raw) return emptyAwards();
  try {
    const parsed = JSON.parse(raw) as Awards;
    if (!parsed || typeof parsed !== "object" || !parsed.relics) return emptyAwards();
    return { ...emptyAwards(), ...parsed, relics: parsed.relics };
  } catch {
    return emptyAwards();
  }
}

export function saveAwards(awards: Awards) {
  write(AWARDS_KEY, JSON.stringify(awards));
}

export function loadTreasures(): TreasureState {
  const raw = read(TREASURES_KEY);
  if (!raw) return emptyTreasures();
  try {
    const parsed = JSON.parse(raw) as TreasureState;
    if (!parsed || typeof parsed.counts !== "object") return emptyTreasures();
    return { counts: parsed.counts };
  } catch {
    return emptyTreasures();
  }
}

export function saveTreasures(state: TreasureState) {
  write(TREASURES_KEY, JSON.stringify(state));
}

export function loadScrollLibrary(): ScrollState {
  const raw = read(SCROLLS_KEY);
  if (!raw) return emptyScrolls();
  try {
    const parsed = JSON.parse(raw) as ScrollState;
    if (!parsed || !Array.isArray(parsed.found)) return emptyScrolls();
    return { found: parsed.found.filter((id) => typeof id === "string") };
  } catch {
    return emptyScrolls();
  }
}

export function saveScrollLibrary(state: ScrollState) {
  write(SCROLLS_KEY, JSON.stringify(state));
}
