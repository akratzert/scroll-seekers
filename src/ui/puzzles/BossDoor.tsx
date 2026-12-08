import { useState } from "react";
import { useI18n } from "../../i18n/context.tsx";
import { fill } from "../../i18n/messages.ts";
import type { Tier, Verse } from "../../scoring/types.ts";
import { Recall } from "./Recall.tsx";
import type { FeedbackView } from "../feedback.ts";

type Props = {
  verses: Verse[];
  initialPeeked: boolean;
  onSeal: (verseId: string, view: FeedbackView) => void;
  onOpen: (tier: Tier) => void;
};

export function BossDoor({ verses, initialPeeked, onSeal, onOpen }: Props) {
  const [step, setStep] = useState(0);
  const [tiers, setTiers] = useState<Tier[]>([]);
  const [pending, setPending] = useState<Tier | null>(null);
  const { t } = useI18n();
  const verse = verses[step] ?? verses[0]!;
  const last = step + 1 >= verses.length;

  function advance() {
    if (!pending) return;
    const nextTiers = [...tiers, pending];
    setTiers(nextTiers);
    setPending(null);
    if (!last) {
      setStep(step + 1);
      return;
    }
    const tier = nextTiers.every((item) => item === "perfect") ? "perfect" : "meaning";
    onOpen(tier);
  }

  return (
    <div className="boss-seals">
      <p className="kicker">
        {fill(t("puzzle.sealCount"), { n: String(Math.min(step + 1, verses.length)), total: String(verses.length) })}
      </p>
      <Recall
        key={verse.id}
        verse={verse}
        initialPeeked={initialPeeked}
        offerScaffold={false}
        help={
          verse.prompt
            ? t("puzzle.answerHelp")
            : verse.script
              ? t("puzzle.hardHelp")
              : t("puzzle.firstHelp")
        }
        submitLabel={t("puzzle.trySeal")}
        onGraded={(view) => {
          onSeal(verse.id, view);
          setPending(view.opensDoor ? view.tier : null);
        }}
      />
      {pending && (
        <button type="button" className={last ? "btn btn-gold" : "btn btn-primary"} onClick={advance}>
          {last ? t("puzzle.openSanctum") : t("puzzle.nextSeal")}
        </button>
      )}
    </div>
  );
}
