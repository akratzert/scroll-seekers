import { useState } from "react";
import { atlas, bookById, sectionById, shrineById } from "../data/atlas.ts";
import type { Progress } from "../game/mastery.ts";
import { masteryLabel } from "../game/mastery.ts";
import {
  pathIsAvailable,
  pathPool,
  selectionState,
  UNAVAILABLE_NOTE,
  type Selection,
} from "../game/selection.ts";
import { displayWords } from "../scoring/normalize.ts";
import type { Verse } from "../scoring/types.ts";
import type { ExpeditionScope } from "../game/types.ts";

type RoadProps = {
  verses: Verse[];
  progress: Progress;
  selection: Selection;
  onTitle: () => void;
  onOptions: () => void;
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

export function ModeScreen({ onRoad, onShrines, onWander, onTitle, onOptions, selectedCount, total }: {
  onRoad: () => void;
  onShrines: () => void;
  onWander: () => void;
  onTitle: () => void;
  onOptions: () => void;
  selectedCount: number;
  total: number;
}) {
  return (
    <div className="road-screen">
      <div className="screen-top">
        <button type="button" className="btn btn-ghost" onClick={onTitle}>Gatehouse</button>
        <button type="button" className="btn btn-ghost" onClick={onOptions}>Options</button>
      </div>
      <p className="kicker">Choose a road</p>
      <h1>Two ways through the ruins</h1>
      <p className="lede">
        {selectedCount} of {total} verses are on your list. Paths with none of their verses selected stay shut.
      </p>
      <div className="mode-grid">
        <button type="button" className="mode-card" onClick={onRoad}>
          <p className="kicker">{atlas.road.kicker}</p>
          <h2>{atlas.road.name}</h2>
          <p>{atlas.road.blurb}</p>
        </button>
        <button type="button" className="mode-card" onClick={onShrines}>
          <p className="kicker">{atlas.shrinesMode.kicker}</p>
          <h2>{atlas.shrinesMode.name}</h2>
          <p>{atlas.shrinesMode.blurb}</p>
        </button>
      </div>
      <button type="button" className="btn btn-ghost" onClick={onWander} disabled={selectedCount === 0}>
        Wander the whole library
      </button>
      {selectedCount === 0 && <p className="pack-note">{UNAVAILABLE_NOTE}</p>}
    </div>
  );
}

export function AtlasScreen({ verses, progress, selection, onTitle, onOptions, onSection, onModes }: RoadProps & {
  onSection: (id: string) => void;
  onModes: () => void;
}) {
  return (
    <div className="road-screen">
      <div className="screen-top">
        <button type="button" className="btn btn-ghost" onClick={onModes}>Roads</button>
        <button type="button" className="btn btn-ghost" onClick={onOptions}>Options</button>
      </div>
      <p className="kicker">{atlas.road.kicker}</p>
      <h1>{atlas.road.name}</h1>
      <p className="lede">{atlas.road.blurb}</p>
      <ol className="atlas">
        {atlas.sections.map((section, index) => {
          const members = verses.filter((verse) => verse.section === section.id);
          const pool = pathPool(selection, members);
          const open = pathIsAvailable(pool);
          const stats = tally(pool, progress);
          return (
            <li key={section.id}>
              <button
                type="button"
                className={open ? "atlas-stop" : "atlas-stop is-locked"}
                style={{ borderColor: section.color }}
                onClick={() => open && onSection(section.id)}
                disabled={!open}
              >
                <span className="atlas-index">{index + 1}</span>
                <span>
                  <span className="kicker">{section.canon}</span>
                  <strong>{section.name}</strong>
                  <span className="quiet">
                    {open
                      ? `${stats.opened} of ${stats.total} opened · ${section.books.length} books`
                      : UNAVAILABLE_NOTE}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <button type="button" className="btn btn-ghost" onClick={onTitle}>Back to the gate</button>
    </div>
  );
}

export function SectionScreen({ verses, progress, selection, sectionId, onAtlas, onBook, onOptions }: RoadProps & {
  sectionId: string;
  onAtlas: () => void;
  onBook: (id: string) => void;
}) {
  const section = sectionById(sectionId);
  if (!section) return null;
  return (
    <div className="road-screen">
      <div className="screen-top">
        <button type="button" className="btn btn-ghost" onClick={onAtlas}>The Long Road</button>
        <button type="button" className="btn btn-ghost" onClick={onOptions}>Options</button>
      </div>
      <p className="kicker">{section.canon}</p>
      <h1>{section.name}</h1>
      <p className="lede">{section.blurb}</p>
      <ul className="book-path">
        {section.books.map((book) => {
          const members = verses.filter((verse) => verse.bookId === book.id);
          const pool = pathPool(selection, members);
          const open = pathIsAvailable(pool);
          const stats = tally(pool, progress);
          return (
            <li key={book.id}>
              <button type="button" className={open ? "book-stop" : "book-stop is-locked"} disabled={!open} onClick={() => onBook(book.id)}>
                <strong>{book.name}</strong>
                <span className="quiet">
                  {open ? `${stats.opened} of ${stats.total} verses opened` : UNAVAILABLE_NOTE}
                </span>
                {open && <Meter value={stats.average} />}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function BookScreen({ verses, progress, selection, bookId, onSection, onStart, onOptions }: RoadProps & {
  bookId: string;
  onSection: () => void;
  onStart: (pool: Verse[], scope: ExpeditionScope, seed?: string) => void;
}) {
  const found = bookById(bookId);
  const [seed, setSeed] = useState("");
  if (!found) return null;
  const members = verses.filter((verse) => verse.bookId === bookId);
  const pool = pathPool(selection, members);
  const open = pathIsAvailable(pool);
  const stats = tally(pool, progress);
  return (
    <div className="road-screen">
      <div className="screen-top">
        <button type="button" className="btn btn-ghost" onClick={onSection}>{found.section.name}</button>
        <button type="button" className="btn btn-ghost" onClick={onOptions}>Options</button>
      </div>
      <p className="kicker">{found.section.canon}</p>
      <h1>{found.book.name}</h1>
      <p className="lede">
        {open
          ? `${pool.length} verses on this path. ${stats.opened} opened so far. A run draws only from the ones you left selected.`
          : UNAVAILABLE_NOTE}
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
                <span className="quiet">{on ? masteryLabel(record) : "Turned off in Options"}</span>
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
          <label htmlFor="book-seed">Seed for this book, or leave it blank</label>
          <div className="seed-row">
            <input id="book-seed" value={seed} onChange={(event) => setSeed(event.target.value)} placeholder="optional seed" />
            <button type="submit" className="btn btn-primary">Begin this path</button>
          </div>
        </form>
      )}
    </div>
  );
}

export function ShrinesScreen({ verses, progress, selection, onModes, onOptions, onStart }: RoadProps & {
  onModes: () => void;
  onStart: (pool: Verse[], scope: ExpeditionScope, seed?: string) => void;
}) {
  const [seed, setSeed] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const shrine = picked ? shrineById(picked) : undefined;
  const members = shrine ? verses.filter((verse) => verse.topics.includes(shrine.id)) : [];
  const pool = shrine ? pathPool(selection, members) : [];
  const open = shrine ? pathIsAvailable(pool) : false;
  return (
    <div className="road-screen">
      <div className="screen-top">
        <button type="button" className="btn btn-ghost" onClick={onModes}>Roads</button>
        <button type="button" className="btn btn-ghost" onClick={onOptions}>Options</button>
      </div>
      <p className="kicker">{atlas.shrinesMode.kicker}</p>
      <h1>{atlas.shrinesMode.name}</h1>
      <p className="lede">{atlas.shrinesMode.blurb}</p>
      <ul className="shrine-grid">
        {atlas.shrines.map((item) => {
          const itemMembers = verses.filter((verse) => verse.topics.includes(item.id));
          const itemPool = pathPool(selection, itemMembers);
          const available = pathIsAvailable(itemPool);
          const stats = tally(itemPool, progress);
          return (
            <li key={item.id}>
              <button
                type="button"
                className={available ? "shrine-card" : "shrine-card is-locked"}
                style={{ borderTopColor: item.color }}
                disabled={!available}
                onClick={() => setPicked(item.id)}
              >
                <span className="kicker">{item.subject}</span>
                <strong>{item.name}</strong>
                <span className="quiet">{available ? `${stats.opened} of ${stats.total} opened` : UNAVAILABLE_NOTE}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {shrine && (
        <section className="panel">
          <h2>{shrine.name}</h2>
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
              <label htmlFor="shrine-seed">Seed, or leave it blank</label>
              <div className="seed-row">
                <input id="shrine-seed" value={seed} onChange={(event) => setSeed(event.target.value)} placeholder="optional seed" />
                <button type="submit" className="btn btn-primary">Enter {shrine.name}</button>
              </div>
            </form>
          ) : (
            <p className="pack-note">{UNAVAILABLE_NOTE}</p>
          )}
        </section>
      )}
    </div>
  );
}
