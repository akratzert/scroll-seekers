import { describe, expect, it } from "vitest";
import { SCROLL_DROP_CONFIG, grantScroll, planScrollDrop, scrollCatalog, type ScrollEntry } from "./scrolls.ts";

function sentences(note: string): number {
  return note.split(/(?<=[.!?])\s+/).filter((part) => part.trim().length > 0).length;
}

const pocket: ScrollEntry[] = [
  { id: "a", title: "A", reference: "John 1:1", note: "One. Two.", sources: "Museum.", free: true },
  { id: "b", title: "B", reference: "John 1:2", note: "One. Two.", sources: "Museum.", free: false },
];

describe("archaeology scrolls", () => {
  it("ships a large library with sources and no duplicate ids", () => {
    expect(scrollCatalog.length).toBeGreaterThanOrEqual(150);
    const ids = new Set(scrollCatalog.map((scroll) => scroll.id));
    expect(ids.size).toBe(scrollCatalog.length);
    for (const scroll of scrollCatalog) {
      expect(scroll.sources.length).toBeGreaterThan(8);
      expect(scroll.reference.length).toBeGreaterThan(3);
      const count = sentences(scroll.note);
      expect(count, scroll.id).toBeGreaterThanOrEqual(2);
      expect(count, scroll.id).toBeLessThanOrEqual(4);
    }
    expect(scrollCatalog.some((scroll) => scroll.free)).toBe(true);
    expect(scrollCatalog.some((scroll) => !scroll.free)).toBe(true);
  });

  it("never offers a scroll the player already found", () => {
    const offer = planScrollDrop({
      seed: "always",
      places: ["door:e-a"],
      ownedIds: ["a", "b"],
      fullVersion: true,
      catalog: pocket,
      config: { averageRunsPerScroll: 1 },
    });
    expect(offer).toBeNull();
    expect(grantScroll(["a"], "a")).toEqual(["a"]);
    expect(grantScroll(["a"], "b")).toEqual(["a", "b"]);
  });

  it("drops more often when the config asks for fewer runs per scroll", () => {
    let often = 0;
    let rarely = 0;
    for (let index = 0; index < 400; index++) {
      if (planScrollDrop({ seed: `run-${index}`, places: ["door:e-a"], ownedIds: [], fullVersion: true, catalog: pocket, config: { averageRunsPerScroll: 2 } })) often += 1;
      if (planScrollDrop({ seed: `run-${index}`, places: ["door:e-a"], ownedIds: [], fullVersion: true, catalog: pocket, config: { averageRunsPerScroll: 4 } })) rarely += 1;
    }
    expect(often).toBeGreaterThan(rarely);
    expect(often / 400).toBeGreaterThan(0.35);
    expect(often / 400).toBeLessThan(0.65);
    expect(rarely / 400).toBeGreaterThan(0.15);
    expect(rarely / 400).toBeLessThan(0.4);
    expect(SCROLL_DROP_CONFIG.averageRunsPerScroll).toBeGreaterThanOrEqual(2);
    expect(SCROLL_DROP_CONFIG.averageRunsPerScroll).toBeLessThanOrEqual(4);
  });

  it("keeps paid scrolls off the free John path", () => {
    const offers = new Set<string>();
    for (let index = 0; index < 40; index++) {
      const offer = planScrollDrop({
        seed: `free-${index}`,
        places: ["door:e-a"],
        ownedIds: [],
        fullVersion: false,
        catalog: pocket,
        config: { averageRunsPerScroll: 1 },
      });
      if (offer) offers.add(offer.scrollId);
    }
    expect(offers.has("b")).toBe(false);
    expect(offers.has("a")).toBe(true);
  });
});
