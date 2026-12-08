import type { AwardEvent } from "../game/awards.ts";
import type { ScrollEntry } from "../game/scrolls.ts";
import { useI18n } from "../i18n/context.tsx";
import { fill, rarityLine } from "../i18n/messages.ts";
import { treasureCopy } from "../i18n/names.ts";
import type { TreasureDef } from "../game/treasures.ts";
import { ScrollGlyph, TreasureIcon } from "./TreasureIcon.tsx";

export type Notice =
  | { type: "award"; event: AwardEvent }
  | { type: "treasure"; treasure: TreasureDef }
  | { type: "scroll"; scroll: ScrollEntry; where: string };

type Props = {
  notice: Notice;
  onClose: () => void;
};

export function FindOverlay({ notice, onClose }: Props) {
  const { t } = useI18n();
  const rarity = notice.type === "treasure" ? notice.treasure.rarity : null;
  return (
    <div className="find-shade" role="presentation">
      <div
        className={rarity ? `find-card rarity-frame rarity-${rarity}` : "find-card"}
        role="dialog"
        aria-modal="true"
        aria-labelledby="find-title"
      >
        {notice.type === "award" && <AwardBody event={notice.event} />}
        {notice.type === "treasure" && <TreasureBody treasure={notice.treasure} />}
        {notice.type === "scroll" && <ScrollBody scroll={notice.scroll} where={notice.where} />}
        <button type="button" className="btn btn-primary" onClick={onClose}>
          {t("find.carry")}
        </button>
      </div>
    </div>
  );
}

function AwardBody({ event }: { event: AwardEvent }) {
  const { t } = useI18n();
  const title =
    event.kind === "relic"
      ? t("find.relicTitle")
      : event.kind === "restored"
        ? t("find.restoredTitle")
        : event.kind === "dimmed"
          ? t("find.dimmedTitle")
          : event.kind === "trophy"
            ? t("find.trophyTitle")
            : t("find.badgeTitle");
  return (
    <>
      <p className="kicker">{t("find.relicKicker")}</p>
      <h2 id="find-title">{title}</h2>
      <p className="find-name">{event.name}</p>
      {event.kind === "relic" && <p>{t("find.relicBody")}</p>}
      {event.kind === "restored" && <p>{t("find.restoredBody")}</p>}
      {event.kind === "dimmed" && <p>{t("find.dimmedBody")}</p>}
      {event.kind === "trophy" && <p>{t("find.trophyBody")}</p>}
      {event.kind === "badge" && <p>{t("find.badgeBody")}</p>}
    </>
  );
}

function TreasureBody({ treasure }: { treasure: TreasureDef }) {
  const { locale } = useI18n();
  const copy = treasureCopy(locale, treasure.id, { name: treasure.name, note: treasure.note });
  return (
    <>
      <p className={`find-announce rarity-label rarity-${treasure.rarity}`}>{rarityLine(locale, treasure.rarity)}</p>
      <TreasureIcon id={treasure.id} />
      <h2 id="find-title">{copy.name}</h2>
      <p>{copy.note}</p>
      <figure className="kjv-block">
        <figcaption>{treasure.reference}</figcaption>
        <blockquote>{treasure.quote}</blockquote>
      </figure>
    </>
  );
}

function ScrollBody({ scroll, where }: { scroll: ScrollEntry; where: string }) {
  const { t } = useI18n();
  return (
    <>
      <p className="kicker">{t("find.scrollKicker")}</p>
      <ScrollGlyph open />
      <h2 id="find-title">{scroll.title}</h2>
      <p className="quiet">{where}</p>
      <p>{scroll.note}</p>
      <p className="quiet">{scroll.reference}</p>
      <p className="source-line">{fill(t("find.sources"), { sources: scroll.sources })}</p>
    </>
  );
}
