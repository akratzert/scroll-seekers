import { useState } from "react";
import { charterAtlas, charterSection } from "../data/charter.ts";
import { charterGate } from "../game/access.ts";
import type { Progress } from "../game/mastery.ts";
import { masteryLabel, type VerseRecord } from "../game/mastery.ts";
import type { Selection } from "../game/selection.ts";
import type { MessageKey } from "../i18n/messages.ts";
import type { Verse } from "../scoring/types.ts";
import type { ExpeditionScope } from "../game/types.ts";
import { useI18n } from "../i18n/context.tsx";
import { placeName } from "../i18n/names.ts";
import { verseInEnglish } from "../i18n/present.ts";
import { useEscape } from "./useEscape.ts";

function masteryKey(record: VerseRecord | undefined): MessageKey {
  const label = masteryLabel(record);
  if (label === "Learning") return "mastery.learning";
  if (label === "Familiar") return "mastery.familiar";
  if (label === "Steady") return "mastery.steady";
  if (label === "Kept") return "mastery.kept";
  return "door.notYet";
}

type Props = {
  items: Verse[];
  progress: Progress;
  selection: Selection;
  fullVersion: boolean;
  onBack: () => void;
  onUpgrade: () => void;
  onStart: (pool: Verse[], scope: ExpeditionScope, seed?: string) => void;
};

export function CharterScreen({ items, progress, selection, fullVersion, onBack, onUpgrade, onStart }: Props) {
  const [sectionId, setSectionId] = useState<string | null>(null);
  const [seed, setSeed] = useState("");
  const picked = sectionId ? charterSection(sectionId) : undefined;
  const members = picked ? items.filter((item) => item.section === picked.section.id && !item.portion) : [];
  const gate = picked ? charterGate(members, selection, fullVersion) : undefined;
  const { t, locale } = useI18n();
  const showEnglishNote = locale !== "en" && items.some((item) => verseInEnglish(item, locale));
  useEscape(() => {
    if (sectionId) setSectionId(null);
    else onBack();
  });
  return (
    <div className="road-screen" data-screen="charter">
      <div className="screen-top">
        <button type="button" className="btn btn-ghost" onClick={onBack}>{t("common.roads")}</button>
      </div>
      <p className="kicker">{charterAtlas.mode.kicker}</p>
      <h1>{placeName(locale, "mode", "charter", charterAtlas.mode.name)}</h1>
      <p className="lede">{charterAtlas.mode.blurb}</p>
      {showEnglishNote && <p className="pack-note">{t("charter.note")}</p>}
      {charterAtlas.documents.map((document) => (
        <section key={document.id}>
          <h2>{document.name}</h2>
          <p className="quiet">{document.work}. {document.blurb}</p>
          <ul className="book-path">
            {document.sections.map((section) => {
              const sectionMembers = items.filter((item) => item.section === section.id && !item.portion);
              const sectionGate = charterGate(sectionMembers, selection, fullVersion);
              const opened = sectionMembers.filter((item) => (progress.verses[item.id]?.successes ?? 0) > 0).length;
              return (
                <li key={section.id}>
                  <button
                    type="button"
                    className={sectionGate.gate === "open" ? "book-stop" : "book-stop is-locked"}
                    onClick={() => (sectionGate.gate === "locked" ? onUpgrade() : setSectionId(section.id))}
                    disabled={sectionGate.gate === "unavailable"}
                  >
                    <strong>{section.name}</strong>
                    <span className="quiet">
                      {sectionGate.gate === "locked"
                        ? t("options.unlock")
                        : sectionGate.gate === "unavailable"
                          ? t("lock.none")
                          : `${opened} of ${sectionMembers.length} opened`}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {picked && gate && (
        <section className="panel" data-screen="charter-path">
          <h2>{picked.document.name}</h2>
          <p>{picked.section.name}. {picked.section.blurb}</p>
          <ol className="verse-path">
            {members.map((item, index) => (
              <li key={item.id} className="verse-stop">
                <span className="atlas-index">{index + 1}</span>
                <span>
                  <strong>{item.reference}</strong>
                  <span className="quiet">{t(masteryKey(progress.verses[item.id]))}</span>
                  <span className="shelf-excerpt">{item.prompt}</span>
                </span>
              </li>
            ))}
          </ol>
          {gate.gate === "open" ? (
            <form
              className="seed-form"
              onSubmit={(event) => {
                event.preventDefault();
                const withPortion = items.filter((item) => item.section === picked.section.id && item.portion);
                onStart([...gate.pool, ...withPortion], {
                  mode: "charter",
                  title: picked.document.name,
                  detail: picked.section.blurb,
                  sectionId: picked.section.id,
                  bookId: picked.document.id,
                }, seed);
              }}
            >
              <label htmlFor="charter-seed">{t("seed.blank")}</label>
              <div className="seed-row">
                <input id="charter-seed" value={seed} onChange={(event) => setSeed(event.target.value)} placeholder={t("seed.optional")} />
                <button type="submit" className="btn btn-primary">{t("common.beginPath")}</button>
              </div>
            </form>
          ) : (
            <p className="pack-note">{gate.gate === "locked" ? t("options.unlock") : t("lock.none")}</p>
          )}
          {gate.gate === "locked" && (
            <button type="button" className="btn btn-primary" onClick={onUpgrade}>{t("options.unlock")}</button>
          )}
        </section>
      )}
    </div>
  );
}
