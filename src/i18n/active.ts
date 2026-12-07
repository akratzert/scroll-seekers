import type { Locale } from "./detect.ts";
import type { HardMode } from "../game/settings.ts";

let activeLocale: Locale = "en";
let activeHard: HardMode = "off";

/** Read by scoring and run generation, which sit outside the React tree. */
export function getActiveLocale(): Locale {
  return activeLocale;
}

export function setActiveLocale(locale: Locale) {
  activeLocale = locale;
}

export function getActiveHard(): HardMode {
  return activeHard;
}

export function setActiveHard(mode: HardMode) {
  activeHard = mode;
}
