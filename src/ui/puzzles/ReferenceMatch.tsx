import { useState } from "react";
import { useI18n } from "../../i18n/context.tsx";
import type { ReferenceCard } from "../../game/types.ts";
import type { Verse } from "../../scoring/types.ts";
import type { FeedbackView } from "../feedback.ts";
import { FeedbackPanel } from "../FeedbackPanel.tsx";

type Props = {
  cards: ReferenceCard[];
  references: string[];
  verses: Verse[];
  onGraded: (view: FeedbackView) => void;
};

export function ReferenceMatch({ cards, references, verses, onGraded }: Props) {
  const [choices, setChoices] = useState<Record<string, string>>({});
  const [view, setView] = useState<FeedbackView | null>(null);
  const { t } = useI18n();
  const byReference = new Map(verses.map((verse) => [verse.reference, verse]));

  function submit() {
    const wrong = cards.filter((card) => choices[card.verseId] !== card.reference);
    const correct = wrong.length === 0 && cards.every((card) => choices[card.verseId]);
    const notes = wrong.map((card) => `${card.snippet.slice(0, 42)}… belongs to ${card.reference}.`);
    const next: FeedbackView = {
      tier: correct ? "meaning" : wrong.length <= 1 ? "almost" : "miss",
      opensDoor: correct,
      headline: correct ? "The names agree" : wrong.length <= 1 ? "Almost" : "Not yet",
      detail: correct
        ? "Each saying sits under its reference. This door opens by recognition, so there is no pure seal."
        : "A name is still in the wrong place. The pairings are listed with the King James lines.",
      kjv: cards.map((card) => ({
        reference: card.reference,
        text: byReference.get(card.reference)?.text ?? card.snippet,
      })),
      missedLabels: [],
      peeked: true,
      contradicted: false,
      notes: correct ? [] : notes,
    };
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
      <p className="puzzle-help">{t("puzzle.matchHelp")}</p>
      <ul className="match-list">
        {cards.map((card) => (
          <li key={card.verseId} className="match-card">
            <p>{card.snippet}</p>
            <label>
              {t("options.search")}
              <select
                value={choices[card.verseId] ?? ""}
                onChange={(event) =>
                  setChoices((current) => ({ ...current, [card.verseId]: event.target.value }))
                }
              >
                <option value="">{t("puzzle.choose")}</option>
                {references.map((reference) => (
                  <option key={reference} value={reference}>
                    {reference}
                  </option>
                ))}
              </select>
            </label>
          </li>
        ))}
      </ul>
      <div className="puzzle-actions">
        <button type="submit" className="btn btn-primary">
          {t("puzzle.match")}
        </button>
      </div>
      {view && <FeedbackPanel view={view} />}
    </form>
  );
}
