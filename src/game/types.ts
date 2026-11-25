import type { ContentPack } from "../data/contentTypes.ts";
import type { Tier, Verse } from "../scoring/types.ts";
import type { Progress } from "./mastery.ts";

export type PuzzleKind = "word-lock" | "fill-gaps" | "first-letter" | "reference-match" | "boss";

export type WordChip = { id: string; text: string };

export type WordLockPuzzle = {
  kind: "word-lock";
  bank: WordChip[];
  solution: string[];
};

export type FillGapsPuzzle = {
  kind: "fill-gaps";
  tokens: { text: string; blank: boolean }[];
};

export type FirstLetterPuzzle = { kind: "first-letter" };

export type ReferenceCard = {
  verseId: string;
  reference: string;
  snippet: string;
};

export type ReferencePuzzle = {
  kind: "reference-match";
  cards: ReferenceCard[];
  references: string[];
};

export type BossPuzzle = {
  kind: "boss";
  verses: Verse[];
};

export type PuzzleSpec =
  | WordLockPuzzle
  | FillGapsPuzzle
  | FirstLetterPuzzle
  | ReferencePuzzle
  | BossPuzzle;

export type RoomKind = "entrance" | "chamber" | "alcove" | "sanctum";

export type Room = {
  id: string;
  name: string;
  description: string;
  kind: RoomKind;
  x: number;
  y: number;
};

export type DoorLink = {
  id: string;
  from: string;
  to: string;
  role: "path" | "side" | "boss";
  verse: Verse;
  puzzle: PuzzleSpec;
  inscription: string;
  clue: string;
  cracked: boolean;
  solved: boolean;
  peeked: boolean;
  attempts: number;
  awarded: boolean;
  bestTier?: Tier;
};

export type Run = {
  seed: string;
  questIntro: string;
  rooms: Room[];
  links: DoorLink[];
  position: string;
  visited: string[];
  lampOil: number;
  pureSeals: number;
  createdAt: number;
  completed: boolean;
  scope?: ExpeditionScope;
};

export type ExpeditionScope = {
  mode: "road" | "shrine" | "wander";
  title: string;
  detail: string;
  bookId?: string;
  sectionId?: string;
  topicId?: string;
};

export type GenerateInput = {
  seed: string;
  verses: Verse[];
  content: ContentPack;
  progress: Progress;
  scope?: ExpeditionScope;
};
