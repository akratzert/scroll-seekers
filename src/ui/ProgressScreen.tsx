import { masteryLabel, type Progress } from "../game/mastery.ts";
import type { Verse } from "../scoring/types.ts";

type Props = {
  verses: Verse[];
  progress: Progress;
  onPractice: (verseId: string) => void;
  onBack: () => void;
};

export function ProgressScreen({ verses, progress, onPractice, onBack }: Props) {
  const rows = verses.slice().sort((a, b) => {
    const left = progress.verses[a.id]?.mastery ?? -1;
    const right = progress.verses[b.id]?.mastery ?? -1;
    if (left !== right) return left - right;
    return a.reference.localeCompare(b.reference);
  });
  const practiced = rows.filter((verse) => progress.verses[verse.id]?.attempts).length;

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
          ? "No verses practiced yet. An expedition will light the shelf."
          : `${practiced} of ${rows.length} verses have been practiced. Weaker ones are asked more often, and with gentler doors.`}
      </p>
      <ul className="shelf">
        {rows.map((verse) => {
          const record = progress.verses[verse.id];
          const mastery = record?.mastery ?? 0;
          return (
            <li key={verse.id} className="shelf-card">
              <div className="shelf-head">
                <h2>{verse.reference}</h2>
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
              <p className="quiet">
                {record
                  ? `${record.attempts} attempts · ${record.successes} opened · ${record.perfects} pure`
                  : "Not practiced"}
                {record?.lastTier ? ` · last result ${record.lastTier}` : ""}
              </p>
              <button type="button" className="btn btn-ghost" onClick={() => onPractice(verse.id)}>
                Practice from memory
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
