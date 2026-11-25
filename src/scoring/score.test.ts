import { describe, expect, it } from "vitest";
import verseRaw from "../data/verses.json";
import { parseVersePack } from "../data/validate.ts";
import { normalize } from "./normalize.ts";
import { scoreVerse } from "./score.ts";
import type { Verse } from "./types.ts";

const parsed = parseVersePack(verseRaw);
if (!parsed.ok) throw new Error(parsed.error);
const pack = parsed.value;

function verse(id: string): Verse {
  const found = pack.verses.find((item) => item.id === id);
  if (!found) throw new Error(`Missing ${id}`);
  return found;
}

function detail(result: ReturnType<typeof scoreVerse>): string {
  const ideas = result.ideas.map((idea) => `${idea.id}:${idea.status}`).join(", ");
  return `tier=${result.tier} sim=${result.similarity.toFixed(3)} ideas=${ideas}\nverse=${result.normalizedVerse}\nattempt=${result.normalizedAttempt}`;
}

describe("normalize", () => {
  it("treats Thou art and You are as the same words", () => {
    expect(normalize("Thou art")).toBe(normalize("You are"));
    expect(normalize("Thou art")).toBe("you are");
  });

  it("expands contractions", () => {
    expect(normalize("don't")).toBe("do not");
    expect(normalize("Don't")).toBe(normalize("do not"));
    expect(normalize("can't")).toBe("cannot");
    expect(normalize("cannot")).toBe("cannot");
    expect(normalize("won't")).toBe("will not");
    expect(normalize("it's")).toBe("it is");
  });

  it("maps archaic KJV forms and verb endings", () => {
    expect(normalize("thy word")).toBe("your word");
    expect(normalize("thine heart")).toBe("your heart");
    expect(normalize("thee")).toBe("you");
    expect(normalize("ye")).toBe("you");
    expect(normalize("unto")).toBe("to");
    expect(normalize("hath")).toBe("has");
    expect(normalize("hast")).toBe("have");
    expect(normalize("shalt")).toBe("shall");
    expect(normalize("saith")).toBe("says");
    expect(normalize("loveth")).toBe("loves");
    expect(normalize("believeth")).toBe("believes");
    expect(normalize("strengtheneth")).toBe("strengthens");
    expect(normalize("whosoever")).toBe("whoever");
  });

  it("ignores case and punctuation", () => {
    expect(normalize("  LORD,  ")).toBe("lord");
    expect(normalize("Life!")).toBe("life");
  });
});

describe("meaning tiers", () => {
  const john = verse("john-3-16");

  it("scores the exact King James line as perfect", () => {
    const result = scoreVerse(john, john.text);
    expect(result.tier, detail(result)).toBe("perfect");
    expect(result.opensDoor).toBe(true);
  });

  it("opens the door for a faithful paraphrase without calling it perfect", () => {
    const result = scoreVerse(
      john,
      "God loved the world so much that he gave his only son, so that whoever believes in him will not perish but have eternal life.",
    );
    expect(result.opensDoor, detail(result)).toBe(true);
    expect(result.tier).toBe("meaning");
    expect(result.ideas.every((idea) => idea.status === "captured")).toBe(true);
  });

  it("does not pass when a key idea is missing", () => {
    const result = scoreVerse(
      john,
      "God loved the world and gave his only son so that whoever believes in him will have eternal life.",
    );
    expect(result.tier, detail(result)).toBe("almost");
    expect(result.opensDoor).toBe(false);
    expect(result.ideas.find((idea) => idea.id === "not-perish")?.status).toBe("missed");
  });

  it("fails a negation flip", () => {
    const perish = scoreVerse(
      john,
      "God loved the world and gave his only son so that whoever believes in him shall perish and shall not have everlasting life.",
    );
    expect(perish.tier, detail(perish)).toBe("miss");
    expect(perish.opensDoor).toBe(false);
    expect(perish.ideas.some((idea) => idea.status === "contradicted")).toBe(true);

    const hated = scoreVerse(
      john,
      "God hated the world but gave his only son so that whoever believes in him should not perish but have everlasting life.",
    );
    expect(hated.tier, detail(hated)).toBe("miss");
    expect(hated.ideas.find((idea) => idea.id === "loved-world")?.status).toBe("contradicted");
  });

  it("tolerates typos inside an otherwise faithful answer", () => {
    const result = scoreVerse(
      john,
      "For God so loved the world, that he gave his only begoten Son, that whoever believes in him should not perish, but have everlsting life.",
    );
    expect(result.opensDoor, detail(result)).toBe(true);
    expect(result.tier === "perfect" || result.tier === "meaning").toBe(true);
  });

  it("rejects a clearly wrong answer", () => {
    const result = scoreVerse(john, "The cat sat on the mat and ate a fish.");
    expect(result.tier).toBe("miss");
    expect(result.opensDoor).toBe(false);
  });

  it("accepts You are for Thou art on the real verse", () => {
    const hiding = verse("psalm-32-7");
    const result = scoreVerse(
      hiding,
      "You are my hiding place; you shall preserve me from trouble; you shall compass me about with songs of deliverance. Selah.",
    );
    expect(result.tier, detail(result)).toBe("perfect");
    expect(result.opensDoor).toBe(true);
  });

  it("accepts a contraction where the verse says do not", () => {
    const fixture: Verse = {
      id: "fixture-afraid",
      reference: "Fixture 1:1",
      text: "Do not be afraid.",
      clues: [],
      ideas: [
        {
          id: "not-afraid",
          label: "Do not be afraid",
          weight: 1,
          required: true,
          phrases: [["not", "afraid"]],
          unnegatedStems: ["afraid"],
        },
      ],
    };
    const passed = scoreVerse(fixture, "Don't be afraid.");
    expect(passed.opensDoor, detail(passed)).toBe(true);
    const flipped = scoreVerse(fixture, "Be afraid.");
    expect(flipped.tier, detail(flipped)).toBe("miss");
    expect(flipped.ideas[0]?.status).toBe("contradicted");
  });

  it("accepts a modern rendering of Jeremiah 29:11 and Matthew 28:19", () => {
    const jeremiah = scoreVerse(
      verse("jeremiah-29-11"),
      "I know the plans I have for you, says the Lord, plans for peace and not for harm, to give you hope and a future.",
    );
    expect(jeremiah.opensDoor, detail(jeremiah)).toBe(true);

    const commission = scoreVerse(
      verse("matthew-28-19"),
      "Go therefore and make disciples of all nations, baptizing them in the name of the Father and of the Son and of the Holy Spirit.",
    );
    expect(commission.opensDoor, detail(commission)).toBe(true);
  });
});

describe("the starter pack", () => {
  it("has a full set of verified verses with clues and ideas", () => {
    expect(pack.verses.length).toBeGreaterThanOrEqual(30);
    for (const item of pack.verses) {
      expect(item.text.length).toBeGreaterThan(10);
      expect(item.clues.length).toBeGreaterThanOrEqual(2);
      expect(item.ideas.length).toBeGreaterThanOrEqual(2);
    }
  });

  it("scores every stored King James line as perfect", () => {
    const failures = pack.verses
      .map((item) => ({ item, result: scoreVerse(item, item.text) }))
      .filter(({ result }) => result.tier !== "perfect")
      .map(({ item, result }) => `${item.reference}\n${detail(result)}`);
    expect(failures, failures.join("\n\n")).toEqual([]);
  });

  it("does not open a door for nonsense on any verse", () => {
    for (const item of pack.verses) {
      const result = scoreVerse(item, "The cat sat on the mat while birds sang about pizza.");
      expect(result.opensDoor, item.reference).toBe(false);
    }
  });
});
