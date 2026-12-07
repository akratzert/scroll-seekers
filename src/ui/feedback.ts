import { getActiveLocale } from "../i18n/active.ts";
import { capTier, scoreVerse } from "../scoring/score.ts";
import type { IdeaResult, ScoreResult, Tier, Verse } from "../scoring/types.ts";

export type FeedbackView = {
  tier: Tier;
  opensDoor: boolean;
  headline: string;
  detail: string;
  ideas?: IdeaResult[];
  meaningScore?: number;
  overlapScore?: number;
  judgeId?: string;
  kjv: { reference: string; text: string }[];
  missedLabels: string[];
  peeked: boolean;
  contradicted: boolean;
  notes?: string[];
};

export function tierCopy(tier: Tier, contradicted: boolean): { headline: string; detail: string } {
  if (tier === "perfect") {
    return {
      headline: "Word for word",
      detail: "The carving and your answer agree. A pure seal is pressed into the wax.",
    };
  }
  if (tier === "meaning") {
    return {
      headline: "The meaning holds",
      detail: "The door recognizes the sense of the verse. The King James wording is here to keep.",
    };
  }
  if (tier === "almost") {
    return {
      headline: "Almost",
      detail: "The shape is right, and a key idea is still dark.",
    };
  }
  if (contradicted) {
    return {
      headline: "That reverses the verse",
      detail: "A key idea was turned around, so the door stays shut.",
    };
  }
  return {
    headline: "Not yet",
    detail: "The door stays shut. Read the carving, then try again.",
  };
}

export function fromScore(verse: Verse, result: ScoreResult, peeked: boolean): FeedbackView {
  const tier = capTier(result.tier, peeked);
  const contradicted = result.ideas.some((idea) => idea.status === "contradicted");
  const copy = tierCopy(tier, contradicted);
  const missedLabels = result.ideas
    .filter((idea) => idea.required && idea.status !== "captured")
    .map((idea) => idea.label);
  return {
    tier,
    opensDoor: tier === "perfect" || tier === "meaning",
    headline: copy.headline,
    detail: peeked && tier === "meaning" && result.tier === "perfect"
      ? "The letters were already uncovered, so this opens as meaning rather than a pure seal."
      : copy.detail,
    ideas: result.ideas,
    meaningScore: result.meaningScore,
    overlapScore: result.overlapScore,
    judgeId: result.judgeId,
    kjv: [{ reference: verse.reference, text: verse.text }],
    missedLabels,
    peeked,
    contradicted,
  };
}

export function scoreAttempt(verse: Verse, attempt: string, peeked: boolean): FeedbackView {
  const language = getActiveLocale();
  return fromScore(verse, scoreVerse(verse, attempt, { language }), peeked);
}
