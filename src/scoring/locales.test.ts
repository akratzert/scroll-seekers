import { describe, expect, it } from "vitest";
import { scoreVerse } from "./score.ts";
import type { Verse } from "./types.ts";
import de from "../data/texts/de.json";
import fa from "../data/texts/fa.json";
import fr from "../data/texts/fr.json";
import he from "../data/texts/he.json";
import ja from "../data/texts/ja.json";
import ko from "../data/texts/ko.json";
import pt from "../data/texts/pt.json";
import ru from "../data/texts/ru.json";
import tl from "../data/texts/tl.json";
import zhHans from "../data/texts/zh-Hans.json";
import zh from "../data/texts/zh.json";
function verse(id: string, text: string): Verse {
  return {
    id,
    reference: id,
    text,
    clues: [],
    ideas: [],
    bookId: "john",
    book: "John",
    section: "gospels",
    topics: [],
  };
}

function line(file: { verses: Record<string, { text: string }> }, id = "john-3-16") {
  return file.verses[id]!.text;
}

describe("meaning judge per locale", () => {
  it("treats Portuguese and French accents as the same line", () => {
    const portuguese = line(pt);
    expect(portuguese.startsWith("Porque Deus amou o mundo de tal maneira")).toBe(true);
    expect(portuguese).toContain("unigenito");
    expect(portuguese).toContain("aquelle");
    const bare = portuguese.normalize("NFD").replace(/\p{M}/gu, "");
    expect(scoreVerse(verse("john-3-16", portuguese), bare, { language: "pt" }).tier).toBe("perfect");
    const french = line(fr);
    expect(french.startsWith("Car Dieu a tant aimé le monde")).toBe(true);
    const plain = french.normalize("NFD").replace(/\p{M}/gu, "");
    expect(scoreVerse(verse("john-3-16", french), plain, { language: "fr" }).tier).toBe("perfect");
  });

  it("folds German umlauts and Russian yo", () => {
    const german = line(de);
    expect(german.startsWith("Also hat Gott die Welt geliebt")).toBe(true);
    expect(scoreVerse(verse("john-3-16", german), german.replaceAll("ß", "ss"), { language: "de" }).tier).toBe("perfect");
    const russian = line(ru);
    expect(russian.startsWith("Ибо так возлюбил Бог мир")).toBe(true);
    const withYo = russian.replaceAll("е", "ё");
    expect(scoreVerse(verse("john-3-16", russian), withYo, { language: "ru" }).tier).toBe("perfect");
  });

  it("matches Traditional and Simplified Chinese by character", () => {
    const traditional = line(zh);
    const simplified = line(zhHans);
    expect(traditional.replaceAll(" ", "")).toContain("神愛世人");
    expect(simplified.replaceAll(" ", "")).toContain("神爱世人");
    const result = scoreVerse(verse("john-3-16", traditional), simplified, { language: "zh" });
    expect(result.tier).toBe("perfect");
    expect(result.judgeId).toBe("rule-zh-v1");
  });

  it("ignores Hebrew pointing and Persian letter variants", () => {
    const hebrew = line(he);
    expect(hebrew).toContain("אָהַב");
    const consonants = hebrew.replace(/[\u0591-\u05C7]/g, "");
    expect(scoreVerse(verse("john-3-16", hebrew), consonants, { language: "he" }).tier).toBe("perfect");
    const persian = line(fa);
    expect(persian.startsWith("زیرا خدا")).toBe(true);
    const arabicLetters = persian.replaceAll("ی", "ي").replaceAll("ک", "ك");
    expect(scoreVerse(verse("john-3-16", persian), arabicLetters, { language: "fa" }).tier).toBe("perfect");
  });

  it("keeps Korean and Japanese samples, and folds a Japanese reading", () => {
    const korean = line(ko);
    expect(korean.startsWith("하나님이 세상을 이처럼 사랑하사")).toBe(true);
    expect(scoreVerse(verse("john-3-16", korean), korean, { language: "ko" }).tier).toBe("perfect");
    const japanese = line(ja);
    expect(japanese.startsWith("神はそのひとり子を賜わったほどに")).toBe(true);
    expect((ja as { samples?: { "john-9-25"?: string } }).samples?.["john-9-25"]).toContain("盲");
    expect((ja as { samples?: { "john-9-25"?: string } }).samples?.["john-9-25"]).not.toContain("盲人");
    expect(scoreVerse(verse("john-3-16", japanese), japanese.replace("世", "よ"), { language: "ja" }).tier).toBe("perfect");
    const tagalog = line(tl);
    expect(tagalog.startsWith("Sapagka't gayon na lamang")).toBe(true);
    expect(scoreVerse(verse("john-3-16", tagalog), tagalog, { language: "tl" }).tier).toBe("perfect");
  });

  it("does not change the English judge when no language is passed", () => {
    const result = scoreVerse(
      verse(
        "john-3-16",
        "For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.",
      ),
      "For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.",
    );
    expect(result.judgeId).toBe("rule-v1");
  });
});
