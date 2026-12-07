import { describe, expect, it } from "vitest";
import { normalizeSpanish, spanishTokenHit } from "./spanish.ts";
import { scoreVerse } from "./score.ts";
import type { Verse } from "./types.ts";

const john: Verse = {
  id: "john-3-16",
  reference: "Juan 3:16",
  book: "Juan",
  bookId: "john",
  section: "gospels",
  topics: [],
  clues: [],
  text: "Porque de tal manera amó Dios al mundo, que ha dado á su Hijo unigénito, para que todo aquel que en él cree, no se pierda, mas tenga vida eterna.",
  ideas: [
    {
      id: "loved-world",
      label: "God loved the world",
      weight: 1,
      required: true,
      phrases: [["god", "loved", "world"]],
      negatedStems: ["love"],
    },
    {
      id: "only-son",
      label: "He gave his only Son",
      weight: 1,
      required: true,
      phrases: [
        ["gave", "only", "son"],
        ["given", "only", "son"],
      ],
    },
    {
      id: "believes",
      label: "Whoever believes",
      weight: 1,
      required: true,
      phrases: [["whoever", "believe"]],
    },
    {
      id: "life",
      label: "Eternal life",
      weight: 1,
      required: true,
      phrases: [["eternal", "life"]],
    },
  ],
};

describe("Spanish normalize", () => {
  it("treats accents as optional and ignores inverted punctuation", () => {
    expect(normalizeSpanish("amó")).toBe(normalizeSpanish("amo"));
    expect(normalizeSpanish("¿Creéis?")).toBe("creeis");
    expect(normalizeSpanish("¡Señor!")).toBe("senor");
  });

  it("folds ñ and ü", () => {
    expect(normalizeSpanish("niño")).toBe(normalizeSpanish("nino"));
    expect(normalizeSpanish("ungüento")).toBe(normalizeSpanish("unguento"));
  });

  it("treats vosotros and ustedes, and os and les, as the same words", () => {
    expect(normalizeSpanish("vosotros os")).toBe(normalizeSpanish("ustedes les"));
    expect(normalizeSpanish("vuestro padre")).toBe(normalizeSpanish("su padre"));
  });

  it("treats amó and amaba as the same verb", () => {
    expect(spanishTokenHit("amó", "amaba")).toBe(true);
    expect(spanishTokenHit("amó", "mundo")).toBe(false);
  });
});

describe("Spanish meaning judge", () => {
  it("scores the Reina-Valera 1909 line as perfect, with or without accents", () => {
    const exact = scoreVerse(john, john.text, { language: "es" });
    expect(exact.tier).toBe("perfect");
    const plain = scoreVerse(john, john.text.normalize("NFD").replace(/\p{M}/gu, ""), { language: "es" });
    expect(plain.tier).toBe("perfect");
  });

  it("opens the door for a modern Spanish paraphrase", () => {
    const result = scoreVerse(
      john,
      "Dios amó al mundo y dio a su único hijo, para que todo aquel que cree no se pierda, sino que tenga vida eterna.",
      { language: "es" },
    );
    expect(result.opensDoor).toBe(true);
    expect(result.judgeId).toBe("rule-es-v1");
  });

  it("accepts amaba where the 1909 text says amó", () => {
    const swapped = john.text.replace("amó", "amaba");
    const result = scoreVerse(john, swapped, { language: "es" });
    expect(result.opensDoor).toBe(true);
  });
});
