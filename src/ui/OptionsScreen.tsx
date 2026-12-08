import { useMemo, useState } from "react";
import { atlas, atlasStops } from "../data/atlas.ts";
import { useI18n } from "../i18n/context.tsx";
import { LOCALE_CHOICES, type Locale } from "../i18n/detect.ts";
import type { HardMode } from "../game/settings.ts";
import { fill } from "../i18n/messages.ts";
import { placeName } from "../i18n/names.ts";
import { charterAtlas } from "../data/charter.ts";
import { isEntitled } from "../game/access.ts";
import { selectionState, type Selection } from "../game/selection.ts";
import type { Verse } from "../scoring/types.ts";

type Props = {
  verses: Verse[];
  charter: Verse[];
  selection: Selection;
  fullVersion: boolean;
  showDeuterocanon: boolean;
  hardMode: HardMode;
  onHardMode: (mode: HardMode) => void;
  onBack: () => void;
  onToggle: (verseId: string, on: boolean) => void;
  onToggleMany: (verseIds: string[], on: boolean) => void;
  onSelectAll: () => void;
  onShowDeuterocanon: (on: boolean) => void;
  onUpgrade: () => void;
};

export function OptionsScreen({ verses, charter, selection, fullVersion, showDeuterocanon, hardMode, onBack, onToggle, onToggleMany, onSelectAll, onShowDeuterocanon, onHardMode, onUpgrade }: Props) {
  const { t, locale, setLocale } = useI18n();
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
  const editableIds = (ids: string[], source: Verse[]) =>
    ids.filter((id) => {
      const verse = source.find((item) => item.id === id);
      return verse ? isEntitled(verse, fullVersion) : false;
    });

  return (
    <div className="road-screen" data-screen="options">
      <div className="screen-top">
        <button type="button" className="btn btn-ghost" onClick={onBack}>{t("options.back")}</button>
        <p className="seed-chip">{fill(t("options.selected"), { n: String(selectedCount), total: String(verses.length) })}</p>
      </div>
      <p className="kicker">{t("options.kicker")}</p>
      <h1>{t("options.title")}</h1>
      <label className="options-head options-control" htmlFor="language">
        <strong>{t("options.language")}</strong>
        <select
          id="language"
          value={locale}
          onChange={(event) => setLocale(event.target.value as Locale)}
        >
          {LOCALE_CHOICES.map((choice) => (
            <option key={choice.id} value={choice.id}>{choice.name}</option>
          ))}
        </select>
      </label>
      <label className="options-head options-control" htmlFor="hard-mode">
        <strong>{t("options.hard")}</strong>
        <select
          id="hard-mode"
          value={hardMode}
          onChange={(event) => onHardMode(event.target.value as HardMode)}
        >
          <option value="off">{t("options.hardOff")}</option>
          <option value="original">{t("options.hardOriginal")}</option>
          <option value="latin">{t("options.hardLatin")}</option>
        </select>
        <span className="quiet">{t("options.hardNote")}</span>
      </label>
      <p className="lede">{t("options.lede")}</p>
      <label className="options-head">
        <input
          type="checkbox"
          checked={showDeuterocanon}
          onChange={() => onShowDeuterocanon(!showDeuterocanon)}
        />
        <span>
          <strong>{t("options.deut")}</strong>
          <span className="quiet">{t("options.deutNote")}</span>
        </span>
      </label>
      {!fullVersion && (
        <button type="button" className="btn btn-ghost" onClick={onUpgrade}>{t("options.unlock")}</button>
      )}
      <div className="puzzle-actions">
        <button type="button" className="btn btn-primary" onClick={onSelectAll}>{t("options.selectAll")}</button>
        <button type="button" className="btn btn-ghost" onClick={onSelectAll}>{t("options.reset")}</button>
      </div>
      <label className="recall-label" htmlFor="verse-search">{t("options.search")}</label>
      <input
        id="verse-search"
        className="search-input"
        value={query}
        placeholder={t("options.searchPlaceholder")}
        onChange={(event) => setQuery(event.target.value)}
      />
      <div className="topic-bar" aria-label={t("options.topics")}>
        <button type="button" className={topic === null ? "chip is-on" : "chip"} onClick={() => setTopic(null)}>{t("options.allTopics")}</button>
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
                onClick={() => {
                  const editable = editableIds(ids, verses);
                  if (editable.length === 0) return;
                  onToggleMany(editable, state !== "all");
                }}
                aria-label={fill(t(state === "all" ? "options.deselect" : "options.select"), { name: shrine.subject })}
              >
                {state === "all" ? t("options.allOn") : state === "some" ? t("options.some") : t("options.allOff")}
              </button>
            </span>
          );
        })}
      </div>
      {atlasStops(showDeuterocanon).map((section) => {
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
                  onChange={() => {
                    const editable = editableIds(sectionIds, verses);
                    if (editable.length) onToggleMany(editable, sectionState !== "all");
                  }}
                  disabled={editableIds(sectionIds, verses).length === 0}
                />
                <span>
                  <span className="kicker">{section.canon}</span>
                  <strong>{placeName(locale, "section", section.id, section.name)}</strong>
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
                      onChange={() => {
                        const editable = editableIds(bookIds, verses);
                        if (editable.length) onToggleMany(editable, bookState !== "all");
                      }}
                      disabled={editableIds(bookIds, verses).length === 0}
                    />
                    <strong>{placeName(locale, "book", book.id, book.name)}</strong>
                  </label>
                  <ul className="options-verses">
                    {bookVerses.map((verse) => {
                      const on = selectionState(selection, [verse.id]) === "all";
                      const locked = !isEntitled(verse, fullVersion);
                      return (
                        <li key={verse.id}>
                          <label>
                            <input type="checkbox" checked={on} disabled={locked} onChange={() => !locked && onToggle(verse.id, !on)} />
                            <span>
                              <strong>{verse.reference}</strong>
                              {locked && <span className="tag">{t("options.fullTag")}</span>}
                              <span className="quiet">{verse.prompt ?? verse.text}</span>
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
      <section className="options-section">
        <header className="options-head">
          <span>
            <span className="kicker">{charterAtlas.mode.kicker}</span>
            <strong>{charterAtlas.mode.name}</strong>
          </span>
        </header>
        {charterAtlas.documents.map((document) => {
          const docVerses = charter.filter((item) => item.bookId === document.id && !item.portion);
          return (
            <div key={document.id} className="options-book">
              <p><strong>{document.name}</strong> <span className="quiet">{document.work}</span></p>
              {document.sections.map((section) => {
                const sectionVerses = docVerses.filter((item) => item.section === section.id);
                if (sectionVerses.length === 0) return null;
                return (
                  <div key={section.id}>
                    <p className="quiet">{section.name}</p>
                    <ul className="options-verses">
                      {sectionVerses.slice(0, 4).map((verse) => {
                        const on = selectionState(selection, [verse.id]) === "all";
                        const locked = !isEntitled(verse, fullVersion);
                        return (
                          <li key={verse.id}>
                            <label>
                              <input type="checkbox" checked={on} disabled={locked} onChange={() => !locked && onToggle(verse.id, !on)} />
                              <span>
                                <strong>{verse.reference}</strong>
                                {locked && <span className="tag">{t("options.fullTag")}</span>}
                                <span className="quiet">{verse.prompt}</span>
                              </span>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                    {sectionVerses.length > 4 && (
                      <button
                        type="button"
                        className="mini"
                        disabled={!fullVersion}
                        onClick={() => onToggleMany(sectionVerses.map((verse) => verse.id), selectionState(selection, sectionVerses.map((verse) => verse.id)) !== "all")}
                      >
                        {section.name}: {sectionVerses.length} lines
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </section>
    </div>
  );
}
