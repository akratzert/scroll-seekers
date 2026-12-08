import { awardScript, earnedCount, relicName, type Awards } from "../game/awards.ts";
import { useI18n } from "../i18n/context.tsx";
import { fill, type MessageKey } from "../i18n/messages.ts";

const BADGE_KEY: Record<string, MessageKey> = {
  "first-line": "badge.first",
  "lines-10": "badge.ten",
  "lines-50": "badge.fifty",
  "lines-100": "badge.hundred",
  "streak-3": "badge.streak3",
  "streak-7": "badge.streak7",
  "hard-original": "badge.original",
  "hard-latin": "badge.latin",
};

function badgeName(id: string, t: (key: MessageKey) => string): string {
  const key = BADGE_KEY[id];
  return key ? t(key) : id.replaceAll("-", " ");
}
import type { Verse } from "../scoring/types.ts";

type Props = {
  items: Verse[];
  awards: Awards;
  onBack: () => void;
};

export function RelicHall({ items, awards, onBack }: Props) {
  const { t } = useI18n();
  const byId = new Map(items.map((item) => [item.id, item]));
  const relics = Object.entries(awards.relics).filter(([, relic]) => relic.earned);
  return (
    <div className="road-screen" data-screen="relics">
      <div className="screen-top">
        <button type="button" className="btn btn-ghost" onClick={onBack}>{t("common.back")}</button>
        <p className="seed-chip">{fill(t("relics.kept"), { n: String(earnedCount(awards)) })}</p>
      </div>
      <p className="kicker">{t("relics.kicker")}</p>
      <h1>{t("relics.title")}</h1>
      <p className="lede">{t("relics.lede")}</p>
      {awards.badges.length > 0 && (
        <p className="tag-row">
          {awards.badges.map((badge) => (
            <span key={badge} className="tag">{badgeName(badge, t)}</span>
          ))}
        </p>
      )}
      {awards.trophies.length > 0 && (
        <section>
          <h2>{t("relics.roads")}</h2>
          <ul className="collection-grid">
            {awards.trophies.map((trophy) => (
              <li key={trophy} className="collection-card">
                <strong>{trophy.replace(":", " · ")}</strong>
                <span className="quiet">{t("relics.roadDone")}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {relics.length === 0 ? (
        <p>{t("relics.empty")}</p>
      ) : (
        <ul className="collection-grid">
          {relics.map(([id, relic]) => {
            const item = byId.get(id.replace(/#(original|latin)$/, ""));
            const name = item ? relicName(item.reference, item.collection, awardScript(id)) : id;
            return (
              <li key={id} className={relic.dimmed ? "collection-card is-dim" : "collection-card"}>
                <strong>{name}</strong>
                <span className="quiet">{relic.dimmed ? t("relics.dimmed") : fill(t("relics.recalls"), { n: String(relic.occasions.length) })}</span>
                {item && <span className="shelf-excerpt">{item.text.slice(0, 140)}</span>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
