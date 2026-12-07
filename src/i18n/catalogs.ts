import type { Locale } from "./detect.ts";
import type { MessageKey } from "./messages.ts";
import de from "./catalogs/de.json";
import fa from "./catalogs/fa.json";
import fr from "./catalogs/fr.json";
import he from "./catalogs/he.json";
import ja from "./catalogs/ja.json";
import ko from "./catalogs/ko.json";
import pt from "./catalogs/pt.json";
import ru from "./catalogs/ru.json";
import tl from "./catalogs/tl.json";
import zhHans from "./catalogs/zh-Hans.json";
import zh from "./catalogs/zh.json";

function catalog(file: { default?: unknown } | Record<string, string>): Record<MessageKey, string> {
  return file as Record<MessageKey, string>;
}

export const extraCatalogs: Record<Exclude<Locale, "en" | "es">, Record<MessageKey, string>> = {
  pt: catalog(pt),
  tl: catalog(tl),
  zh: catalog(zh),
  "zh-Hans": catalog(zhHans),
  de: catalog(de),
  ru: catalog(ru),
  fr: catalog(fr),
  he: catalog(he),
  fa: catalog(fa),
  ko: catalog(ko),
  ja: catalog(ja),
};
