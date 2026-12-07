export const LOCALES = ["en", "es"] as const;
export type Locale = (typeof LOCALES)[number];

export const LOCALE_KEY = "scrollseekers.locale.v1";

/**
 * What a platform knows about the device language.
 * The web build fills this from `navigator.languages` and `navigator.language`.
 * A native wrapper (Capacitor `Device.getLanguageCode()`) can pass `{ language: code }`
 * and use the same `detectLocale` function.
 */
export type LanguageSource = {
  languages?: readonly string[] | null;
  language?: string | null;
};

export function isLocale(value: string | null | undefined): value is Locale {
  return value === "en" || value === "es";
}

/** Match a BCP 47 tag by its base language. `es-MX` is `es`. Anything else is not a locale yet. */
export function localeFromTag(tag: string): Locale | null {
  const base = tag.trim().toLowerCase().split("-")[0];
  if (base === "es") return "es";
  if (base === "en") return "en";
  return null;
}

/**
 * First supported language in the list wins. `navigator.languages` should come
 * before `navigator.language`. An empty or unsupported list is English.
 */
export function detectLocale(source?: LanguageSource | null): Locale {
  const tags = [...(source?.languages ?? []), source?.language ?? ""].filter((tag) => tag.trim() !== "");
  for (const tag of tags) {
    const match = localeFromTag(tag);
    if (match) return match;
  }
  return "en";
}

export function readWebLanguage(): LanguageSource {
  if (typeof navigator === "undefined") return {};
  return {
    languages: navigator.languages ? [...navigator.languages] : [],
    language: navigator.language ?? "",
  };
}

type Store = {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
};

/** A saved Options choice wins. Otherwise detect, then fall back to English. */
export function resolveLocale(source?: LanguageSource | null, store?: Store | null): Locale {
  try {
    const saved = store?.getItem(LOCALE_KEY);
    if (isLocale(saved)) return saved;
  } catch {
    // Private mode should not block the English fallback.
  }
  return detectLocale(source);
}

export function saveLocale(locale: Locale, store?: Store | null) {
  store?.setItem(LOCALE_KEY, locale);
}
