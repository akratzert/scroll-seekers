import { atlas } from "../data/atlas.ts";
import { masteryLabel, type Progress } from "../game/mastery.ts";
import type { Verse } from "../scoring/types.ts";

type Props = {
  verses: Verse[];
  progress: Progress;
  onPractice: (verseId: string) => void;
  onBack: () => void;
};

export function ProgressScreen({ verses, progress, onPractice, onBack }: Props) {
  const practiced = verses.filter((verse) => progress.verses[verse.id]?.attempts).length;

  return (
    <div className="progress-screen">
      <div className="screen-top">
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          Back
        </button>
      </div>
      <p className="kicker">Your shelf</p>
      <h1>Verses in the lamp</h1>
      <p className="lede">
        {practiced === 0
          ? "No verses practiced yet. An expedition will light the shelf. Mastery is kept per verse, and it follows you on every road."
          : `${practiced} of ${verses.length} verses have been practiced. The same mastery is used on The Long Road and in The Shrines.`}
      </p>
      {atlas.sections.map((section) => {
        const sectionVerses = verses.filter((verse) => verse.section === section.id);
        if (sectionVerses.length === 0) return null;
        const opened = sectionVerses.filter((verse) => (progress.verses[verse.id]?.successes ?? 0) > 0).length;
        return (
          <section key={section.id} className="options-section">
            <h2>
              {section.name} <span className="quiet">{opened} of {sectionVerses.length} opened</span>
            </h2>
            {section.books.map((book) => {
              const bookVerses = sectionVerses.filter((verse) => verse.bookId === book.id);
              if (bookVerses.length === 0) return null;
              return (
                <details key={book.id} className="shelf-book">
                  <summary>
                    {book.name}
                    <span className="quiet">
                      {bookVerses.filter((verse) => progress.verses[verse.id]?.attempts).length} of {bookVerses.length} practiced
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
                            <span className="mastery-label">{masteryLabel(record)}</span>
                          </div>
                          <p className="shelf-excerpt">{verse.text}</p>
                          <div
                            className="meter"
                            role="meter"
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={Math.round(mastery * 100)}
                            aria-label={`${verse.reference} mastery`}
                          >
                            <span style={{ width: `${Math.round(mastery * 100)}%` }} />
                          </div>
                          <button type="button" className="btn btn-ghost" onClick={() => onPractice(verse.id)}>
                            Practice from memory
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
