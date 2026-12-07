import type { AwardEvent } from "../game/awards.ts";
import type { ScrollEntry } from "../game/scrolls.ts";
import { useI18n } from "../i18n/context.tsx";
import { rarityLine } from "../i18n/messages.ts";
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
          Carry it onward
        </button>
      </div>
    </div>
  );
}

function AwardBody({ event }: { event: AwardEvent }) {
  const title =
    event.kind === "relic"
      ? "A relic for the hall"
      : event.kind === "restored"
        ? "The lamp burns again"
        : event.kind === "dimmed"
          ? "The lamp burned low"
          : event.kind === "trophy"
            ? "A seal for the road"
            : "A mark on the journey";
  return (
    <>
      <p className="kicker">Relic hall</p>
      <h2 id="find-title">{title}</h2>
      <p className="find-name">{event.name}</p>
      {event.kind === "relic" && <p>You remembered this line cleanly, more than once, without a hint. It has a place now.</p>}
      {event.kind === "restored" && <p>A clean review lit it again. Nothing was thrown away.</p>}
      {event.kind === "dimmed" && <p>A cracked door was missed more than once. Review the line and the light returns.</p>}
      {event.kind === "trophy" && <p>Every line on that road has been opened at least once.</p>}
      {event.kind === "badge" && <p>A quiet mark for the distance you have walked.</p>}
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
  return (
    <>
      <p className="kicker">Archaeology scroll</p>
      <ScrollGlyph open />
      <h2 id="find-title">{scroll.title}</h2>
      <p className="quiet">{where}</p>
      <p>{scroll.note}</p>
      <p className="quiet">{scroll.reference}</p>
      <p className="source-line">Sources: {scroll.sources}</p>
    </>
  );
}
