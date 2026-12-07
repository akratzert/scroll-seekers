import type { Locale } from "../i18n/detect.ts";
import { normalize } from "./normalize.ts";
import { normalizeSpanish } from "./spanish.ts";
import zhFold from "./zh-fold.json";

const MARKS = /[\u0300-\u036f]/g;
const PUNCT = /[.,;:!?¡¿"'“”«»„“()[\]{}…—–\-·・、。，「」『』：；！？]/g;
const FOLD = zhFold as Record<string, string>;

/**
 * Locale-specific folding for the meaning judge.
 * English still goes through `normalize()` and nowhere else.
 */
export function foldLocale(locale: Locale, text: string): string {
  if (locale === "en") return normalize(text);
  if (locale === "es") return normalizeSpanish(text);
  let value = text.normalize("NFC");
  if (locale === "he") value = value.replace(/[\u0591-\u05C7]/g, "");
  if (locale === "fa") {
    value = value.replace(/[\u064B-\u0652\u0670\u0640]/g, "").replace(/\u200c/g, "");
    value = value.replace(/ي/g, "ی").replace(/ك/g, "ک");
  }
  if (locale === "de") {
    value = value
      .replace(/Ä/g, "Ae")
      .replace(/Ö/g, "Oe")
      .replace(/Ü/g, "Ue")
      .replace(/ä/g, "ae")
      .replace(/ö/g, "oe")
      .replace(/ü/g, "ue")
      .replace(/ß/g, "ss");
    value = value.replace(/\bSie\b/g, "du").replace(/\bIhnen\b/g, "dir").replace(/\bIhr\b/g, "dein");
  }
  if (locale === "pt" || locale === "fr") value = value.normalize("NFD").replace(MARKS, "");
  if (locale === "fr") {
    value = value.replace(/\b[Vv]ous\b/g, "tu").replace(/\b[Vv]otre\b/g, "ton").replace(/\b[Vv]os\b/g, "tes");
  }
  if (locale === "pt") value = value.replace(/\bvoce\b/gi, "tu").replace(/\bvoces\b/gi, "tu");
  if (locale === "ru") value = value.replace(/ё/g, "е").replace(/Ё/g, "Е");
  if (locale === "zh" || locale === "zh-Hans") {
    value = [...value].map((ch) => FOLD[ch] ?? ch).join("");
  }
  if (locale === "ja") {
    value = value
      .replace(/永遠/g, "えいえん")
      .replace(/神/g, "かみ")
      .replace(/愛/g, "あい")
      .replace(/世/g, "よ")
      .replace(/命/g, "いのち")
      .replace(/子/g, "こ");
  }
  value = value.replace(PUNCT, " ");
  if (locale === "zh" || locale === "zh-Hans" || locale === "ja") value = value.replace(/\s+/g, "");
  return value.toLowerCase().replace(/\s+/g, " ").trim();
}

/** Chinese and Japanese are scored by character, because the line has no word spaces. */
export function tokensForLocale(locale: Locale, normalized: string, words: string[]): string[] {
  if (locale === "zh" || locale === "zh-Hans" || locale === "ja") {
    return [...normalized].filter((ch) => ch.trim() !== "");
  }
  return words;
}
