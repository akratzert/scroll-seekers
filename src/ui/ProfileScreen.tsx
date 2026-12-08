import { useState } from "react";
import { earnedCount, type Awards } from "../game/awards.ts";
import type { Progress } from "../game/mastery.ts";
import { scrollCatalog, scrollPacks, type ScrollEntry, type ScrollState } from "../game/scrolls.ts";
import { treasureCatalog, type TreasureState } from "../game/treasures.ts";
import { useI18n } from "../i18n/context.tsx";
import { rarityTitle } from "../i18n/messages.ts";
import { treasureCopy } from "../i18n/names.ts";
import { ScrollGlyph, TreasureIcon } from "./TreasureIcon.tsx";
import { useEscape } from "./useEscape.ts";

type Props = {
  progress: Progress;
  awards: Awards;
  treasures: TreasureState;
  scrolls: ScrollState;
  onBack: () => void;
  onRelics: () => void;
};

export function ProfileScreen({ progress, awards, treasures, scrolls, onBack, onRelics }: Props) {
  const [reading, setReading] = useState<ScrollEntry | null>(null);
  const foundScrolls = new Set(scrolls.found);
  const treasureCount = Object.values(treasures.counts).reduce((sum, count) => sum + count, 0);
  const kinds = Object.keys(treasures.counts).length;
  const { locale, t } = useI18n();
  useEscape(() => {
    if (reading) setReading(null);
    else onBack();
  });
  return (
    <div className="road-screen" data-screen="profile">
      <div className="screen-top">
        <button type="button" className="btn btn-ghost" onClick={onBack}>{t("common.back")}</button>
        <button type="button" className="btn btn-ghost" onClick={onRelics}>{t("profile.relics")}</button>
      </div>
      <p className="kicker">{t("profile.kicker")}</p>
      <h1>{t("profile.title")}</h1>
      <ul className="stat-row">
        <li><strong>{earnedCount(awards)}</strong><span>{t("profile.lines")}</span></li>
        <li><strong>{earnedCount(awards)}</strong><span>{t("profile.relicCount")}</span></li>
        <li><strong>{progress.runsCompleted}</strong><span>{t("profile.runs")}</span></li>
        <li><strong>{awards.streak}</strong><span>{t("profile.streak")}</span></li>
      </ul>
      <section>
        <h2>{t("profile.treasures")}</h2>
        <p className="quiet">{kinds} kinds, {treasureCount} finds. The pearl, the blossom, the Jordan stone, and the jar of manna can be found only once.</p>
        <ul className="collection-grid">
          {treasureCatalog.map((treasure) => {
            const count = treasures.counts[treasure.id] ?? 0;
            const found = count > 0;
            const rarityLabel = rarityTitle(locale, treasure.rarity);
            const copy = treasureCopy(locale, treasure.id, { name: treasure.name, note: treasure.note });
            return (
              <li
                key={treasure.id}
                className={found ? `collection-card rarity-frame rarity-${treasure.rarity}` : "collection-card is-silhouette"}
                aria-label={found ? `${copy.name}, ${rarityLabel}` : t("profile.undiscovered")}
              >
                <TreasureIcon id={treasure.id} muted={!found} />
                {found ? (
                  <>
                    <strong>{copy.name}</strong>
                    <span className={`rarity-label rarity-${treasure.rarity}`}>{rarityLabel}{count > 1 ? ` · ${count}` : ""}</span>
                    <span className="shelf-excerpt">{treasure.reference}</span>
                  </>
                ) : (
                  <span className="quiet">{t("profile.buried")}</span>
                )}
              </li>
            );
          })}
        </ul>
      </section>
      <section data-screen="scroll-library">
        <h2>{t("profile.library")}</h2>
        <p className="quiet">{foundScrolls.size} of {scrollCatalog.length} field notes. A new one turns up about every few expeditions, and never twice.</p>
        {scrollPacks.map((pack) => (
          <div key={pack.id}>
            <h3>{pack.name}</h3>
            <ul className="collection-grid">
              {pack.scrolls.map((scroll) => {
                const found = foundScrolls.has(scroll.id);
                return (
                  <li key={scroll.id}>
                    <button
                      type="button"
                      className={found ? "collection-card" : "collection-card is-silhouette"}
                      disabled={!found}
                      onClick={() => found && setReading(scroll)}
                    >
                      <ScrollGlyph open={found} />
                      {found ? <strong>{scroll.title}</strong> : <span className="quiet">{t("profile.unread")}</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </section>
      {reading && (
        <article className="panel" data-screen="scroll-reader">
          <p className="kicker">{reading.reference}</p>
          <h2>{reading.title}</h2>
          <p>{reading.note}</p>
          <p className="source-line">Sources: {reading.sources}</p>
          <button type="button" className="btn btn-ghost" onClick={() => setReading(null)}>{t("profile.closeScroll")}</button>
        </article>
      )}
    </div>
  );
}
