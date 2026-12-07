import type { DoorLink, Run } from "../game/types.ts";
import type { Tier, Verse } from "../scoring/types.ts";
import { fill } from "../i18n/messages.ts";
import { useI18n } from "../i18n/context.tsx";
import { StoneDoor } from "./art.tsx";
import type { FeedbackView } from "./feedback.ts";
import { BossDoor } from "./puzzles/BossDoor.tsx";
import { FillGaps } from "./puzzles/FillGaps.tsx";
import { Recall } from "./puzzles/Recall.tsx";
import { ReferenceMatch } from "./puzzles/ReferenceMatch.tsx";
import { WordLock } from "./puzzles/WordLock.tsx";

type Props = {
  run: Run;
  link: DoorLink;
  catalog: Verse[];
  onBack: () => void;
  onAttempt: (verseId: string, tier: Tier, peeked: boolean) => void;
  onOpen: (tier: Tier, peeked: boolean) => void;
  onAdvance: () => void;
};

export function DoorScreen({ run, link, catalog, onBack, onAttempt, onOpen, onAdvance }: Props) {
  const { t } = useI18n();
  const destination = run.rooms.find((room) => room.id === link.to);
  const showReference = link.puzzle.kind !== "reference-match";
  const heading = link.role === "boss" ? t("door.sanctum") : showReference ? link.verse.reference : t("door.nameCarvings");
  const hardHelp = "Write the line word for word. Marks and final letters are folded. The translation is a hint.";

  return (
    <div className="door-screen">
      <div className="screen-top">
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          {t("common.backMap")}
        </button>
        <p className="seed-chip">{fill(t("door.expedition"), { seed: run.seed })}</p>
      </div>
      <div className="door-layout">
        <aside className="door-card">
          <StoneDoor open={link.solved} cracked={link.cracked && !link.solved} />
          <p className="kicker">
            {link.role === "boss" ? t("door.last") : link.role === "side" ? t("door.side") : link.cracked ? t("door.crackedSeal") : t("door.sealed")}
          </p>
          <h1>{heading}</h1>
          <p className="inscription">{link.inscription}</p>
          <p className="clue">{link.clue}</p>
          {link.attempts > 0 && (
            <p className="attempt-count">
              {link.attempts} {link.attempts === 1 ? "attempt" : "attempts"} on this door
            </p>
          )}
        </aside>
        <section className="puzzle-card" data-puzzle={link.puzzle.kind}>
          {link.puzzle.kind === "word-lock" && (
            <WordLock
              bank={link.puzzle.bank}
              solution={link.puzzle.solution}
              reference={link.verse.reference}
              kjv={link.verse.text}
              initialPeeked={link.peeked}
              onGraded={(view) => grade(view, link.verse.id)}
            />
          )}
          {link.puzzle.kind === "fill-gaps" && (
            <FillGaps
              tokens={link.puzzle.tokens}
              reference={link.verse.reference}
              kjv={link.verse.text}
              initialPeeked={link.peeked}
              onGraded={(view) => grade(view, link.verse.id)}
            />
          )}
          {link.puzzle.kind === "first-letter" && (
            <Recall
              verse={link.verse}
              initialPeeked={link.peeked}
              offerScaffold
              help={link.verse.script ? hardHelp : "The first letters are still on the stone. Write the verse in the old words or in your own. The door is listening for the meaning."}
              submitLabel="Try the seal"
              onGraded={(view) => grade(view, link.verse.id)}
            />
          )}
          {link.puzzle.kind === "reference-match" && (
            <ReferenceMatch
              cards={link.puzzle.cards}
              references={link.puzzle.references}
              verses={catalog}
              onGraded={(view) => grade(view, link.verse.id)}
            />
          )}
          {link.puzzle.kind === "answer" && (
            <Recall
              verse={link.verse}
              initialPeeked={link.peeked}
              offerScaffold={false}
              help={link.verse.script ? hardHelp : "The question is cut above the door. Speak the answer in the old words or in your own. Meaning opens it."}
              submitLabel="Try the seal"
              onGraded={(view) => grade(view, link.verse.id)}
            />
          )}
          {link.puzzle.kind === "boss" && (
            <BossDoor
              verses={link.puzzle.verses}
              initialPeeked={link.peeked}
              onSeal={(verseId, view) => onAttempt(verseId, view.tier, view.peeked)}
              onOpen={(tier) => {
                onOpen(tier, link.peeked);
                onAdvance();
              }}
            />
          )}
          {link.solved && (
            <button type="button" className="btn btn-gold" onClick={onAdvance}>
              {link.role === "boss" ? t("door.daylight") : fill(t("door.enter"), { room: destination?.name ?? t("map.nextRoom") })}
            </button>
          )}
        </section>
      </div>
    </div>
  );

  function grade(view: FeedbackView, verseId: string) {
    onAttempt(verseId, view.tier, view.peeked);
    if (view.opensDoor) onOpen(view.tier, view.peeked);
  }
}
