import { describe, expect, it } from "vitest";
import { presentVerse } from "../i18n/present.ts";
import { isEntitled } from "./access.ts";
import { emptyAwards, recordRecall, relicName } from "./awards.ts";
import original from "../data/texts/original.json";
import vulgate from "../data/texts/vulgate.json";
import { foldGreek, foldHebrew, foldLatin } from "../scoring/scripts.ts";
import { scoreVerse } from "../scoring/score.ts";
import type { Verse } from "../scoring/types.ts";

const originalVerses = (original as { verses: Record<string, { text: string; reference: string; script: string }> }).verses;
const latinVerses = (vulgate as { verses: Record<string, { text: string; reference: string }> }).verses;

function line(id: string, text: string, script?: Verse["script"]): Verse {
  return {
    id,
    reference: "John 1:1",
    text,
    clues: [],
    ideas: [{ id: "idea", label: "The Word", weight: 1, required: true, phrases: [["word"]] }],
    bookId: id.startsWith("genesis") ? "genesis" : "john",
    book: "John",
    section: "gospels",
    topics: [],
    script,
  };
}

describe("Hard Mode texts", () => {
  it("stores Scrivener John 1:1, Leningrad Genesis 1:1, and the Clementine John 1:1", () => {
    const greek = originalVerses["john-1-1"]!;
    expect(greek.script).toBe("greek");
    expect(foldGreek(greek.text)).toBe(foldGreek("Ἐν ἀρχῇ ἦν ὁ λόγος, καὶ ὁ λόγος ἦν πρὸς τὸν Θεόν, καὶ Θεὸς ἦν ὁ λόγος."));
    expect(foldGreek(greek.text).startsWith(foldGreek("Ἐν ἀρχῇ ἦν ὁ λόγος"))).toBe(true);
    const hebrew = originalVerses["genesis-1-1"]!;
    expect(hebrew.script).toBe("hebrew");
    expect(hebrew.text.startsWith("בְּרֵאשִׁית")).toBe(true);
    expect(foldHebrew("בראשית")).toBe(foldHebrew(hebrew.text).split(" ")[0]);
    const latin = latinVerses["john-1-1"]!;
    expect(latin.text).toBe("In principio erat Verbum, et Verbum erat apud Deum, et Deus erat Verbum.");
    expect(latinVerses["psalm-23-1"]!.reference).toBe("Psalmus 22:1");
    expect(latinVerses["deut-tobit-4-15"]!.reference).toBe("Tobias 4:16");
    expect(latinVerses["deut-song-of-the-three-1-35"]!.reference).toBe("Daniel 3:57");
  });

  it("folds Greek marks and final sigma, Hebrew finals, and Latin j, v, and ligatures", () => {
    const greek = line("john-1-1", originalVerses["john-1-1"]!.text, "greek");
    expect(scoreVerse(greek, "εν αρχη ην ο λογος και ο λογος ην προς τον θεον και θεος ην ο λογος").tier).toBe("perfect");
    expect(scoreVerse(greek, "Ἐν ἀρχῇ ἦν ὁ λόγος καὶ ὁ λόγος ἦν πρὸς τὸν Θεόν καὶ Θεὸς ἦν ὁ λόγος.").judgeId).toBe("rule-hard-greek");
    const swapped = scoreVerse(greek, "αρχη εν ην ο λογος και ο λογος ην προς τον θεον και θεος ην ο λογος");
    expect(swapped.tier).toBe("meaning");
    expect(swapped.opensDoor).toBe(true);
    const hebrew = line("genesis-1-1", originalVerses["genesis-1-1"]!.text, "hebrew");
    const consonants = hebrew.text.replace(/[\u0591-\u05C7]/g, "").replaceAll("ך", "כ");
    expect(scoreVerse(hebrew, consonants).tier).toBe("perfect");
    const latin = line("john-1-1", latinVerses["john-1-1"]!.text, "latin");
    expect(scoreVerse(latin, "In principio erat Uerbum, et Verbum erat apud Deum, et Deus erat Verbum.").tier).toBe("perfect");
    expect(foldLatin("cælum")).toBe("caelum");
  });

  it("keeps John free and gives Hard Mode its own relic", () => {
    const base = line("john-1-1", originalVerses["john-1-1"]!.text);
    const shown = presentVerse(base, "en", "original");
    expect(shown.bookId).toBe("john");
    expect(isEntitled(shown, false)).toBe(true);
    expect(isEntitled(presentVerse(line("genesis-1-1", "In the beginning"), "en", "latin"), false)).toBe(false);
    expect(shown.script).toBe("greek");
    expect(shown.hintText).toContain("Word");
    expect(shown.awardId).toBe("john-1-1#original");
    const latin = presentVerse(base, "es", "latin");
    expect(latin.script).toBe("latin");
    expect(latin.hintText?.toLowerCase()).toContain("verbo");
    const earned = recordRecall({
      awards: emptyAwards(),
      itemId: shown.awardId!,
      reference: shown.reference,
      tier: "perfect",
      peeked: false,
      kind: "answer",
      cracked: false,
      day: "2026-08-01",
      seed: "lamp",
      mastery: 0.9,
      groups: [],
    });
    expect(earned.awards.relics["john-1-1#original"]?.earned).toBe(true);
    expect(earned.awards.badges).toContain("hard-original");
    expect(relicName("John 1:1", "bible", "latin")).toBe("Latin lamp of John 1:1");
    expect(relicName("Psalm 119:105", "bible")).toBe("Lamp of Psalm 119:105");
  });
});
