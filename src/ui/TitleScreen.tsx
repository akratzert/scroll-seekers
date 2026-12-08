import { useRef, useState } from "react";
import { useI18n } from "../i18n/context.tsx";
import { fill } from "../i18n/messages.ts";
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
          <h2>{t("title.begin")}</h2>
          <p>{t("title.rooms")}</p>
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
            <label htmlFor="seed">{t("title.seed")}</label>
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
                {t("title.enter")}
              </button>
            </div>
          </form>
        </section>
        <section className="panel">
          <h2>{t("title.how")}</h2>
          <p>{t("title.howBody")}</p>
          <p>{t("title.after")}</p>
          <button type="button" className="btn btn-ghost" onClick={() => dialog.current?.showModal()}>
            {t("title.rule")}
          </button>
          <p className="quiet">
            {fill(t("title.count"), { selected: String(selectedCount), total: String(verseCount), practiced: String(practiced) })}
            {progress.doorsOpened > 0 ? ` ${fill(t("title.doors"), { n: String(progress.doorsOpened) })}` : ""}
          </p>
          <button type="button" className="btn btn-ghost" onClick={onProgress}>
            {t("title.shelf")}
          </button>
          <button type="button" className="btn btn-ghost" onClick={onProfile}>
            {t("title.profile")}
          </button>
          <button type="button" className="btn btn-ghost" onClick={onRelics}>
            {t("title.relics")}
          </button>
          {packNote && <p className="pack-note">{packNote}</p>}
        </section>
      </div>
      <footer className="site-footer">{t("title.footer")}</footer>
      </div>
      <dialog ref={dialog} className="rules-dialog">
        <h2>{t("title.rulesTitle")}</h2>
        <p>{t("rules.ideas")}</p>
        <p>{t("rules.missing")}</p>
        <p>{t("rules.puzzles")}</p>
        <p>{t("rules.stored")}</p>
        <p>{t("rules.hard")}</p>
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
            {t("title.rulesBack")}
          </button>
        </form>
      </dialog>
    </div>
  );
}
