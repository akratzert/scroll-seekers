export const LOCALES = [
  "en",
  "es",
  "pt",
  "tl",
  "zh",
  "zh-Hans",
  "de",
  "ru",
  "fr",
  "he",
  "fa",
  "ko",
  "ja",
] as const;
export type Locale = (typeof LOCALES)[number];

export const LOCALE_KEY = "scrollseekers.locale.v1";

/** Names shown in the picker, each in its own language. */
export const LOCALE_CHOICES: { id: Locale; name: string }[] = [
  { id: "en", name: "English" },
  { id: "es", name: "Español" },
  { id: "pt", name: "Português" },
  { id: "tl", name: "Tagalog" },
  { id: "zh", name: "中文（繁體）" },
  { id: "zh-Hans", name: "中文（简体）" },
  { id: "de", name: "Deutsch" },
  { id: "ru", name: "Русский" },
  { id: "fr", name: "Français" },
  { id: "he", name: "עברית" },
  { id: "fa", name: "فارسی" },
  { id: "ko", name: "한국어" },
  { id: "ja", name: "日本語" },
];

export function isRtl(locale: Locale): boolean {
  return locale === "he" || locale === "fa";
}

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
  return !!value && (LOCALES as readonly string[]).includes(value);
}

/**
 * Match a BCP 47 tag. `es-MX` is Spanish. Chinese script is chosen from the
 * region or the script subtag: `zh-CN` and `zh-Hans` are simplified, and
 * `zh`, `zh-TW`, `zh-HK`, and `zh-Hant` stay with the 1919 traditional text.
 */
export function localeFromTag(tag: string): Locale | null {
  const lower = tag.trim().toLowerCase().replace(/_/g, "-");
  if (!lower) return null;
  if (lower.startsWith("zh")) {
    if (lower.startsWith("zh-cn") || lower.startsWith("zh-sg") || lower.includes("hans")) return "zh-Hans";
    return "zh";
  }
  const base = lower.split("-")[0] ?? "";
  const aliases: Record<string, Locale> = {
    en: "en",
    es: "es",
    pt: "pt",
    tl: "tl",
    fil: "tl",
    de: "de",
    ru: "ru",
    fr: "fr",
    he: "he",
    iw: "he",
    fa: "fa",
    ko: "ko",
    ja: "ja",
  };
  return aliases[base] ?? null;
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
