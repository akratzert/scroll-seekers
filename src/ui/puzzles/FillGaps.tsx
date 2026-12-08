import { useState } from "react";
import { useI18n } from "../../i18n/context.tsx";
import { fill } from "../../i18n/messages.ts";
import { acceptsGap, wordsMatch } from "../../scoring/score.ts";
import type { FeedbackView } from "../feedback.ts";
import { FeedbackPanel } from "../FeedbackPanel.tsx";

type Token = { text: string; blank: boolean };

type Props = {
  tokens: Token[];
  reference: string;
  kjv: string;
  initialPeeked: boolean;
  onGraded: (view: FeedbackView) => void;
};

export function FillGaps({ tokens, reference, kjv, initialPeeked, onGraded }: Props) {
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [peeked, setPeeked] = useState(initialPeeked);
  const [view, setView] = useState<FeedbackView | null>(null);
  const { t } = useI18n();
  const blankIndexes = tokens.flatMap((token, index) => (token.blank ? [index] : []));

  function submit() {
    const checks = blankIndexes.map((index) => {
      const expected = tokens[index]!.text;
      const given = answers[index] ?? "";
      const accepted = acceptsGap(expected, given);
      const exact = wordsMatch(expected, given);
      return { index, expected, given, accepted, exact };
    });
    const allAccepted = checks.every((check) => check.accepted);
    const allExact = checks.every((check) => check.exact);
    const right = checks.filter((check) => check.accepted).length;
    const tier = allAccepted ? (allExact && !peeked ? "perfect" : "meaning") : right * 2 >= checks.length ? "almost" : "miss";
    const notes = checks
      .filter((check) => !check.accepted)
      .map((check) => fill(t("puzzle.gapNote"), { given: check.given.trim() || "…", expected: check.expected }));
    const headline = tier === "perfect" ? t("score.word") : tier === "meaning" ? t("puzzle.gapsHold") : tier === "almost" ? t("door.almost") : t("door.notYet");
    const detail =
      tier === "perfect"
        ? t("puzzle.gapsPerfect")
        : tier === "meaning"
          ? t("puzzle.gapsMeaning")
          : tier === "almost"
            ? t("puzzle.gapsAlmost")
            : t("puzzle.gapsMiss");
    const next: FeedbackView = {
      tier,
      opensDoor: tier === "perfect" || tier === "meaning",
      headline,
      detail,
      kjv: [{ reference, text: kjv }],
      missedLabels: [],
      peeked,
      contradicted: false,
      notes,
    };
    setPeeked(true);
    setView(next);
    onGraded(next);
  }

  return (
    <form
      className="puzzle"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <p className="puzzle-help">{t("puzzle.fillHelp")}</p>
      <p className="gap-line">
        {tokens.map((token, index) =>
          token.blank ? (
            <input
              key={index}
              className="gap-input"
              aria-label={fill(t("puzzle.missingWord"), { n: String(blankIndexes.indexOf(index) + 1) })}
              value={answers[index] ?? ""}
              style={{ width: `${Math.max(7, token.text.length + 1)}ch` }}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              onChange={(event) => setAnswers((current) => ({ ...current, [index]: event.target.value }))}
            />
          ) : (
            <span key={index} className="gap-word">
              {token.text}
            </span>
          ),
        )}
      </p>
      <div className="puzzle-actions">
        <button type="submit" className="btn btn-primary">
          {t("puzzle.setWords")}
        </button>
        {!peeked && (
          <button type="button" className="btn btn-ghost" onClick={() => setPeeked(true)}>
            {t("puzzle.showCarving")}
          </button>
        )}
      </div>
      {peeked && !view && (
        <div className="kjv-block">
          <figure>
            <figcaption>{reference}</figcaption>
            <blockquote>{kjv}</blockquote>
          </figure>
        </div>
      )}
      {view && <FeedbackPanel view={view} />}
    </form>
  );
}
