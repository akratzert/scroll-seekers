/** A phrase matches when its content tokens are found in the attempt. */
export type Phrase = {
  /** Every token must appear. Order does not matter. */
  all?: string[];
  /** Tokens must appear in this order, not necessarily adjacent. */
  sequence?: string[];
  /**
   * If any of these tokens sit between the first and last sequence matches,
   * the phrase does not count. One word or several synonyms.
   */
  notBetween?: string | string[];
};

export type PhraseInput = string[] | Phrase;

export type KeyIdea = {
  id: string;
  /** Shown to the player after an attempt. */
  label: string;
  weight: number;
  required: boolean;
  phrases: PhraseInput[];
  /**
   * If any of these phrases match, the idea is reversed
   * (for example "God hated the world").
   */
  contradictPhrases?: PhraseInput[];
  /**
   * The idea means a negation ("shall not perish").
   * If a stem appears with no nearby negation, the idea is reversed.
   */
  unnegatedStems?: string[];
  /**
   * The idea is a positive claim. If a stem appears with a nearby
   * negation ("does not love"), the idea is reversed.
   */
  negatedStems?: string[];
  /** How many tokens before a stem still count as "nearby". Default 3. */
  window?: number;
  /** How many tokens after a stem still count as "nearby". Default 2. */
  lookahead?: number;
};

export type Verse = {
  id: string;
  reference: string;
  /** Exact King James wording. Never generate this. */
  text: string;
  /** Riddles that point at the verse without quoting it. */
  clues: string[];
  ideas: KeyIdea[];
  /** Stable id such as "genesis" or "1-samuel". */
  bookId: string;
  /** Citation name, such as "Psalm" or "1 Corinthians". */
  book: string;
  /** Section id from the Long Road atlas. */
  section: string;
  /** Shrine ids this verse belongs to. A verse may stand in more than one. */
  topics: string[];
  /** Question or cue shown on the door. The stored text is the answer. */
  prompt?: string;
  /** A boss portion, not an ordinary door. */
  portion?: boolean;
  /** Bible verses omit this. Charter and deuterocanon items set it. */
  collection?: "bible" | "charter" | "deuterocanon";
  /** Set when Hard Mode is showing this line in Greek, Hebrew, or Latin. */
  script?: "greek" | "hebrew" | "latin";
  /** The active-locale line, kept so Hard Mode can offer it as a hint. */
  hintText?: string;
  hintReference?: string;
  /** Relic id when this line is memorised apart from the translation. */
  awardId?: string;
};

export type VersePack = {
  id: string;
  name: string;
  translation: string;
  source: string;
  verses: Verse[];
};

export type Tier = "perfect" | "meaning" | "almost" | "miss";

export type IdeaStatus = "captured" | "missed" | "contradicted";

export type IdeaResult = {
  id: string;
  label: string;
  weight: number;
  required: boolean;
  status: IdeaStatus;
};

export type ScoreResult = {
  tier: Tier;
  /** Perfect and meaning open a door. Almost and miss do not. */
  opensDoor: boolean;
  meaningScore: number;
  overlapScore: number;
  combinedScore: number;
  /** Token similarity to the normalized King James line. */
  similarity: number;
  ideas: IdeaResult[];
  normalizedAttempt: string;
  normalizedVerse: string;
  judgeId: string;
};

export type ScoreConfig = {
  almostThreshold: number;
  /** Combined LCS similarity that counts as essentially the KJV line. */
  perfectSimilarity: number;
  negationLookbehind: number;
  negationLookahead: number;
};

export const DEFAULT_SCORE_CONFIG: ScoreConfig = {
  almostThreshold: 0.4,
  perfectSimilarity: 0.96,
  negationLookbehind: 3,
  negationLookahead: 2,
};

/**
 * A meaning judge. The prototype ships a rule judge. A future build can
 * add an embedding or reviewed-model judge behind the same function shape.
 */
export interface MeaningJudge {
  readonly id: string;
  score(verse: Verse, attempt: string, config?: Partial<ScoreConfig>): ScoreResult;
}
