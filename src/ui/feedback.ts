import { getActiveLocale } from "../i18n/active.ts";
import { translate, type MessageKey } from "../i18n/messages.ts";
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
  const t = (key: MessageKey) => translate(getActiveLocale(), key);
  if (tier === "perfect") return { headline: t("score.word"), detail: t("score.perfectDetail") };
  if (tier === "meaning") return { headline: t("door.meaning"), detail: t("score.meaningDetail") };
  if (tier === "almost") return { headline: t("door.almost"), detail: t("score.almostDetail") };
  if (contradicted) return { headline: t("door.reversed"), detail: t("score.reversedDetail") };
  return { headline: t("door.notYet"), detail: t("score.missDetail") };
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
      ? translate(getActiveLocale(), "score.peeked")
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
