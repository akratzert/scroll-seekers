import { describe, expect, it } from "vitest";
import { builtinVerses, charterItems, deuterocanonVerses } from "../data/packs.ts";
import { bibleGate, charterGate, isEntitled, shrineGate } from "./access.ts";
import { defaultSelection, setMany } from "./selection.ts";

describe("full expedition gate", () => {
  const john = builtinVerses.filter((verse) => verse.bookId === "john");
  const matthew = builtinVerses.filter((verse) => verse.bookId === "matthew");

  it("leaves John open and locks the other books, shrines, and creeds", () => {
    expect(john.every((verse) => isEntitled(verse, false))).toBe(true);
    expect(bibleGate(john, defaultSelection(), false).gate).toBe("open");
    expect(bibleGate(matthew, defaultSelection(), false).gate).toBe("locked");
    expect(shrineGate(builtinVerses.filter((verse) => verse.topics.includes("faith")), defaultSelection(), false).gate).toBe("locked");
    expect(charterGate(charterItems.slice(0, 5), defaultSelection(), false).gate).toBe("locked");
    expect(bibleGate(deuterocanonVerses, defaultSelection(), false).gate).toBe("locked");
  });

  it("opens the paid roads after purchase and still locks a book with nothing selected", () => {
    expect(bibleGate(matthew, defaultSelection(), true).gate).toBe("open");
    const cleared = setMany(defaultSelection(), john.map((verse) => verse.id), false);
    expect(bibleGate(john, cleared, false).gate).toBe("unavailable");
    expect(shrineGate(builtinVerses.filter((verse) => verse.topics.includes("faith")), defaultSelection(), true).gate).toBe("open");
  });
});
