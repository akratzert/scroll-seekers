import { useState } from "react";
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
        Seal {Math.min(step + 1, verses.length)} of {verses.length}
      </p>
      <Recall
        key={verse.id}
        verse={verse}
        initialPeeked={initialPeeked}
        offerScaffold={false}
        help={
          verse.prompt
            ? "The question is on the stone. Speak the answer. Meaning opens the seal, and the stored words earn a pure seal."
            : "No letters are left on the stone unless you ask for them. Meaning opens the seal. The exact King James line earns a pure seal."
        }
        submitLabel="Speak the seal"
        onGraded={(view) => {
          onSeal(verse.id, view);
          setPending(view.opensDoor ? view.tier : null);
        }}
      />
      {pending && (
        <button type="button" className={last ? "btn btn-gold" : "btn btn-primary"} onClick={advance}>
          {last ? "Open the sanctum" : "Next seal"}
        </button>
      )}
    </div>
  );
}
