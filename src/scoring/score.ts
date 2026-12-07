import {
  DEFAULT_SCORE_CONFIG,
  type IdeaResult,
  type KeyIdea,
  type MeaningJudge,
  type Phrase,
  type PhraseInput,
  type ScoreConfig,
  type ScoreResult,
  type Tier,
  type Verse,
} from "./types.ts";
import {
  fuzzyEqual,
  isNegation,
  normalize,
  tokenHit,
  tokensOf,
} from "./normalize.ts";
import { getActiveHard, getActiveLocale } from "../i18n/active.ts";
import type { Locale } from "../i18n/detect.ts";
import { foldLocale, tokensForLocale } from "./fold.ts";
import { foldScript, minorWordSlip, scriptTokens, type HardScript } from "./scripts.ts";
import { normalizeSpanish, spanishLemma } from "./spanish.ts";

const OVERLAP_STOP = new Set([
  "the", "a", "an", "and", "or", "of", "to", "in", "on", "for", "with", "that",
  "this", "it", "as", "by", "at", "from", "into", "but", "is", "am", "are", "was",
  "were", "be", "been", "i", "me", "my", "you", "your", "he", "him", "his", "she",
  "her", "we", "our", "they", "them", "their", "who", "whom", "which", "shall",
  "will", "would", "should", "may", "might", "do", "does", "did", "have", "has",
  "had", "so", "if", "than", "then", "there", "upon", "let", "us",
]);

const GAP_EXTRA: Record<string, string[]> = {
  everlasting: ["eternal", "unending"],
  eternal: ["everlasting", "unending"],
  ghost: ["spirit"],
  spirit: ["ghost"],
  heathen: ["nations", "gentiles"],
  creature: ["creation"],
  creation: ["creature"],
  shewed: ["showed", "shown"],
  showed: ["shown"],
  shown: ["showed"],
  justly: ["justice"],
  justice: ["justly"],
  mercy: ["kindness"],
  kindness: ["mercy"],
  liberally: ["generously", "freely"],
  generously: ["liberally", "freely"],
  upbraids: ["rebukes", "scolds"],
  want: ["lack", "need"],
  hid: ["hidden", "treasured"],
  hidden: ["hid"],
  hoped: ["hope"],
  hope: ["hoped"],
  substance: ["confidence", "assurance"],
  evidence: ["proof", "conviction"],
  commends: ["shows", "demonstrates"],
  shows: ["commends"],
  weary: ["tired"],
  tired: ["weary"],
  nations: ["peoples"],
  teach: ["teaching"],
  teaching: ["teach"],
};

function asPhrase(input: PhraseInput): Phrase {
  if (Array.isArray(input)) return { all: input };
  return input;
}

function expandWant(want: string): string[] {
  return tokensOf(normalize(want));
}

function allPresent(tokens: string[], needs: string[]): boolean {
  if (needs.length === 0) return false;
  const pool = tokens.slice();
  const flat = needs.flatMap((need) => expandWant(need));
  if (flat.length === 0) return false;
  for (const need of flat) {
    const index = pool.findIndex((token) => tokenHit(token, need));
    if (index < 0) return false;
    pool.splice(index, 1);
  }
  return true;
}

function barsOf(notBetween?: string | string[]): string[] {
  if (!notBetween) return [];
  return Array.isArray(notBetween) ? notBetween : [notBetween];
}

function sequenceMatches(tokens: string[], sequence: string[], notBetween?: string | string[]): boolean {
  const norms = sequence.flatMap((part) => expandWant(part));
  const bars = barsOf(notBetween);
  if (norms.length === 0) return false;
  const find = (from: number, step: number, start: number): boolean => {
    if (step >= norms.length) {
      if (bars.length === 0) return true;
      const interior = tokens.slice(start + 1, from);
      return !interior.some((token) => bars.some((bar) => tokenHit(token, bar)));
    }
    for (let index = from; index < tokens.length; index++) {
      if (!tokenHit(tokens[index]!, norms[step]!)) continue;
      const nextStart = step === 0 ? index : start;
      if (find(index + 1, step + 1, nextStart)) return true;
    }
    return false;
  };
  return find(0, 0, 0);
}

function phraseMatches(tokens: string[], phrase: Phrase): boolean {
  const all = phrase.all ?? [];
  const sequence = phrase.sequence ?? [];
  if (all.length === 0 && sequence.length === 0) return false;
  if (all.length > 0 && !allPresent(tokens, all)) return false;
  if (sequence.length > 0 && !sequenceMatches(tokens, sequence, phrase.notBetween)) return false;
  return true;
}

function hasNegationNear(
  tokens: string[],
  index: number,
  lookbehind: number,
  lookahead: number,
): boolean {
  const start = Math.max(0, index - lookbehind);
  const end = Math.min(tokens.length, index + lookahead + 1);
  for (let cursor = start; cursor < end; cursor++) {
    if (cursor !== index && isNegation(tokens[cursor]!)) return true;
  }
  return false;
}

function stemHits(token: string, stems: string[]): boolean {
  return stems.some((stem) => expandWant(stem).some((part) => tokenHit(token, part)));
}

function ideaStatus(idea: KeyIdea, tokens: string[], config: ScoreConfig): IdeaResult["status"] {
  const lookbehind = idea.window ?? config.negationLookbehind;
  const lookahead = idea.lookahead ?? config.negationLookahead;
  if (idea.contradictPhrases?.some((phrase) => phraseMatches(tokens, asPhrase(phrase)))) {
    return "contradicted";
  }
  if (idea.unnegatedStems && idea.unnegatedStems.length > 0) {
    for (let index = 0; index < tokens.length; index++) {
      if (!stemHits(tokens[index]!, idea.unnegatedStems)) continue;
      if (!hasNegationNear(tokens, index, lookbehind, lookahead)) return "contradicted";
    }
  }
  if (idea.negatedStems && idea.negatedStems.length > 0) {
    for (let index = 0; index < tokens.length; index++) {
      if (!stemHits(tokens[index]!, idea.negatedStems)) continue;
      if (hasNegationNear(tokens, index, lookbehind, lookahead)) return "contradicted";
    }
  }
  if (idea.phrases.some((phrase) => phraseMatches(tokens, asPhrase(phrase)))) return "captured";
  return "missed";
}

function contentTokens(tokens: string[]): string[] {
  return tokens.filter((token) => !OVERLAP_STOP.has(token));
}

function dice(left: string[], right: string[]): number {
  if (left.length === 0 || right.length === 0) return 0;
  const pool = right.slice();
  let hits = 0;
  for (const token of left) {
    const index = pool.indexOf(token);
    if (index < 0) continue;
    hits += 1;
    pool.splice(index, 1);
  }
  return (2 * hits) / (left.length + right.length);
}

function lcsLength(left: string[], right: string[]): number {
  const dp: number[][] = Array.from({ length: left.length + 1 }, () =>
    new Array<number>(right.length + 1).fill(0),
  );
  for (let i = 1; i <= left.length; i++) {
    for (let j = 1; j <= right.length; j++) {
      dp[i]![j] =
        left[i - 1] === right[j - 1]
          ? dp[i - 1]![j - 1]! + 1
          : Math.max(dp[i - 1]![j]!, dp[i]![j - 1]!);
    }
  }
  return dp[left.length]![right.length]!;
}

export function tokenSimilarity(left: string[], right: string[]): number {
  if (left.length === 0 || right.length === 0) return 0;
  const shared = lcsLength(left, right);
  return (2 * shared) / (left.length + right.length);
}

function essentiallyExact(attempt: string[], verse: string[], config: ScoreConfig): boolean {
  if (attempt.join(" ") === verse.join(" ")) return true;
  const similarity = tokenSimilarity(attempt, verse);
  if (similarity >= config.perfectSimilarity) return true;
  const edits = attempt.length + verse.length - 2 * lcsLength(attempt, verse);
  return edits <= 2 && similarity >= 0.8;
}

function resolveConfig(override?: Partial<ScoreConfig>): ScoreConfig {
  return { ...DEFAULT_SCORE_CONFIG, ...override };
}

export type ScoreOverride = Partial<ScoreConfig> & { language?: Locale };

function scoreHard(verse: Verse, attempt: string, script: HardScript): ScoreResult {
  const verseTokens = scriptTokens(script, verse.text);
  const attemptTokens = scriptTokens(script, attempt);
  const exact = verseTokens.length > 0 && verseTokens.join(" ") === attemptTokens.join(" ");
  const slip = !exact && minorWordSlip(verseTokens, attemptTokens);
  const tier: Tier = exact ? "perfect" : slip ? "meaning" : "miss";
  return {
    tier,
    opensDoor: tier === "perfect" || tier === "meaning",
    meaningScore: exact ? 1 : slip ? 0.9 : 0,
    overlapScore: exact ? 1 : slip ? 0.9 : 0,
    combinedScore: exact ? 1 : slip ? 0.9 : 0,
    similarity: exact ? 1 : slip ? 0.9 : 0,
    ideas: [],
    normalizedAttempt: attemptTokens.join(" "),
    normalizedVerse: verseTokens.join(" "),
    judgeId: `rule-hard-${script}`,
  };
}

export function scoreVerse(verse: Verse, attempt: string, override?: ScoreOverride): ScoreResult {
  if (verse.script) return scoreHard(verse, attempt, verse.script);
  const language: Locale = override?.language ?? "en";
  const configOverride = { ...(override ?? {}) };
  delete configOverride.language;
  const config = resolveConfig(configOverride);
  const normalizedVerse = foldLocale(language, verse.text);
  const normalizedAttempt = foldLocale(language, attempt);
  const verseTokens = tokensForLocale(language, normalizedVerse, tokensOf(normalizedVerse));
  const attemptTokens = tokensForLocale(language, normalizedAttempt, tokensOf(normalizedAttempt));
  const ideaTokens = language === "es" ? attemptTokens.map(spanishLemma) : attemptTokens;
  const ideas: IdeaResult[] = verse.ideas.map((idea) => ({
    id: idea.id,
    label: idea.label,
    weight: idea.weight,
    required: idea.required,
    status: ideaTokens.length === 0 ? "missed" : ideaStatus(idea, ideaTokens, config),
  }));
  const totalWeight = ideas.reduce((sum, idea) => sum + idea.weight, 0) || 1;
  const capturedWeight = ideas
    .filter((idea) => idea.status === "captured")
    .reduce((sum, idea) => sum + idea.weight, 0);
  const meaningScore = capturedWeight / totalWeight;
  const overlapScore = dice(contentTokens(attemptTokens), contentTokens(verseTokens));
  const combinedScore = 0.85 * meaningScore + 0.15 * overlapScore;
  const similarity = tokenSimilarity(attemptTokens, verseTokens);
  const required = ideas.filter((idea) => idea.required);
  const captured = required.filter((idea) => idea.status === "captured");
  const contradicted = ideas.some((idea) => idea.status === "contradicted");
  const exact = attemptTokens.length > 0 && essentiallyExact(attemptTokens, verseTokens, config);

  let tier: Tier;
  if (contradicted || attemptTokens.length === 0) tier = "miss";
  else if (language !== "en" && exact) tier = "perfect";
  else if (required.length > 0 && captured.length === required.length && exact) tier = "perfect";
  else if (required.length > 0 && captured.length === required.length) tier = "meaning";
  else if (
    captured.length > 0 &&
    (required.length - captured.length <= 1 || meaningScore >= config.almostThreshold)
  ) {
    tier = "almost";
  } else tier = "miss";

  return {
    tier,
    opensDoor: tier === "perfect" || tier === "meaning",
    meaningScore,
    overlapScore,
    combinedScore,
    similarity,
    ideas,
    normalizedAttempt,
    normalizedVerse,
    judgeId: language === "en" ? "rule-v1" : `rule-${language}-v1`,
  };
}

export const ruleJudge: MeaningJudge = {
  id: "rule-v1",
  score: scoreVerse,
};

/** A single carved word, accepting archaic twins, typos, and a short synonym list. */
function foldGap(expected: string, value: string): string {
  if (/[\u0370-\u03FF\u1F00-\u1FFF]/.test(expected)) return foldScript("greek", value);
  if (/[\u0590-\u05FF]/.test(expected)) return foldScript("hebrew", value);
  if (getActiveHard() === "latin" && !/[\u0370-\u03FF\u0590-\u05FF]/.test(expected)) return foldScript("latin", value);
  const locale = getActiveLocale();
  if (locale === "es") return normalizeSpanish(value);
  if (locale === "en") return normalize(value);
  return foldLocale(locale, value);
}

export function wordsMatch(expected: string, given: string): boolean {
  return given.trim() !== "" && foldGap(expected, given) === foldGap(expected, expected);
}

export function acceptsGap(expected: string, given: string): boolean {
  const fold = (value: string) => foldGap(expected, value);
  const attempt = fold(given);
  const target = fold(expected);
  if (!attempt || !target) return false;
  if (attempt === target) return true;
  if (!attempt.includes(" ") && !target.includes(" ") && fuzzyEqual(attempt, target)) return true;
  const extras = GAP_EXTRA[target] ?? [];
  return extras.some((extra) => {
    const normalized = normalize(extra);
    if (normalized === attempt) return true;
    if (normalized.includes(" ") || attempt.includes(" ")) return false;
    return fuzzyEqual(normalized, attempt);
  });
}

export function capTier(tier: Tier, peeked: boolean): Tier {
  if (peeked && tier === "perfect") return "meaning";
  return tier;
}
