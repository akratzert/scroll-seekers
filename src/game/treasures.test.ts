import { describe, expect, it } from "vitest";
import { addTreasure, emptyTreasures, rollTreasure, treasureCatalog, type TreasureDef } from "./treasures.ts";

const sample: TreasureDef[] = [
  { id: "shekel", name: "Shekel", rarity: "common", unique: false, free: true, reference: "Genesis 23:16", quote: "shekels", note: "A weight of silver." },
  { id: "pearl", name: "Pearl", rarity: "priceless", unique: true, free: false, reference: "Matthew 13:46", quote: "pearl", note: "Only one." },
];

describe("treasures", () => {
  it("repeats a seeded find and stacks commons", () => {
    const first = rollTreasure({ seed: "olive", salt: "door:a", channel: "boss", fullVersion: true, owned: emptyTreasures(), catalog: sample, weights: { chest: { none: 0, common: 1, uncommon: 0, rare: 0, priceless: 0 }, door: { none: 0, common: 1, uncommon: 0, rare: 0, priceless: 0 }, boss: { none: 0, common: 1, uncommon: 0, rare: 0, priceless: 0 }, streak: { none: 0, common: 1, uncommon: 0, rare: 0, priceless: 0 } } });
    const again = rollTreasure({ seed: "olive", salt: "door:a", channel: "boss", fullVersion: true, owned: emptyTreasures(), catalog: sample, weights: { chest: { none: 0, common: 1, uncommon: 0, rare: 0, priceless: 0 }, door: { none: 0, common: 1, uncommon: 0, rare: 0, priceless: 0 }, boss: { none: 0, common: 1, uncommon: 0, rare: 0, priceless: 0 }, streak: { none: 0, common: 1, uncommon: 0, rare: 0, priceless: 0 } } });
    expect(first?.id).toBe("shekel");
    expect(again?.id).toBe(first?.id);
    const stacked = addTreasure(addTreasure(emptyTreasures(), "shekel"), "shekel");
    expect(stacked.counts.shekel).toBe(2);
  });

  it("does not offer a second unique, and keeps priceless finds off the free path", () => {
    const weights = { chest: { none: 0, common: 0, uncommon: 0, rare: 0, priceless: 1 }, door: { none: 0, common: 0, uncommon: 0, rare: 0, priceless: 1 }, boss: { none: 0, common: 0, uncommon: 0, rare: 0, priceless: 1 }, streak: { none: 0, common: 0, uncommon: 0, rare: 0, priceless: 1 } };
    const owned = addTreasure(emptyTreasures(), "pearl");
    expect(rollTreasure({ seed: "one", salt: "x", channel: "boss", fullVersion: true, owned, catalog: sample.filter((item) => item.unique), weights })).toBeNull();
    expect(rollTreasure({ seed: "free", salt: "x", channel: "boss", fullVersion: false, owned: emptyTreasures(), catalog: sample, weights })?.id).not.toBe("pearl");
    expect(treasureCatalog.filter((item) => item.unique && item.free)).toHaveLength(0);
    expect(treasureCatalog.some((item) => item.id === "pearl" && item.unique)).toBe(true);
  });
});
