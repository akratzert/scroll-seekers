import { awardScript, earnedCount, relicName, type Awards } from "../game/awards.ts";
import type { Verse } from "../scoring/types.ts";

type Props = {
  items: Verse[];
  awards: Awards;
  onBack: () => void;
};

export function RelicHall({ items, awards, onBack }: Props) {
  const byId = new Map(items.map((item) => [item.id, item]));
  const relics = Object.entries(awards.relics).filter(([, relic]) => relic.earned);
  return (
    <div className="road-screen" data-screen="relics">
      <div className="screen-top">
        <button type="button" className="btn btn-ghost" onClick={onBack}>Back</button>
        <p className="seed-chip">{earnedCount(awards)} kept</p>
      </div>
      <p className="kicker">Relic hall</p>
      <h1>Lamps and seals</h1>
      <p className="lede">
        A line earns a relic after a clean recall on a hard door, three different days or expeditions, or once mastery is already strong.
        If a review is missed twice, the lamp dims. It is not taken away.
      </p>
      {awards.badges.length > 0 && (
        <p className="tag-row">
          {awards.badges.map((badge) => (
            <span key={badge} className="tag">{badge.replaceAll("-", " ")}</span>
          ))}
        </p>
      )}
      {awards.trophies.length > 0 && (
        <section>
          <h2>Road seals</h2>
          <ul className="collection-grid">
            {awards.trophies.map((trophy) => (
              <li key={trophy} className="collection-card">
                <strong>{trophy.replace(":", " · ")}</strong>
                <span className="quiet">Every line on this road has been opened.</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {relics.length === 0 ? (
        <p>No relic yet. Speak a line cleanly, without a hint, and come back on another day.</p>
      ) : (
        <ul className="collection-grid">
          {relics.map(([id, relic]) => {
            const item = byId.get(id.replace(/#(original|latin)$/, ""));
            const name = item ? relicName(item.reference, item.collection, awardScript(id)) : id;
            return (
              <li key={id} className={relic.dimmed ? "collection-card is-dim" : "collection-card"}>
                <strong>{name}</strong>
                <span className="quiet">{relic.dimmed ? "Dimmed, waiting for review" : `${relic.occasions.length} clean recalls`}</span>
                {item && <span className="shelf-excerpt">{item.text.slice(0, 140)}</span>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
