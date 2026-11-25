import { useMemo, useState } from "react";
import { atlas } from "../data/atlas.ts";
import { selectionState, type Selection } from "../game/selection.ts";
import type { Verse } from "../scoring/types.ts";

type Props = {
  verses: Verse[];
  selection: Selection;
  onBack: () => void;
  onToggle: (verseId: string, on: boolean) => void;
  onToggleMany: (verseIds: string[], on: boolean) => void;
  onSelectAll: () => void;
};

export function OptionsScreen({ verses, selection, onBack, onToggle, onToggleMany, onSelectAll }: Props) {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<string | null>(null);
  const needle = query.trim().toLowerCase();
  const visible = useMemo(
    () =>
      verses.filter((verse) => {
        if (topic && !verse.topics.includes(topic)) return false;
        if (!needle) return true;
        const haystack = `${verse.reference} ${verse.book} ${verse.text} ${verse.topics.join(" ")}`.toLowerCase();
        return haystack.includes(needle);
      }),
    [verses, needle, topic],
  );
  const selectedCount = verses.filter((verse) => selectionState(selection, [verse.id]) === "all").length;
  const shrineName = new Map(atlas.shrines.map((shrine) => [shrine.id, shrine.name]));

  return (
    <div className="road-screen">
      <div className="screen-top">
        <button type="button" className="btn btn-ghost" onClick={onBack}>Back</button>
        <p className="seed-chip">{selectedCount} of {verses.length} selected</p>
      </div>
      <p className="kicker">Options</p>
      <h1>Verses on the road</h1>
      <p className="lede">
        Runs only draw from the verses you leave checked. A book, a region, or a shrine with none of its verses checked cannot be started.
      </p>
      <div className="puzzle-actions">
        <button type="button" className="btn btn-primary" onClick={onSelectAll}>Select all</button>
        <button type="button" className="btn btn-ghost" onClick={onSelectAll}>Reset to defaults</button>
      </div>
      <label className="recall-label" htmlFor="verse-search">Search</label>
      <input
        id="verse-search"
        className="search-input"
        value={query}
        placeholder="Reference, book, or a word from the verse"
        onChange={(event) => setQuery(event.target.value)}
      />
      <div className="topic-bar" aria-label="Topics">
        <button type="button" className={topic === null ? "chip is-on" : "chip"} onClick={() => setTopic(null)}>All topics</button>
        {atlas.shrines.map((shrine) => {
          const ids = verses.filter((verse) => verse.topics.includes(shrine.id)).map((verse) => verse.id);
          const state = selectionState(selection, ids);
          return (
            <span key={shrine.id} className="topic-pair">
              <button type="button" className={topic === shrine.id ? "chip is-on" : "chip"} onClick={() => setTopic(shrine.id)}>
                {shrine.subject}
              </button>
              <button
                type="button"
                className="mini"
                onClick={() => onToggleMany(ids, state !== "all")}
                aria-label={state === "all" ? `Deselect ${shrine.subject}` : `Select ${shrine.subject}`}
              >
                {state === "all" ? "All on" : state === "some" ? "Some" : "All off"}
              </button>
            </span>
          );
        })}
      </div>
      {atlas.sections.map((section) => {
        const sectionVerses = visible.filter((verse) => verse.section === section.id);
        if (sectionVerses.length === 0) return null;
        const sectionIds = verses.filter((verse) => verse.section === section.id).map((verse) => verse.id);
        const sectionState = selectionState(selection, sectionIds);
        return (
          <section key={section.id} className="options-section">
            <header className="options-head">
              <label>
                <input
                  type="checkbox"
                  checked={sectionState === "all"}
                  ref={(element) => {
                    if (element) element.indeterminate = sectionState === "some";
                  }}
                  onChange={() => onToggleMany(sectionIds, sectionState !== "all")}
                />
                <span>
                  <span className="kicker">{section.canon}</span>
                  <strong>{section.name}</strong>
                </span>
              </label>
            </header>
            {section.books.map((book) => {
              const bookVerses = sectionVerses.filter((verse) => verse.bookId === book.id);
              if (bookVerses.length === 0) return null;
              const bookIds = verses.filter((verse) => verse.bookId === book.id).map((verse) => verse.id);
              const bookState = selectionState(selection, bookIds);
              return (
                <div key={book.id} className="options-book">
                  <label className="options-head">
                    <input
                      type="checkbox"
                      checked={bookState === "all"}
                      ref={(element) => {
                        if (element) element.indeterminate = bookState === "some";
                      }}
                      onChange={() => onToggleMany(bookIds, bookState !== "all")}
                    />
                    <strong>{book.name}</strong>
                  </label>
                  <ul className="options-verses">
                    {bookVerses.map((verse) => {
                      const on = selectionState(selection, [verse.id]) === "all";
                      return (
                        <li key={verse.id}>
                          <label>
                            <input type="checkbox" checked={on} onChange={() => onToggle(verse.id, !on)} />
                            <span>
                              <strong>{verse.reference}</strong>
                              <span className="quiet">{verse.text}</span>
                              <span className="tag-row">
                                {verse.topics.map((id) => (
                                  <span key={id} className="tag">{shrineName.get(id) ?? id}</span>
                                ))}
                              </span>
                            </span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}
