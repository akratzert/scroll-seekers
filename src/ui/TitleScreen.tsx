import { useRef, useState } from "react";
import { useI18n } from "../i18n/context.tsx";
import type { Progress } from "../game/mastery.ts";
import type { Run } from "../game/types.ts";

type Props = {
  progress: Progress;
  run: Run | null;
  packNote: string | null;
  verseCount: number;
  onStart: (seed?: string) => void;
  onContinue: () => void;
  onProgress: () => void;
  onModes: () => void;
  onOptions: () => void;
  onProfile: () => void;
  onRelics: () => void;
  selectedCount: number;
};

export function TitleScreen({ progress, run, packNote, verseCount, selectedCount, onStart, onContinue, onProgress, onModes, onOptions, onProfile, onRelics }: Props) {
  const [seed, setSeed] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const { t } = useI18n();
  const practiced = Object.values(progress.verses).filter((record) => record.attempts > 0).length;

  const art = `${import.meta.env.BASE_URL}art/title-temple`;
  return (
    <div className="title-screen" data-screen="title">
      <picture className="title-hero-frame">
        <source srcSet={`${art}.webp`} type="image/webp" />
        <img className="title-hero" src={`${art}.jpg`} alt="" aria-hidden="true" fetchPriority="high" />
      </picture>
      <div className="title-scrim" aria-hidden="true" />
      <div className="title-foreground">
      <p className="kicker">{t("title.kicker")}</p>
      <h1>Scroll Seekers</h1>
      <p className="store-line">{t("title.store")}</p>
      <p className="tagline">{t("title.tagline")}</p>
      <div className="title-grid">
        <section className="panel">
          <h2>Begin</h2>
          <p>
            The rooms are different each time you enter. A seed lets you walk the same ruins again, as long as your
            verse shelf is the same.
          </p>
          <div className="puzzle-actions">
            <button type="button" className="btn btn-primary" onClick={onModes}>
              {t("title.choose")}
            </button>
            <button type="button" className="btn btn-ghost" onClick={onOptions}>
              {t("title.options")}
            </button>
            {run && (
              <button type="button" className="btn btn-gold" onClick={onContinue}>
                {run.completed ? t("title.review") : t("title.continue")}
              </button>
            )}
          </div>
          <form
            className="seed-form"
            onSubmit={(event) => {
              event.preventDefault();
              onStart(seed);
            }}
          >
            <label htmlFor="seed">Replay a seed</label>
            <div className="seed-row">
              <input
                id="seed"
                value={seed}
                onChange={(event) => setSeed(event.target.value)}
                placeholder="olive-lamp"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
              />
              <button type="submit" className="btn btn-ghost" disabled={selectedCount === 0}>
                Enter
              </button>
            </div>
          </form>
        </section>
        <section className="panel">
          <h2>How a door decides</h2>
          <p>
            Typed doors open when the meaning is intact. You may use today’s words. <em>You are</em> is the same as{" "}
            <em>thou art</em>. Leaving out a key idea keeps the door almost shut. Saying the opposite keeps it shut.
          </p>
          <p>After every try, the King James line is shown. The exact line earns a pure seal. It is a gift, not a rule.</p>
          <button type="button" className="btn btn-ghost" onClick={() => dialog.current?.showModal()}>
            Read the full rule
          </button>
          <p className="quiet">
            {selectedCount} of {verseCount} verses selected. {practiced} practiced.
            {progress.doorsOpened > 0 ? ` ${progress.doorsOpened} doors opened.` : ""}
          </p>
          <button type="button" className="btn btn-ghost" onClick={onProgress}>
            Verse shelf
          </button>
          <button type="button" className="btn btn-ghost" onClick={onProfile}>
            Profile
          </button>
          <button type="button" className="btn btn-ghost" onClick={onRelics}>
            Relic hall
          </button>
          {packNote && <p className="pack-note">{packNote}</p>}
        </section>
      </div>
      <footer className="site-footer">{t("title.footer")}</footer>
      </div>
      <dialog ref={dialog} className="rules-dialog">
        <h2>How the seals listen</h2>
        <p>
          Free answers — the first-letter doors, the sanctum, and practice — are judged by key ideas, not by a
          word-for-word match. Case, punctuation, and extra spaces do not matter. Contractions are expanded, so don’t
          is do not. Archaic words are read in modern ones: thou, thee, and ye are you; thy and thine are your; unto is
          to; loveth is loves.
        </p>
        <p>
          Each verse carries a handful of key ideas, with other ways of saying them. Small typos still count. If every
          idea is present, the door opens. If one is missing, the seal names it and you may try again. If an idea is
          reversed — shall perish, where the verse says shall not perish — the door stays shut.
        </p>
        <p>
          Word-order doors and fill-the-gap doors are puzzles of the carving itself. A gap accepts the King James word,
          its old or modern twin, or a close typo. Reference doors ask you to match a saying to its name.
        </p>
        <p>The King James text is never invented. It is read from the verse pack, and it is shown after you try.</p>
        <form method="dialog">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              const node = dialog.current;
              if (!node) return;
              if (typeof node.close === "function") node.close();
              else node.removeAttribute("open");
            }}
          >
            Back to the gate
          </button>
        </form>
      </dialog>
    </div>
  );
}
