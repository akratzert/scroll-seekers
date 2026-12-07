import { describe, expect, it } from "vitest";
import { charterItems, deuterocanonVerses } from "./packs.ts";
import { defaultSettings } from "../game/settings.ts";
import { scoreVerse } from "../scoring/score.ts";

describe("charter and deuterocanon", () => {
  it("keeps the deuterocanonical books off until asked", () => {
    expect(defaultSettings().showDeuterocanon).toBe(false);
  });

  it("stores the creeds, catechisms, prayer, and commandments", () => {
    const wsc = charterItems.filter((item) => item.bookId === "wsc" && !item.portion);
    const heidelberg = charterItems.filter((item) => item.bookId === "heidelberg");
    const keach = charterItems.filter((item) => item.bookId === "keach");
    expect(wsc).toHaveLength(107);
    expect(heidelberg).toHaveLength(129);
    expect(keach.length).toBeGreaterThanOrEqual(100);
    expect(wsc[0]?.text).toContain("glorify God");
    expect(heidelberg[0]?.text).toContain("faithful Saviour");
    expect(charterItems.some((item) => item.bookId === "apostles" && item.portion)).toBe(true);
    expect(charterItems.some((item) => item.reference.startsWith("Matthew 6:"))).toBe(true);
    expect(charterItems.some((item) => item.reference.startsWith("Exodus 20:"))).toBe(true);
  });

  it("gives every deuterocanonical book a handful of King James lines", () => {
    const counts = new Map<string, number>();
    for (const verse of deuterocanonVerses) {
      expect(verse.collection).toBe("deuterocanon");
      expect(verse.section).toBe("deuterocanon");
      counts.set(verse.bookId, (counts.get(verse.bookId) ?? 0) + 1);
    }
    expect(counts.size).toBeGreaterThanOrEqual(8);
    for (const [, count] of counts) {
      expect(count).toBeGreaterThanOrEqual(3);
      expect(count).toBeLessThanOrEqual(5);
    }
  });

  it("scores every stored charter line and deuterocanonical line as perfect", () => {
    const failures = [...charterItems, ...deuterocanonVerses]
      .map((verse) => ({ verse, result: scoreVerse(verse, verse.text) }))
      .filter(({ result }) => result.tier !== "perfect")
      .map(({ verse, result }) => `${verse.reference} ${result.tier}`);
    expect(failures, failures.slice(0, 12).join("\n")).toEqual([]);
  });
});
