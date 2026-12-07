import type { Locale } from "./detect.ts";

let activeLocale: Locale = "en";

/** Read by scoring and run generation, which sit outside the React tree. */
export function getActiveLocale(): Locale {
  return activeLocale;
}

export function setActiveLocale(locale: Locale) {
  activeLocale = locale;
}
