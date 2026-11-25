import { useState } from "react";
import { displayWords } from "../../scoring/normalize.ts";
import type { Verse } from "../../scoring/types.ts";
import { scoreAttempt, type FeedbackView } from "../feedback.ts";
import { FeedbackPanel } from "../FeedbackPanel.tsx";

type Props = {
  verse: Verse;
  initialPeeked: boolean;
  offerScaffold: boolean;
  help: string;
  submitLabel: string;
  onGraded: (view: FeedbackView) => void;
};

export function Recall({ verse, initialPeeked, offerScaffold, help, submitLabel, onGraded }: Props) {
  const words = displayWords(verse.text);
  const [value, setValue] = useState("");
  const [revealed, setRevealed] = useState(0);
  const [peeked, setPeeked] = useState(initialPeeked);
  const [letters, setLetters] = useState(false);
  const [view, setView] = useState<FeedbackView | null>(null);

  function submit() {
    const next = scoreAttempt(verse, value, peeked || revealed > 0);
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
      <p className="puzzle-help">{help}</p>
      {verse.prompt && <p className="charter-prompt">{verse.prompt}</p>}
      {offerScaffold && (
        <p className="scaffold" aria-hidden="true">
          {words.map((word, index) => {
            const shown = word.length <= 3 || index < revealed ? word : `${word[0]}—`;
            return (
              <span key={`${word}-${index}`} className="scaffold-word">
                {shown}
              </span>
            );
          })}
        </p>
      )}
      <label className="recall-label" htmlFor={`recall-${verse.id}`}>
        {verse.reference}
      </label>
      <textarea
        id={`recall-${verse.id}`}
        className="recall-input"
        value={value}
        rows={5}
        placeholder={verse.prompt ? "Write the answer. Today's words are welcome." : "Write it as you remember it. Today's words are welcome."}
        onChange={(event) => setValue(event.target.value)}
      />
      <div className="puzzle-actions">
        <button type="submit" className="btn btn-primary" disabled={value.trim() === ""}>
          {submitLabel}
        </button>
        {offerScaffold && revealed < words.length && (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setRevealed((count) => count + 1);
              setPeeked(true);
            }}
          >
            Uncover one word
          </button>
        )}
        {!offerScaffold && !letters && (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setLetters(true);
              setPeeked(true);
            }}
          >
            Show first letters
          </button>
        )}
      </div>
      {letters && !offerScaffold && (
        <p className="scaffold" aria-hidden="true">
          {words.map((word, index) => (
            <span key={`${word}-${index}`} className="scaffold-word">
              {word.length <= 3 ? word : `${word[0]}—`}
            </span>
          ))}
        </p>
      )}
      {view && <FeedbackPanel view={view} />}
    </form>
  );
}
