import { describe, expect, it } from "vitest";
import atlasRaw from "./atlas.json";
import { builtinContentPack, builtinVerses } from "./packs.ts";
import { generateRun } from "../game/generateRun.ts";
import { emptyProgress } from "../game/mastery.ts";
import {
  defaultSelection,
  pathIsAvailable,
  pathPool,
  selectedVerses,
  setMany,
  setVerse,
  versesInBook,
  versesInSection,
  versesInTopic,
} from "../game/selection.ts";
import { scoreVerse } from "../scoring/score.ts";

type Atlas = {
  sections: { id: string; books: { id: string; name: string }[] }[];
  shrines: { id: string; name: string }[];
};

const atlas = atlasRaw as Atlas;
const SHORT = new Set(["obadiah", "philemon", "2-john", "3-john", "jude", "nahum", "haggai"]);
const MAJOR = new Set(["genesis", "psalm", "isaiah", "matthew", "john", "romans", "acts", "revelation"]);

describe("canon library", () => {
  it("covers all 66 books and gives every verse text, place, and key ideas", () => {
    const books = atlas.sections.flatMap((section) => section.books);
    expect(books).toHaveLength(66);
    expect(new Set(books.map((book) => book.id)).size).toBe(66);
    for (const verse of builtinVerses) {
      expect(verse.text.length, verse.reference).toBeGreaterThan(8);
      expect(verse.reference.length).toBeGreaterThan(3);
      expect(verse.bookId.length).toBeGreaterThan(0);
      expect(verse.section.length).toBeGreaterThan(0);
      expect(verse.ideas.length, verse.reference).toBeGreaterThan(0);
      expect(verse.topics.length, verse.reference).toBeGreaterThan(0);
    }
  });

  it("meets the minimum verses for every book and every shrine", () => {
    for (const section of atlas.sections) {
      for (const book of section.books) {
        const count = versesInBook(builtinVerses, book.id).length;
        const minimum = SHORT.has(book.id) ? 2 : MAJOR.has(book.id) ? 5 : 3;
        expect(count, book.name).toBeGreaterThanOrEqual(minimum);
        expect(versesInBook(builtinVerses, book.id).every((verse) => verse.section === section.id)).toBe(true);
      }
    }
    for (const shrine of atlas.shrines) {
      expect(versesInTopic(builtinVerses, shrine.id).length, shrine.name).toBeGreaterThanOrEqual(8);
    }
  });

  it("scores every stored King James line as perfect", () => {
    const failures = builtinVerses
      .map((verse) => ({ verse, result: scoreVerse(verse, verse.text) }))
      .filter(({ result }) => result.tier !== "perfect")
      .map(({ verse, result }) => `${verse.reference} ${result.tier} ${result.ideas.filter((idea) => idea.status !== "captured").map((idea) => idea.id).join(",")}`);
    expect(failures, failures.slice(0, 12).join("\n")).toEqual([]);
  });
});

describe("verse selection", () => {
  const sample = builtinVerses.slice(0, 6);
  const book = sample[0]!.bookId;
  const section = sample[0]!.section;
  const topic = sample[0]!.topics[0]!;

  it("keeps every verse until one is turned off", () => {
    const selection = defaultSelection();
    expect(selectedVerses(sample, selection)).toHaveLength(sample.length);
    const next = setVerse(selection, sample[0]!.id, false);
    expect(selectedVerses(sample, next).map((verse) => verse.id)).not.toContain(sample[0]!.id);
    expect(selectedVerses(sample, setVerse(next, sample[0]!.id, true))).toHaveLength(sample.length);
  });

  it("filters a path to the verses still selected", () => {
    const members = versesInBook(builtinVerses, book);
    const off = setMany(defaultSelection(), members.slice(0, 2).map((verse) => verse.id), false);
    const pool = pathPool(off, members);
    expect(pool.length).toBe(members.length - 2);
    expect(pathIsAvailable(pool)).toBe(true);
  });

  it("locks a path only when every verse in it is off", () => {
    const members = versesInSection(builtinVerses, section);
    expect(pathIsAvailable(pathPool(defaultSelection(), members))).toBe(true);
    const cleared = setMany(defaultSelection(), members.map((verse) => verse.id), false);
    expect(pathIsAvailable(pathPool(cleared, members))).toBe(false);
    const topicMembers = versesInTopic(builtinVerses, topic);
    const topicOff = setMany(defaultSelection(), topicMembers.map((verse) => verse.id), false);
    expect(pathIsAvailable(pathPool(topicOff, topicMembers))).toBe(false);
  });

  it("builds a short run from a single selected verse, with more than one door type", () => {
    const only = builtinVerses.find((verse) => verse.text.split(/\s+/).length <= 12)!;
    const run = generateRun({
      seed: "one-verse",
      verses: [only],
      content: builtinContentPack,
      progress: emptyProgress(),
    });
    expect(run.links.length).toBeGreaterThanOrEqual(2);
    expect(run.links.every((link) => link.verse.id === only.id)).toBe(true);
    const kinds = new Set(run.links.map((link) => link.puzzle.kind));
    expect(kinds.size).toBeGreaterThan(1);
  });
});
