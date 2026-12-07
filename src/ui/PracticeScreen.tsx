import type { Verse } from "../scoring/types.ts";
import { Recall } from "./puzzles/Recall.tsx";

type Props = {
  verse: Verse;
  onBack: () => void;
  onGraded: (tier: "perfect" | "meaning" | "almost" | "miss", peeked: boolean) => void;
};

export function PracticeScreen({ verse, onBack, onGraded }: Props) {
  return (
    <div className="practice-screen">
      <div className="screen-top">
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          Back to the shelf
        </button>
      </div>
      <p className="kicker">Practice</p>
      <h1>{verse.reference}</h1>
      <p className="clue">{verse.clues[0]}</p>
      <section className="puzzle-card">
        <Recall
          verse={verse}
          initialPeeked={false}
          offerScaffold={false}
          help={verse.script ? "Write the line word for word. The translation is a hint." : "Say the verse from memory. Meaning is enough. The King James line appears after you try."}
          submitLabel="Check the meaning"
          onGraded={(view) => onGraded(view.tier, view.peeked)}
        />
      </section>
    </div>
  );
}
