import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { setActiveLocale } from "./active.ts";
import { isRtl, readWebLanguage, resolveLocale, saveLocale, type LanguageSource, type Locale } from "./detect.ts";
import { translate, type MessageKey } from "./messages.ts";

type Value = {
  locale: Locale;
  t: (key: MessageKey) => string;
  setLocale: (locale: Locale) => void;
};

const LocaleContext = createContext<Value | null>(null);

function browserStore() {
  if (typeof localStorage === "undefined") return null;
  return localStorage;
}

export function LocaleProvider({ children, source }: { children: ReactNode; source?: LanguageSource }) {
  const [locale, setLocaleState] = useState<Locale>(() => resolveLocale(source ?? readWebLanguage(), browserStore()));
  setActiveLocale(locale);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = isRtl(locale) ? "rtl" : "ltr";
    const description = document.querySelector('meta[name="description"]');
    if (description) description.setAttribute("content", translate(locale, "meta.description"));
    document.title = translate(locale, "meta.title");
  }, [locale]);

  const value = useMemo<Value>(() => {
    return {
      locale,
      t: (key) => translate(locale, key),
      setLocale: (next) => {
        saveLocale(next, browserStore());
        setActiveLocale(next);
        setLocaleState(next);
      },
    };
  }, [locale]);

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useI18n(): Value {
  const value = useContext(LocaleContext);
  if (value) return value;
  return {
    locale: "en",
    t: (key) => translate("en", key),
    setLocale: () => undefined,
  };
}

export { LOCALE_KEY } from "./detect.ts";
