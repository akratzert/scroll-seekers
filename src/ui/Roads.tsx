import { useState } from "react";
import { atlas, atlasStops, findBook, findSection, shrineById } from "../data/atlas.ts";
import { charterAtlas } from "../data/charter.ts";
import { bibleGate, shrineGate } from "../game/access.ts";
import type { Progress } from "../game/mastery.ts";
import { masteryLabel, type VerseRecord } from "../game/mastery.ts";
import {
  selectionState,
  type Selection,
} from "../game/selection.ts";
import { displayWords } from "../scoring/normalize.ts";
import type { Verse } from "../scoring/types.ts";
import type { ExpeditionScope } from "../game/types.ts";
import { useI18n } from "../i18n/context.tsx";
import { fill, type MessageKey } from "../i18n/messages.ts";
import { placeName } from "../i18n/names.ts";
import { useEscape } from "./useEscape.ts";

function masteryKey(record: VerseRecord | undefined): MessageKey {
  const label = masteryLabel(record);
  if (label === "Learning") return "mastery.learning";
  if (label === "Familiar") return "mastery.familiar";
  if (label === "Steady") return "mastery.steady";
  if (label === "Kept") return "mastery.kept";
  return "door.notYet";
}

type RoadProps = {
  verses: Verse[];
  progress: Progress;
  selection: Selection;
  fullVersion: boolean;
  showDeuterocanon: boolean;
  onTitle: () => void;
  onOptions: () => void;
  onUpgrade: () => void;
};

function tally(verses: Verse[], progress: Progress) {
  const opened = verses.filter((verse) => (progress.verses[verse.id]?.successes ?? 0) > 0).length;
  const average = verses.length
    ? verses.reduce((sum, verse) => sum + (progress.verses[verse.id]?.mastery ?? 0), 0) / verses.length
    : 0;
  return { total: verses.length, opened, average };
}

function Meter({ value }: { value: number }) {
  return (
    <div className="meter" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)}>
      <span style={{ width: `${Math.round(value * 100)}%` }} />
    </div>
  );
}

export function ModeScreen({ onRoad, onShrines, onCharter, onWander, onTitle, onOptions, selectedCount, total, fullVersion }: {
  onRoad: () => void;
  onShrines: () => void;
  onCharter: () => void;
  onWander: () => void;
  onTitle: () => void;
  onOptions: () => void;
  selectedCount: number;
  total: number;
  fullVersion: boolean;
}) {
  const { t, locale } = useI18n();
  return (
    <div className="road-screen">
      <div className="screen-top">
        <button type="button" className="btn btn-ghost" onClick={onTitle}>{t("common.gatehouse")}</button>
        <button type="button" className="btn btn-ghost" onClick={onOptions}>{t("common.options")}</button>
      </div>
      <p className="kicker">{t("modes.kicker")}</p>
      <h1>{t("modes.title")}</h1>
      <p className="lede">
        {fill(t("modes.selected"), { selected: String(selectedCount), total: String(total) })}
      </p>
      <div className="mode-grid">
        <button type="button" className="mode-card" onClick={onRoad}>
          <p className="kicker">{atlas.road.kicker}</p>
          <h2>{placeName(locale, "mode", atlas.road.id, atlas.road.name)}</h2>
          <p>{atlas.road.blurb}</p>
        </button>
        <button type="button" className="mode-card" onClick={onShrines}>
          <p className="kicker">{atlas.shrinesMode.kicker}</p>
          <h2>{placeName(locale, "mode", "shrines", atlas.shrinesMode.name)}</h2>
          <p>{atlas.shrinesMode.blurb}</p>
          {!fullVersion && <span className="quiet">{t("modes.full")}</span>}
        </button>
        <button type="button" className="mode-card" onClick={onCharter} data-screen="charter-card">
          <p className="kicker">{charterAtlas.mode.kicker}</p>
          <h2>{placeName(locale, "mode", "charter", charterAtlas.mode.name)}</h2>
          <p>{charterAtlas.mode.blurb}</p>
          {!fullVersion && <span className="quiet">{t("modes.full")}</span>}
        </button>
      </div>
      <button type="button" className="btn btn-ghost" onClick={onWander} disabled={selectedCount === 0}>
        {t("modes.wander")}
      </button>
      {selectedCount === 0 && <p className="pack-note">{t("lock.none")}</p>}
    </div>
  );
}

export function AtlasScreen({ verses, progress, selection, fullVersion, showDeuterocanon, onTitle, onOptions, onUpgrade, onSection, onModes }: RoadProps & {
  onSection: (id: string) => void;
  onModes: () => void;
}) {
  const { t, locale } = useI18n();
  return (
    <div className="road-screen">
      <div className="screen-top">
        <button type="button" className="btn btn-ghost" onClick={onModes}>{t("common.roads")}</button>
        <button type="button" className="btn btn-ghost" onClick={onOptions}>{t("common.options")}</button>
      </div>
      <p className="kicker">{atlas.road.kicker}</p>
      <h1>{placeName(locale, "mode", atlas.road.id, atlas.road.name)}</h1>
      <p className="lede">{atlas.road.blurb}</p>
      <ol className="atlas">
        {atlasStops(showDeuterocanon).map((section, index) => {
          const members = verses.filter((verse) => verse.section === section.id);
          const gate = bibleGate(members, selection, fullVersion);
          const stats = tally(gate.pool, progress);
          return (
            <li key={section.id}>
              <button
                type="button"
                className={gate.gate === "open" ? "atlas-stop" : "atlas-stop is-locked"}
                style={{ borderColor: section.color }}
                data-region={section.id}
                onClick={() => (gate.gate === "locked" ? onUpgrade() : gate.gate === "open" && onSection(section.id))}
                disabled={gate.gate === "unavailable"}
              >
                <span className="atlas-index">{index + 1}</span>
                <span>
                  <span className="kicker">{section.canon}</span>
                  <strong>{placeName(locale, "section", section.id, section.name)}</strong>
                  {section.id === "deuterocanon" && locale !== "en" && (
                    <span className="quiet">{t("archive.note")}</span>
                  )}
                  <span className="quiet">
                    {gate.gate === "open"
                      ? `${stats.opened} of ${stats.total} opened · ${section.books.length} books`
                      : gate.gate === "locked"
                        ? t("options.unlock")
                        : t("lock.none")}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <button type="button" className="btn btn-ghost" onClick={onTitle}>{t("common.backGate")}</button>
    </div>
  );
}

export function SectionScreen({ verses, progress, selection, fullVersion, sectionId, onAtlas, onBook, onOptions, onUpgrade }: RoadProps & {
  sectionId: string;
  onAtlas: () => void;
  onBook: (id: string) => void;
}) {
  const { t, locale } = useI18n();
  const section = findSection(sectionId);
  if (!section) return null;
  return (
    <div className="road-screen">
      <div className="screen-top">
        <button type="button" className="btn btn-ghost" onClick={onAtlas}>{placeName(locale, "mode", "long-road", "The Long Road")}</button>
        <button type="button" className="btn btn-ghost" onClick={onOptions}>{t("common.options")}</button>
      </div>
      <p className="kicker">{section.canon}</p>
      <h1>{placeName(locale, "section", section.id, section.name)}</h1>
      <p className="lede">{section.blurb}</p>
      <ul className="book-path">
        {section.books.map((book) => {
          const members = verses.filter((verse) => verse.bookId === book.id);
          const gate = bibleGate(members, selection, fullVersion);
          const stats = tally(gate.pool, progress);
          return (
            <li key={book.id}>
              <button
                type="button"
                className={gate.gate === "open" ? "book-stop" : "book-stop is-locked"}
                disabled={gate.gate === "unavailable"}
                onClick={() => (gate.gate === "locked" ? onUpgrade() : onBook(book.id))}
              >
                <strong>{placeName(locale, "book", book.id, book.name)}</strong>
                <span className="quiet">
                  {gate.gate === "open"
                    ? `${stats.opened} of ${stats.total} verses opened`
                    : gate.gate === "locked"
                      ? t("options.unlock")
                      : t("lock.none")}
                </span>
                {gate.gate === "open" && <Meter value={stats.average} />}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function BookScreen({ verses, progress, selection, fullVersion, bookId, onSection, onStart, onOptions, onUpgrade }: RoadProps & {
  bookId: string;
  onSection: () => void;
  onStart: (pool: Verse[], scope: ExpeditionScope, seed?: string) => void;
}) {
  const { t, locale } = useI18n();
  const found = findBook(bookId);
  const [seed, setSeed] = useState("");
  if (!found) return null;
  const members = verses.filter((verse) => verse.bookId === bookId);
  const gate = bibleGate(members, selection, fullVersion);
  const pool = gate.pool;
  const open = gate.gate === "open";
  const stats = tally(pool, progress);
  return (
    <div className="road-screen">
      <div className="screen-top">
        <button type="button" className="btn btn-ghost" onClick={onSection}>{placeName(locale, "section", found.section.id, found.section.name)}</button>
        <button type="button" className="btn btn-ghost" onClick={onOptions}>{t("common.options")}</button>
      </div>
      <p className="kicker">{found.section.canon}</p>
      <h1>{placeName(locale, "book", found.book.id, found.book.name)}</h1>
      <p className="lede">
        {open
          ? `${pool.length} verses on this path. ${stats.opened} opened so far. A run draws only from the ones you left selected.`
          : gate.gate === "locked"
            ? t("options.unlock")
            : t("lock.none")}
      </p>
      <ol className="verse-path">
        {members.map((verse, index) => {
          const on = selectionState(selection, [verse.id]) === "all";
          const record = progress.verses[verse.id];
          return (
            <li key={verse.id} className={on ? "verse-stop" : "verse-stop is-off"}>
              <span className="atlas-index">{index + 1}</span>
              <span>
                <strong>{verse.reference}</strong>
                <span className="quiet">{on ? t(masteryKey(record)) : t("shelf.off")}</span>
                <span className="shelf-excerpt">{displayWords(verse.text).slice(0, 14).join(" ")}</span>
              </span>
            </li>
          );
        })}
      </ol>
      {open && (
        <form
          className="seed-form"
          onSubmit={(event) => {
            event.preventDefault();
            onStart(
              pool,
              {
                mode: "road",
                title: found.book.name,
                detail: `${found.section.name}. Verses from ${found.book.name} only.`,
                bookId: found.book.id,
                sectionId: found.section.id,
              },
              seed,
            );
          }}
        >
          <label htmlFor="book-seed">{t("seed.book")}</label>
          <div className="seed-row">
            <input id="book-seed" value={seed} onChange={(event) => setSeed(event.target.value)} placeholder={t("seed.optional")} />
            <button type="submit" className="btn btn-primary">{t("common.beginPath")}</button>
          </div>
        </form>
      )}
      {gate.gate === "locked" && (
        <button type="button" className="btn btn-primary" onClick={onUpgrade}>{t("options.unlock")}</button>
      )}
    </div>
  );
}

export function ShrinesScreen({ verses, progress, selection, fullVersion, onModes, onOptions, onStart, onUpgrade }: RoadProps & {
  onModes: () => void;
  onStart: (pool: Verse[], scope: ExpeditionScope, seed?: string) => void;
}) {
  const [seed, setSeed] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const shrine = picked ? shrineById(picked) : undefined;
  const members = shrine ? verses.filter((verse) => verse.topics.includes(shrine.id)) : [];
  const gate = shrine ? shrineGate(members, selection, fullVersion) : undefined;
  const pool = gate?.pool ?? [];
  const open = gate?.gate === "open";
  const { locale, t } = useI18n();
  useEscape(() => {
    if (picked) setPicked(null);
    else onModes();
  });
  return (
    <div className="road-screen">
      <div className="screen-top">
        <button type="button" className="btn btn-ghost" onClick={onModes}>{t("common.roads")}</button>
        <button type="button" className="btn btn-ghost" onClick={onOptions}>{t("common.options")}</button>
      </div>
      <p className="kicker">{atlas.shrinesMode.kicker}</p>
      <h1>{placeName(locale, "mode", "shrines", atlas.shrinesMode.name)}</h1>
      <p className="lede">{atlas.shrinesMode.blurb}</p>
      <ul className="shrine-grid">
        {atlas.shrines.map((item) => {
          const itemMembers = verses.filter((verse) => verse.topics.includes(item.id));
          const itemGate = shrineGate(itemMembers, selection, fullVersion);
          const stats = tally(itemGate.pool, progress);
          return (
            <li key={item.id}>
              <button
                type="button"
                className={itemGate.gate === "open" ? "shrine-card" : "shrine-card is-locked"}
                style={{ borderTopColor: item.color }}
                disabled={itemGate.gate === "unavailable"}
                onClick={() => (itemGate.gate === "locked" ? onUpgrade() : setPicked(item.id))}
              >
                <span className="kicker">{item.subject}</span>
                <strong>{placeName(locale, "shrine", item.id, item.name)}</strong>
                <span className="quiet">
                  {itemGate.gate === "open"
                    ? `${stats.opened} of ${stats.total} opened`
                    : itemGate.gate === "locked"
                      ? t("options.unlock")
                      : t("lock.none")}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {shrine && (
        <section className="panel">
          <h2>{placeName(locale, "shrine", shrine.id, shrine.name)}</h2>
          <p>{shrine.blurb}</p>
          {open ? (
            <form
              className="seed-form"
              onSubmit={(event) => {
                event.preventDefault();
                onStart(
                  pool,
                  {
                    mode: "shrine",
                    title: shrine.name,
                    detail: shrine.blurb,
                    topicId: shrine.id,
                  },
                  seed,
                );
              }}
            >
              <label htmlFor="shrine-seed">{t("seed.blank")}</label>
              <div className="seed-row">
                <input id="shrine-seed" value={seed} onChange={(event) => setSeed(event.target.value)} placeholder={t("seed.optional")} />
                <button type="submit" className="btn btn-primary">Enter {placeName(locale, "shrine", shrine.id, shrine.name)}</button>
              </div>
            </form>
          ) : (
            <p className="pack-note">{gate?.gate === "locked" ? t("options.unlock") : t("lock.none")}</p>
          )}
        </section>
      )}
    </div>
  );
}
