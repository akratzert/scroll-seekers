import { describe, expect, it } from "vitest";
import { builtinContentPack, builtinVersePack } from "../data/packs.ts";
import { generateRun, choosePuzzleKind } from "./generateRun.ts";
import { applyMastery, emptyProgress } from "./mastery.ts";
import { makeRng } from "./rng.ts";
import type { Run } from "./types.ts";

function signature(run: Run): string {
  return JSON.stringify({
    seed: run.seed,
    rooms: run.rooms.map((room) => [room.id, room.name, room.x, room.y, room.description]),
    links: run.links.map((link) => [
      link.id,
      link.role,
      link.verse.id,
      link.puzzle.kind,
      link.inscription,
      link.clue,
      link.cracked,
    ]),
  });
}

describe("expeditions", () => {
  const verses = builtinVersePack.verses;
  const content = builtinContentPack;

  it("replays a seed and changes when the seed changes", () => {
    const input = { verses, content, progress: emptyProgress() };
    const olive = generateRun({ ...input, seed: "olive-lamp" });
    const again = generateRun({ ...input, seed: "olive-lamp" });
    const cedar = generateRun({ ...input, seed: "cedar-star" });
    expect(signature(olive)).toBe(signature(again));
    expect(signature(olive)).not.toBe(signature(cedar));
    expect(olive.links.filter((link) => link.role === "path")).toHaveLength(4);
    expect(olive.links.some((link) => link.role === "boss")).toBe(true);
    expect(olive.links.every((link) => link.verse.text.length > 10)).toBe(true);
    const boss = olive.links.find((link) => link.role === "boss");
    expect(boss?.puzzle.kind).toBe("boss");
    if (boss?.puzzle.kind === "boss") expect(boss.puzzle.verses).toHaveLength(2);
    for (const link of olive.links) {
      if (link.puzzle.kind === "word-lock") {
        expect(link.puzzle.bank).toHaveLength(link.puzzle.solution.length);
      }
    }
    expect(olive.links.some((link) => link.role === "side")).toBe(true);
    expect(new Set(olive.links.map((link) => link.verse.id)).size).toBeGreaterThan(3);
  });

  it("gives weaker memory easier puzzles and keeps long verses off the word lock", () => {
    let easy = 0;
    let hard = 0;
    for (let index = 0; index < 40; index++) {
      const low = choosePuzzleKind(0, 8, makeRng(`easy-${index}`));
      if (low === "word-lock" || low === "fill-gaps") easy += 1;
      const high = choosePuzzleKind(0.92, 8, makeRng(`hard-${index}`));
      if (high === "first-letter" || high === "reference-match") hard += 1;
      expect(choosePuzzleKind(0, 40, makeRng(`long-${index}`))).not.toBe("word-lock");
    }
    expect(easy).toBeGreaterThan(25);
    expect(hard).toBeGreaterThan(25);
  });

  it("moves mastery up on a success and down on a miss", () => {
    const learned = applyMastery(undefined, "meaning", "first-letter");
    expect(learned.mastery).toBeGreaterThan(0);
    expect(learned.successes).toBe(1);
    const missed = applyMastery(learned, "miss", "first-letter");
    expect(missed.mastery).toBeLessThan(learned.mastery);
    expect(missed.lapses).toBe(1);
  });
});
