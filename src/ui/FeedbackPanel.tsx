import type { FeedbackView } from "./feedback.ts";

const STATUS_WORD = {
  captured: "Carried",
  missed: "Missing",
  contradicted: "Reversed",
} as const;

export function FeedbackPanel({ view }: { view: FeedbackView }) {
  const captured = view.ideas?.filter((idea) => idea.status === "captured").length ?? 0;
  const total = view.ideas?.length ?? 0;
  return (
    <section className={`feedback tier-${view.tier}`} aria-live="polite">
      <p className="kicker">{view.tier === "perfect" ? "Pure seal" : view.opensDoor ? "Door opens" : "Door shut"}</p>
      <h3>{view.headline}</h3>
      <p>{view.detail}</p>
      {view.tier === "almost" && view.missedLabels.length > 0 && (
        <p className="missing-line">
          Still missing: {view.missedLabels.join("; ")}.
        </p>
      )}
      {view.notes && view.notes.length > 0 && (
        <ul className="note-list">
          {view.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      )}
      {view.ideas && total > 0 && (
        <>
          <p className="idea-count">
            {captured} of {total} key ideas
          </p>
          <ul className="idea-list">
            {view.ideas.map((idea) => (
              <li key={idea.id} className={`idea idea-${idea.status}`}>
                <span className="idea-status">{STATUS_WORD[idea.status]}</span>
                {idea.label}
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="kjv-block">
        {view.kjv.map((passage) => (
          <figure key={passage.reference}>
            <figcaption>{passage.reference}</figcaption>
            <blockquote>{passage.text}</blockquote>
          </figure>
        ))}
      </div>
      {view.meaningScore !== undefined && (
        <details className="score-details">
          <summary>How this was judged</summary>
          <p>
            Meaning {Math.round((view.meaningScore ?? 0) * 100)}%. Wording closeness{" "}
            {Math.round((view.overlapScore ?? 0) * 100)}%. Judge: {view.judgeId}. A door opens when every key idea
            is present and none are reversed. The exact King James line, after old words are matched to modern ones,
            earns the pure seal.
          </p>
        </details>
      )}
    </section>
  );
}
