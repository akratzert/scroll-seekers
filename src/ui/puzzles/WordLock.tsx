import { useRef, useState } from "react";
import { useI18n } from "../../i18n/context.tsx";
import { normalize } from "../../scoring/normalize.ts";
import type { WordChip } from "../../game/types.ts";
import { tierCopy, type FeedbackView } from "../feedback.ts";
import { FeedbackPanel } from "../FeedbackPanel.tsx";

type Props = {
  bank: WordChip[];
  solution: string[];
  reference: string;
  kjv: string;
  initialPeeked: boolean;
  onGraded: (view: FeedbackView) => void;
};

export function WordLock({ bank, solution, reference, kjv, initialPeeked, onGraded }: Props) {
  const [pool, setPool] = useState(bank);
  const [placed, setPlaced] = useState<WordChip[]>([]);
  const [peeked, setPeeked] = useState(initialPeeked);
  const { t } = useI18n();
  const [view, setView] = useState<FeedbackView | null>(null);
  const suppressClick = useRef(false);

  function move(id: string, toLintel: boolean) {
    const from = toLintel ? pool : placed;
    const chip = from.find((item) => item.id === id);
    if (!chip) return;
    if (toLintel) {
      setPool((items) => items.filter((item) => item.id !== id));
      setPlaced((items) => [...items, chip]);
    } else {
      setPlaced((items) => items.filter((item) => item.id !== id));
      setPool((items) => [...items, chip]);
    }
  }

  function submit() {
    const attempt = placed.map((chip) => normalize(chip.text));
    const target = solution.map((word) => normalize(word));
    const correct = attempt.length === target.length && attempt.every((word, index) => word === target[index]);
    const tier = correct ? (peeked ? "meaning" : "perfect") : "miss";
    const copy = correct
      ? tierCopy(tier, false)
      : {
          headline: "Not yet",
          detail: "The words are not in the carved order yet. The King James line is below.",
        };
    const next: FeedbackView = {
      tier,
      opensDoor: correct,
      headline: copy.headline,
      detail: copy.detail,
      kjv: [{ reference, text: kjv }],
      missedLabels: [],
      peeked,
      contradicted: false,
    };
    setPeeked(true);
    setView(next);
    onGraded(next);
  }

  function chip(word: WordChip, toLintel: boolean) {
    return (
      <button
        key={word.id}
        type="button"
        className="chip"
        draggable
        onDragStart={(event) => {
          suppressClick.current = true;
          event.dataTransfer.setData("text/plain", word.id);
          event.dataTransfer.effectAllowed = "move";
        }}
        onClick={() => {
          if (suppressClick.current) {
            suppressClick.current = false;
            return;
          }
          move(word.id, toLintel);
        }}
      >
        {word.text}
      </button>
    );
  }

  return (
    <div className="puzzle">
      <p className="puzzle-help">{t("puzzle.lockHelp")}</p>
      <div
        className="lintel"
        data-zone="lintel"
        aria-label={t("puzzle.wordsOrder")}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          move(event.dataTransfer.getData("text/plain"), true);
        }}
      >
        {placed.length === 0 && <span className="lintel-empty">{t("puzzle.lintelEmpty")}</span>}
        {placed.map((word) => chip(word, false))}
      </div>
      <div
        className="chip-tray"
        data-zone="tray"
        aria-label={t("puzzle.wordsLeft")}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          move(event.dataTransfer.getData("text/plain"), false);
        }}
      >
        {pool.map((word) => chip(word, true))}
      </div>
      <div className="puzzle-actions">
        <button type="button" className="btn btn-primary" onClick={submit} disabled={placed.length === 0}>
          {t("puzzle.tryOrder")}
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            setPlaced([]);
            setPool(bank);
          }}
        >
          {t("puzzle.startOver")}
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
    </div>
  );
}
