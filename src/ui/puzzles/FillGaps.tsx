import { useState } from "react";
import { acceptsGap } from "../../scoring/score.ts";
import { normalize } from "../../scoring/normalize.ts";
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
  const blankIndexes = tokens.flatMap((token, index) => (token.blank ? [index] : []));

  function submit() {
    const checks = blankIndexes.map((index) => {
      const expected = tokens[index]!.text;
      const given = answers[index] ?? "";
      const accepted = acceptsGap(expected, given);
      const exact = normalize(given) === normalize(expected) && given.trim() !== "";
      return { index, expected, given, accepted, exact };
    });
    const allAccepted = checks.every((check) => check.accepted);
    const allExact = checks.every((check) => check.exact);
    const right = checks.filter((check) => check.accepted).length;
    const tier = allAccepted ? (allExact && !peeked ? "perfect" : "meaning") : right * 2 >= checks.length ? "almost" : "miss";
    const notes = checks
      .filter((check) => !check.accepted)
      .map((check) => `“${check.given.trim() || "…"}” — the carving says “${check.expected}”.`);
    const headline = tier === "perfect" ? "Word for word" : tier === "meaning" ? "The gaps hold" : tier === "almost" ? "Almost" : "Not yet";
    const detail =
      tier === "perfect"
        ? "Every worn word is back, in the old form or its modern twin. A pure seal is yours."
        : tier === "meaning"
          ? "The gaps accept what you wrote. The King James words are below."
          : tier === "almost"
            ? "Some words are home. The ones that differ are listed here."
            : "The gaps are still mostly dark. The carving is below.";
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
      <p className="puzzle-help">Restore the missing words. Thee and you, believeth and believes, and a small slip in spelling all fit.</p>
      <p className="gap-line">
        {tokens.map((token, index) =>
          token.blank ? (
            <input
              key={index}
              className="gap-input"
              aria-label={`Missing word ${blankIndexes.indexOf(index) + 1}`}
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
          Set the words
        </button>
        {!peeked && (
          <button type="button" className="btn btn-ghost" onClick={() => setPeeked(true)}>
            Show the carving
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
