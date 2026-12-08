import { useState } from "react";
import { useI18n } from "../../i18n/context.tsx";
import { displayWords } from "../../scoring/normalize.ts";
import type { Verse } from "../../scoring/types.ts";
import { scoreAttempt, type FeedbackView } from "../feedback.ts";
import { FeedbackPanel } from "../FeedbackPanel.tsx";
import { ScriptKeyboard } from "../ScriptKeyboard.tsx";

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
  const [hint, setHint] = useState(false);
  const [view, setView] = useState<FeedbackView | null>(null);
  const { t } = useI18n();
  const hard = verse.script === "greek" || verse.script === "hebrew" || verse.script === "latin";

  function submit() {
    const next = scoreAttempt(verse, value, peeked || revealed > 0 || hint);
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
        {hard && <span className="tag hard-badge">{t("options.hard")}</span>}
      </label>
      <textarea
        id={`recall-${verse.id}`}
        className="recall-input"
        dir={verse.script === "hebrew" ? "rtl" : "ltr"}
        lang={verse.script === "greek" ? "grc" : verse.script === "hebrew" ? "hbo" : verse.script === "latin" ? "la" : undefined}
        value={value}
        rows={5}
        spellCheck={false}
        placeholder={hard ? t("puzzle.placeholderHard") : verse.prompt ? t("puzzle.placeholderAnswer") : t("puzzle.placeholderRemember")}
        onChange={(event) => setValue(event.target.value)}
      />
      {verse.script && verse.script !== "latin" && (
        <ScriptKeyboard
          script={verse.script}
          onInsert={(text) => setValue((current) => current + text)}
          onBackspace={() => setValue((current) => [...current].slice(0, -1).join(""))}
        />
      )}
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
            {t("puzzle.uncover")}
          </button>
        )}
        {verse.hintText && (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setHint((on) => !on);
              setPeeked(true);
            }}
          >
            {hint ? t("puzzle.hideHint") : t("puzzle.showHint")}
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
            {t("practice.letters")}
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
      {hint && verse.hintText && (
        <blockquote className="hint-line" dir="auto">{verse.hintText}</blockquote>
      )}
      {view && <FeedbackPanel view={view} />}
    </form>
  );
}
