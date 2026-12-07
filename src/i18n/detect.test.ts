import { describe, expect, it } from "vitest";
import { detectLocale, resolveLocale, type LanguageSource } from "./detect.ts";

function memory(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return {
    getItem: (key: string) => data[key] ?? null,
    setItem: (key: string, value: string) => {
      data[key] = value;
    },
  };
}

describe("detectLocale", () => {
  it("maps a regional Spanish tag to Spanish", () => {
    const source: LanguageSource = { languages: ["es-MX", "es", "en"], language: "es-MX" };
    expect(detectLocale(source)).toBe("es");
  });

  it("uses navigator.language when the languages list is empty", () => {
    expect(detectLocale({ languages: [], language: "es-ES" })).toBe("es");
  });

  it("maps French, Portuguese, and both Chinese scripts", () => {
    expect(detectLocale({ languages: ["fr-FR", "en"], language: "fr-FR" })).toBe("fr");
    expect(detectLocale({ languages: ["pt-BR"], language: "pt-BR" })).toBe("pt");
    expect(detectLocale({ languages: ["zh-TW"], language: "zh-TW" })).toBe("zh");
    expect(detectLocale({ languages: ["zh-HK"], language: "zh-HK" })).toBe("zh");
    expect(detectLocale({ languages: ["zh-CN"], language: "zh-CN" })).toBe("zh-Hans");
    expect(detectLocale({ languages: ["zh-Hans"], language: "zh-Hans" })).toBe("zh-Hans");
    expect(detectLocale({ languages: ["zh"], language: "zh" })).toBe("zh");
  });

  it("falls back to English for an unsupported language", () => {
    expect(detectLocale({ languages: ["it-IT", "it"], language: "it-IT" })).toBe("en");
  });

  it("falls back to English when nothing can be detected", () => {
    expect(detectLocale({})).toBe("en");
    expect(detectLocale(null)).toBe("en");
  });
});

describe("resolveLocale", () => {
  it("lets a saved choice win over detection", () => {
    const store = memory({ "scrollseekers.locale.v1": "en" });
    expect(resolveLocale({ languages: ["es-MX"], language: "es-MX" }, store)).toBe("en");
  });

  it("detects when nothing has been saved", () => {
    expect(resolveLocale({ languages: ["es-MX"], language: "es-MX" }, memory())).toBe("es");
    expect(resolveLocale({ languages: ["fr-FR"], language: "fr-FR" }, memory())).toBe("fr");
    expect(resolveLocale({ languages: ["it-IT"], language: "it-IT" }, memory())).toBe("en");
  });
});
