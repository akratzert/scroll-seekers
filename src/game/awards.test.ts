import { describe, expect, it } from "vitest";
import { AWARD_CONFIG, emptyAwards, recordRecall, relicName } from "./awards.ts";

const base = {
  itemId: "john-3-16",
  reference: "John 3:16",
  collection: "bible",
  peeked: false,
  kind: "first-letter",
  cracked: false,
  seed: "olive-lamp",
  mastery: 0.2,
  groups: [{ id: "book:john", name: "John", itemIds: ["john-3-16"] }],
} as const;

describe("relics", () => {
  it("names a lamp from the reference", () => {
    expect(relicName("Psalm 119:105", "bible")).toBe("Lamp of Psalm 119:105");
    expect(relicName("WSC 1", "charter")).toBe("Seal of WSC 1");
  });

  it("earns a relic on the third clean hard occasion, once per day and seed", () => {
    let awards = emptyAwards();
    awards = recordRecall({ ...base, awards, tier: "perfect", day: "2026-01-01" }).awards;
    awards = recordRecall({ ...base, awards, tier: "meaning", day: "2026-01-01" }).awards;
    expect(awards.relics["john-3-16"]?.earned).toBe(false);
    expect(awards.relics["john-3-16"]?.occasions).toHaveLength(1);
    const third = recordRecall({ ...base, awards, tier: "perfect", day: "2026-01-02", seed: "cedar-star" });
    awards = recordRecall({ ...third.awards, ...base, awards: third.awards, tier: "perfect", day: "2026-01-03", seed: "quiet-well" }).awards;
    expect(awards.relics["john-3-16"]?.earned).toBe(true);
    expect(awards.badges).toContain("first-line");
  });

  it("also earns when mastery is already strong after one hard success", () => {
    const result = recordRecall({ ...base, awards: emptyAwards(), tier: "meaning", day: "2026-04-01", mastery: AWARD_CONFIG.masteryThreshold });
    expect(result.awards.relics["john-3-16"]?.earned).toBe(true);
    expect(result.events.some((event) => event.kind === "relic")).toBe(true);
  });

  it("dims after repeated cracked-door misses and restores without deleting", () => {
    let awards = recordRecall({ ...base, awards: emptyAwards(), tier: "perfect", day: "2026-05-01", mastery: 0.9 }).awards;
    awards = recordRecall({ ...base, awards, tier: "miss", peeked: false, cracked: true, day: "2026-05-02" }).awards;
    const dimmed = recordRecall({ ...base, awards, tier: "almost", cracked: true, day: "2026-05-03" });
    expect(dimmed.awards.relics["john-3-16"]?.dimmed).toBe(true);
    expect(dimmed.awards.relics["john-3-16"]?.earned).toBe(true);
    const restored = recordRecall({ ...base, awards: dimmed.awards, tier: "perfect", day: "2026-05-04", seed: "restore" });
    expect(restored.awards.relics["john-3-16"]?.dimmed).toBe(false);
    expect(restored.awards.relics["john-3-16"]).toBeTruthy();
  });

  it("ignores a peeked success and a gentle puzzle", () => {
    const peeked = recordRecall({ ...base, awards: emptyAwards(), tier: "perfect", peeked: true, day: "2026-06-01", mastery: 0.99 });
    expect(peeked.awards.relics["john-3-16"]?.earned).toBeFalsy();
    const gentle = recordRecall({ ...base, awards: emptyAwards(), tier: "perfect", kind: "word-lock", day: "2026-06-01", mastery: 0.99 });
    expect(gentle.awards.relics["john-3-16"]?.earned).toBeFalsy();
    expect(gentle.awards.relics["john-3-16"]?.clears).toBe(1);
  });

  it("seals a road when every line has been opened", () => {
    const result = recordRecall({ ...base, awards: emptyAwards(), tier: "perfect", kind: "fill-gaps", day: "2026-07-01" });
    expect(result.awards.trophies).toContain("book:john");
  });
});
