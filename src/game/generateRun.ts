import type { ContentPack } from "../data/contentTypes.ts";
import { displayWords, snippetOf } from "../scoring/normalize.ts";
import type { Verse } from "../scoring/types.ts";
import type { Progress, VerseRecord } from "./mastery.ts";
import { verseWeight } from "./mastery.ts";
import { makeRng, type Rng } from "./rng.ts";
import type {
  DoorLink,
  FillGapsPuzzle,
  GenerateInput,
  PuzzleKind,
  PuzzleSpec,
  ReferencePuzzle,
  Room,
  RoomKind,
  Run,
  WordLockPuzzle,
} from "./types.ts";

type Topology = {
  id: string;
  rooms: { key: string; x: number; y: number; kind: RoomKind }[];
  links: { from: string; to: string; role: DoorLink["role"] }[];
};

const TINY: Topology = {
  id: "tiny",
  rooms: [
    { key: "e", x: 18, y: 55, kind: "entrance" },
    { key: "a", x: 42, y: 34, kind: "chamber" },
    { key: "b", x: 66, y: 55, kind: "chamber" },
    { key: "s", x: 88, y: 40, kind: "sanctum" },
  ],
  links: [
    { from: "e", to: "a", role: "path" },
    { from: "a", to: "b", role: "path" },
    { from: "b", to: "s", role: "boss" },
  ],
};

const COMPACT: Topology = {
  id: "compact",
  rooms: [
    { key: "e", x: 12, y: 48, kind: "entrance" },
    { key: "a", x: 36, y: 28, kind: "chamber" },
    { key: "b", x: 60, y: 48, kind: "chamber" },
    { key: "s", x: 84, y: 32, kind: "sanctum" },
    { key: "z", x: 36, y: 72, kind: "alcove" },
  ],
  links: [
    { from: "e", to: "a", role: "path" },
    { from: "a", to: "b", role: "path" },
    { from: "b", to: "s", role: "boss" },
    { from: "a", to: "z", role: "side" },
  ],
};

const TOPOLOGIES: Topology[] = [
  {
    id: "gallery",
    rooms: [
      { key: "e", x: 8, y: 36, kind: "entrance" },
      { key: "a", x: 26, y: 36, kind: "chamber" },
      { key: "b", x: 44, y: 20, kind: "chamber" },
      { key: "c", x: 62, y: 36, kind: "chamber" },
      { key: "d", x: 80, y: 36, kind: "chamber" },
      { key: "s", x: 80, y: 70, kind: "sanctum" },
      { key: "z", x: 44, y: 70, kind: "alcove" },
    ],
    links: [
      { from: "e", to: "a", role: "path" },
      { from: "a", to: "b", role: "path" },
      { from: "b", to: "c", role: "path" },
      { from: "c", to: "d", role: "path" },
      { from: "d", to: "s", role: "boss" },
      { from: "b", to: "z", role: "side" },
    ],
  },
  {
    id: "stair",
    rooms: [
      { key: "e", x: 10, y: 78, kind: "entrance" },
      { key: "a", x: 28, y: 60, kind: "chamber" },
      { key: "b", x: 46, y: 42, kind: "chamber" },
      { key: "c", x: 64, y: 26, kind: "chamber" },
      { key: "d", x: 82, y: 26, kind: "chamber" },
      { key: "s", x: 82, y: 62, kind: "sanctum" },
      { key: "z", x: 28, y: 28, kind: "alcove" },
    ],
    links: [
      { from: "e", to: "a", role: "path" },
      { from: "a", to: "b", role: "path" },
      { from: "b", to: "c", role: "path" },
      { from: "c", to: "d", role: "path" },
      { from: "d", to: "s", role: "boss" },
      { from: "a", to: "z", role: "side" },
    ],
  },
  {
    id: "court",
    rooms: [
      { key: "e", x: 14, y: 50, kind: "entrance" },
      { key: "a", x: 34, y: 24, kind: "chamber" },
      { key: "b", x: 56, y: 24, kind: "chamber" },
      { key: "c", x: 78, y: 24, kind: "chamber" },
      { key: "d", x: 78, y: 52, kind: "chamber" },
      { key: "s", x: 56, y: 76, kind: "sanctum" },
      { key: "z", x: 14, y: 24, kind: "alcove" },
    ],
    links: [
      { from: "e", to: "a", role: "path" },
      { from: "a", to: "b", role: "path" },
      { from: "b", to: "c", role: "path" },
      { from: "c", to: "d", role: "path" },
      { from: "d", to: "s", role: "boss" },
      { from: "a", to: "z", role: "side" },
    ],
  },
  {
    id: "bend",
    rooms: [
      { key: "e", x: 12, y: 28, kind: "entrance" },
      { key: "a", x: 32, y: 28, kind: "chamber" },
      { key: "b", x: 52, y: 28, kind: "chamber" },
      { key: "c", x: 52, y: 54, kind: "chamber" },
      { key: "d", x: 72, y: 54, kind: "chamber" },
      { key: "s", x: 90, y: 54, kind: "sanctum" },
      { key: "z", x: 32, y: 70, kind: "alcove" },
    ],
    links: [
      { from: "e", to: "a", role: "path" },
      { from: "a", to: "b", role: "path" },
      { from: "b", to: "c", role: "path" },
      { from: "c", to: "d", role: "path" },
      { from: "d", to: "s", role: "boss" },
      { from: "a", to: "z", role: "side" },
    ],
  },
];

function fillTemplate(template: string, rng: Rng, content: ContentPack): string {
  return template.replace(/\{(material|light|detail)\}/g, (_match, key: string) => {
    if (key === "material") return rng.pick(content.materials);
    if (key === "light") return rng.pick(content.lights);
    return rng.pick(content.details);
  });
}

function weightedDraw(rng: Rng, pool: Verse[], weightOf: (verse: Verse) => number): Verse {
  const weights = pool.map((verse) => Math.max(0.05, weightOf(verse)));
  let total = weights.reduce((sum, weight) => sum + weight, 0);
  let cursor = rng.next() * total;
  for (let index = 0; index < pool.length; index++) {
    cursor -= weights[index]!;
    if (cursor <= 0) return pool[index]!;
  }
  return pool[pool.length - 1]!;
}

export function choosePuzzleKind(mastery: number, wordCount: number, rng: Rng): Exclude<PuzzleKind, "boss"> {
  const bag: Array<Exclude<PuzzleKind, "boss">> =
    mastery < 0.25
      ? ["word-lock", "word-lock", "fill-gaps", "fill-gaps", "first-letter"]
      : mastery < 0.55
        ? ["fill-gaps", "fill-gaps", "first-letter", "first-letter", "reference-match", "word-lock"]
        : mastery < 0.8
          ? ["first-letter", "fill-gaps", "reference-match", "reference-match", "first-letter"]
          : ["reference-match", "first-letter", "reference-match", "fill-gaps"];
  let kind = rng.pick(bag);
  if (kind === "word-lock" && wordCount > 16) kind = "fill-gaps";
  if (kind === "fill-gaps" && wordCount < 4) kind = wordCount <= 16 ? "word-lock" : "first-letter";
  return kind;
}

export function blankIndexes(words: string[], mastery: number, rng: Rng): number[] {
  const long = words
    .map((word, index) => ({ word, index }))
    .filter(({ word }) => word.replace(/[^A-Za-z']/g, "").length >= 4);
  const pool = long.length >= 2 ? long : words.map((word, index) => ({ word, index }));
  const ratio = 0.28 + Math.min(1, Math.max(0, mastery)) * 0.42;
  const count = Math.max(2, Math.min(pool.length, Math.round(pool.length * ratio)));
  return rng
    .shuffle(pool)
    .slice(0, count)
    .map((item) => item.index)
    .sort((a, b) => a - b);
}

function wordLock(verse: Verse, rng: Rng): WordLockPuzzle {
  const solution = displayWords(verse.text);
  let bank = rng.shuffle(solution.map((text, index) => ({ id: `w${index}`, text })));
  if (bank.length > 1 && bank.every((chip, index) => chip.text === solution[index])) {
    const first = bank[0]!;
    bank[0] = bank[1]!;
    bank[1] = first;
  }
  return { kind: "word-lock", bank, solution };
}

function fillGaps(verse: Verse, mastery: number, rng: Rng): FillGapsPuzzle {
  const words = displayWords(verse.text);
  const blanks = new Set(blankIndexes(words, mastery, rng));
  return {
    kind: "fill-gaps",
    tokens: words.map((text, index) => ({ text, blank: blanks.has(index) })),
  };
}

function referenceMatch(focus: Verse, verses: Verse[], rng: Rng): ReferencePuzzle {
  const decoys = rng.shuffle(verses.filter((verse) => verse.id !== focus.id)).slice(0, 3);
  let cards = rng.shuffle([focus, ...decoys]).map((verse) => ({
    verseId: verse.id,
    reference: verse.reference,
    snippet: snippetOf(verse.text),
  }));
  let references = rng.shuffle(cards.map((card) => card.reference));
  if (cards.every((card, index) => card.reference === references[index])) {
    const first = references[0]!;
    references[0] = references[1] ?? first;
    if (references.length > 1) references[1] = first;
  }
  return { kind: "reference-match", cards, references };
}

function hintsFor(content: ContentPack, kind: PuzzleKind): string[] {
  if (kind === "word-lock") return content.wordLockHints;
  if (kind === "fill-gaps") return content.fillGapHints;
  if (kind === "first-letter") return content.firstLetterHints;
  if (kind === "reference-match") return content.referenceHints;
  return content.bossHints;
}

function masteryOf(progress: Progress, verseId: string): number {
  return progress.verses[verseId]?.mastery ?? 0;
}

function isReview(record: VerseRecord | undefined): boolean {
  return !!record && record.successes >= 1 && record.mastery >= 0.5;
}

function pickBossVerses(used: Verse[], progress: Progress, rng: Rng): Verse[] {
  const ranked = [...used].sort((a, b) => {
    const difference = masteryOf(progress, a.id) - masteryOf(progress, b.id);
    if (Math.abs(difference) > 0.05) return difference;
    return b.text.length - a.text.length;
  });
  const pool = ranked.slice(0, Math.max(2, Math.ceil(ranked.length / 2)));
  const count = used.length >= 4 ? 2 : 1;
  return rng.shuffle(pool).slice(0, count);
}

/**
 * A seed replays the same expedition when the verse pack and mastery record match.
 * Mastery changes which verses are likely and how hard each door is.
 */
const PUZZLE_CYCLE: Array<Exclude<PuzzleKind, "boss">> = ["fill-gaps", "first-letter", "word-lock", "reference-match"];

function kindForDoor(
  verse: Verse,
  mastery: number,
  wordCount: number,
  poolSize: number,
  rng: Rng,
  used: Map<string, Set<string>>,
): Exclude<PuzzleKind, "boss"> {
  const verseId = verse.id;
  const prior = used.get(verseId) ?? new Set<string>();
  if (verse.prompt) {
    prior.add("answer");
    used.set(verseId, prior);
    return "answer";
  }
  let kind = choosePuzzleKind(mastery, wordCount, rng);
  if (kind === "reference-match" && poolSize < 4) kind = "first-letter";
  if (prior.has(kind)) {
    const alternatives = PUZZLE_CYCLE.filter((candidate) => {
      if (prior.has(candidate)) return false;
      if (candidate === "word-lock" && wordCount > 16) return false;
      if (candidate === "reference-match" && poolSize < 4) return false;
      return true;
    });
    if (alternatives.length > 0) kind = alternatives[rng.int(alternatives.length)]!;
  }
  prior.add(kind);
  used.set(verseId, prior);
  return kind;
}

function chooseTopology(count: number, rng: Rng): Topology {
  if (count >= 8) return rng.pick(TOPOLOGIES);
  if (count >= 4) return COMPACT;
  return TINY;
}

export function generateRun(input: GenerateInput): Run {
  const rng = makeRng(input.seed);
  const content = input.content;
  const portions = input.verses.filter((verse) => verse.portion);
  const playable = input.verses.filter((verse) => !verse.portion);
  const source = playable.length > 0 ? playable : input.verses;
  const topology = chooseTopology(source.length, rng);
  const names = rng.shuffle(content.roomNames);
  const templates = rng.shuffle(content.descriptionTemplates);
  const rooms: Room[] = topology.rooms.map((spot, index) => {
    const name = names[index % names.length]!;
    const template = templates[index % templates.length]!;
    const filled = fillTemplate(template, rng, content);
    const description =
      spot.kind === "entrance" ? `${rng.pick(content.entranceLines)} ${filled}` : filled;
    return {
      id: spot.key,
      name,
      description,
      kind: spot.kind,
      x: spot.x,
      y: spot.y,
    };
  });

  const pathAndSide = topology.links.filter((link) => link.role !== "boss");
  let pool = source.slice();
  const assigned: Verse[] = [];
  for (let index = 0; index < pathAndSide.length; index++) {
    if (pool.length === 0) pool = source.slice();
    const verse = weightedDraw(rng, pool, (item) => verseWeight(input.progress.verses[item.id]));
    pool = pool.filter((item) => item.id !== verse.id);
    assigned.push(verse);
  }

  const pathVerses = topology.links
    .map((link, index) => ({ link, index }))
    .filter((item) => item.link.role === "path")
    .map((item) => assigned[pathAndSide.indexOf(item.link)]!)
    .filter(Boolean);
  const bossVerses = portions.length > 0 ? portions.slice(0, 1) : pickBossVerses(pathVerses, input.progress, rng);

  const usedKinds = new Map<string, Set<string>>();
  const links: DoorLink[] = topology.links.map((spec) => {
    const from = spec.from;
    const to = spec.to;
    if (spec.role === "boss") {
      const primary = bossVerses[0] ?? pathVerses[0] ?? input.verses[0]!;
      return {
        id: `${from}-${to}`,
        from,
        to,
        role: "boss",
        verse: primary,
        puzzle: { kind: "boss", verses: bossVerses.length > 0 ? bossVerses : [primary] },
        inscription: `${rng.pick(content.inscriptions)} ${rng.pick(content.bossHints)}`,
        clue: rng.pick(content.bossIntros),
        cracked: false,
        solved: false,
        peeked: false,
        attempts: 0,
        awarded: false,
      };
    }
    const verse = assigned[pathAndSide.indexOf(spec)]!;
    const record = input.progress.verses[verse.id];
    const words = displayWords(verse.text);
    const kind = kindForDoor(verse, record?.mastery ?? 0, words.length, source.length, rng, usedKinds);
    let puzzle: PuzzleSpec;
    if (kind === "word-lock") puzzle = wordLock(verse, rng);
    else if (kind === "fill-gaps") puzzle = fillGaps(verse, record?.mastery ?? 0, rng);
    else if (kind === "reference-match") puzzle = referenceMatch(verse, source, rng);
    else if (kind === "answer") puzzle = { kind: "answer" };
    else puzzle = { kind: "first-letter" };
    const cracked = isReview(record);
    const crack = cracked ? `${rng.pick(content.crackedLines)} ` : "";
    const side = spec.role === "side" ? `${rng.pick(content.sideNotes)} ` : "";
    const clue = verse.clues.length > 0 ? rng.pick(verse.clues) : `The lintel is marked ${verse.reference}.`;
    return {
      id: `${from}-${to}`,
      from,
      to,
      role: spec.role,
      verse,
      puzzle,
      inscription: `${crack}${side}${rng.pick(content.inscriptions)} ${rng.pick(hintsFor(content, kind))}`.trim(),
      clue,
      cracked,
      solved: false,
      peeked: false,
      attempts: 0,
      awarded: false,
    };
  });

  const entrance = rooms.find((room) => room.kind === "entrance") ?? rooms[0]!;
  return {
    seed: input.seed,
    questIntro: rng.pick(content.questIntros),
    rooms,
    links,
    position: entrance.id,
    visited: [entrance.id],
    lampOil: 0,
    pureSeals: 0,
    createdAt: 0,
    completed: false,
    scope: input.scope,
  };
}
