import { fill, type MessageKey } from "../i18n/messages.ts";
import { useI18n } from "../i18n/context.tsx";
import type { FeedbackView } from "./feedback.ts";

const STATUS_KEY = {
  captured: "score.carried",
  missed: "score.missed",
  contradicted: "score.reversed",
} as const;

export function FeedbackPanel({ view }: { view: FeedbackView }) {
  const { t } = useI18n();
  const captured = view.ideas?.filter((idea) => idea.status === "captured").length ?? 0;
  const total = view.ideas?.length ?? 0;
  return (
    <section className={`feedback tier-${view.tier}`} aria-live="polite">
      <p className="kicker">{view.tier === "perfect" ? t("door.pure") : view.opensDoor ? t("door.opens") : t("door.shut")}</p>
      <h3>{view.headline}</h3>
      <p>{view.detail}</p>
      {view.tier === "almost" && view.missedLabels.length > 0 && (
        <p className="missing-line">
          {fill(t("score.missing"), { list: view.missedLabels.join("; ") })}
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
            {fill(t("score.ideas"), { captured: String(captured), total: String(total) })}
          </p>
          <ul className="idea-list">
            {view.ideas.map((idea) => (
              <li key={idea.id} className={`idea idea-${idea.status}`}>
                <span className="idea-status">{t(STATUS_KEY[idea.status] as MessageKey)}</span>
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
          <summary>{t("score.judged")}</summary>
          <p>
            {fill(t("score.judgeBody"), {
              meaning: String(Math.round((view.meaningScore ?? 0) * 100)),
              overlap: String(Math.round((view.overlapScore ?? 0) * 100)),
              judge: view.judgeId ?? "",
            })}
          </p>
        </details>
      )}
    </section>
  );
}
