import { atlas } from "../data/atlas.ts";
import { masteryLabel, type Progress, type VerseRecord } from "../game/mastery.ts";
import type { Verse } from "../scoring/types.ts";
import { useI18n } from "../i18n/context.tsx";
import { fill, type MessageKey } from "../i18n/messages.ts";
import { placeName } from "../i18n/names.ts";

type Props = {
  verses: Verse[];
  progress: Progress;
  onPractice: (verseId: string) => void;
  onBack: () => void;
};

function masteryKey(record: VerseRecord | undefined): MessageKey {
  const label = masteryLabel(record);
  if (label === "Learning") return "mastery.learning";
  if (label === "Familiar") return "mastery.familiar";
  if (label === "Steady") return "mastery.steady";
  if (label === "Kept") return "mastery.kept";
  return "door.notYet";
}

export function ProgressScreen({ verses, progress, onPractice, onBack }: Props) {
  const { t, locale } = useI18n();
  const practiced = verses.filter((verse) => progress.verses[verse.id]?.attempts).length;

  return (
    <div className="progress-screen">
      <div className="screen-top">
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          {t("common.back")}
        </button>
      </div>
      <p className="kicker">{t("shelf.kicker")}</p>
      <h1>{t("shelf.title")}</h1>
      <p className="lede">
        {practiced === 0
          ? t("shelf.empty")
          : fill(t("shelf.some"), { practiced: String(practiced), total: String(verses.length) })}
      </p>
      {atlas.sections.map((section) => {
        const sectionVerses = verses.filter((verse) => verse.section === section.id);
        if (sectionVerses.length === 0) return null;
        const opened = sectionVerses.filter((verse) => (progress.verses[verse.id]?.successes ?? 0) > 0).length;
        return (
          <section key={section.id} className="options-section">
            <h2>
              {placeName(locale, "section", section.id, section.name)} <span className="quiet">{fill(t("shelf.opened"), { opened: String(opened), total: String(sectionVerses.length) })}</span>
            </h2>
            {section.books.map((book) => {
              const bookVerses = sectionVerses.filter((verse) => verse.bookId === book.id);
              if (bookVerses.length === 0) return null;
              return (
                <details key={book.id} className="shelf-book">
                  <summary>
                    {placeName(locale, "book", book.id, book.name)}
                    <span className="quiet">
                      {fill(t("shelf.practicedCount"), {
                        n: String(bookVerses.filter((verse) => progress.verses[verse.id]?.attempts).length),
                        total: String(bookVerses.length),
                      })}
                    </span>
                  </summary>
                  <ul className="shelf">
                    {bookVerses.map((verse) => {
                      const record = progress.verses[verse.id];
                      const mastery = record?.mastery ?? 0;
                      return (
                        <li key={verse.id} className="shelf-card">
                          <div className="shelf-head">
                            <h3>{verse.reference}</h3>
                            <span className="mastery-label">{t(masteryKey(record))}</span>
                          </div>
                          <p className="shelf-excerpt">{verse.text}</p>
                          <div
                            className="meter"
                            role="meter"
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={Math.round(mastery * 100)}
                            aria-label={fill(t("shelf.mastery"), { reference: verse.reference })}
                          >
                            <span style={{ width: `${Math.round(mastery * 100)}%` }} />
                          </div>
                          <button type="button" className="btn btn-ghost" onClick={() => onPractice(verse.id)}>
                            {t("shelf.practice")}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </details>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}
