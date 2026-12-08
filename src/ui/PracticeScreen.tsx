import { useI18n } from "../i18n/context.tsx";
import type { Verse } from "../scoring/types.ts";
import { Recall } from "./puzzles/Recall.tsx";

type Props = {
  verse: Verse;
  onBack: () => void;
  onGraded: (tier: "perfect" | "meaning" | "almost" | "miss", peeked: boolean) => void;
};

export function PracticeScreen({ verse, onBack, onGraded }: Props) {
  const { t } = useI18n();
  return (
    <div className="practice-screen">
      <div className="screen-top">
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          {t("common.backShelf")}
        </button>
      </div>
      <p className="kicker">{t("practice.kicker")}</p>
      <h1>{verse.reference}</h1>
      <p className="clue">{verse.clues[0]}</p>
      <section className="puzzle-card">
        <Recall
          verse={verse}
          initialPeeked={false}
          offerScaffold={false}
          help={verse.script ? t("puzzle.hardPractice") : t("puzzle.practiceHelp")}
          submitLabel={t("practice.check")}
          onGraded={(view) => onGraded(view.tier, view.peeked)}
        />
      </section>
    </div>
  );
}
