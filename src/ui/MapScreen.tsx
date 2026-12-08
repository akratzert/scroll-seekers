import { useEffect, useState } from "react";
import type { DoorLink, Run } from "../game/types.ts";
import { fill } from "../i18n/messages.ts";
import { ClayLamp } from "./art.tsx";
import { useEscape } from "./useEscape.ts";
import { useI18n } from "../i18n/context.tsx";

type Props = {
  run: Run;
  onOpenLink: (linkId: string) => void;
  onWalk: (roomId: string) => void;
  onProgress: () => void;
  onTitle: () => void;
  onAbandon: () => void;
  onOptions: () => void;
};

export function MapScreen({ run, onOpenLink, onWalk, onProgress, onTitle, onAbandon, onOptions }: Props) {
  const { t } = useI18n();
  const [confirmLeave, setConfirmLeave] = useState(false);
  useEscape(() => {
    if (confirmLeave) setConfirmLeave(false);
    else onTitle();
  });
  useEffect(() => {
    const current = document.querySelector(".map-room.is-current");
    if (typeof current?.scrollIntoView === "function") {
      current.scrollIntoView({ inline: "center", block: "nearest" });
    }
  }, [run.position, run.seed]);
  const here = run.rooms.find((room) => room.id === run.position) ?? run.rooms[0]!;
  const outgoing = run.links.filter((link) => link.from === run.position);

  function incoming(roomId: string): DoorLink | undefined {
    return run.links.find((link) => link.to === roomId);
  }

  function onRoom(roomId: string) {
    const door = incoming(roomId);
    if (door && !door.solved && run.visited.includes(door.from)) {
      onOpenLink(door.id);
      return;
    }
    if (run.visited.includes(roomId)) onWalk(roomId);
  }

  return (
    <div className="map-screen">
      <div className="screen-top">
        <button type="button" className="btn btn-ghost" onClick={onTitle}>
          Gatehouse
        </button>
        <p className="seed-chip">{run.scope ? `${run.scope.title} · ${run.seed}` : `Expedition ${run.seed}`}</p>
        <p className="seed-chip">
          Oil {run.lampOil} · Seals {run.pureSeals}
        </p>
      </div>
      <div className="map-layout">
        <div className="map-scroll">
          <div className="map-stage">
            <svg className="map-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              {run.links.map((link) => {
                const from = run.rooms.find((room) => room.id === link.from);
                const to = run.rooms.find((room) => room.id === link.to);
                if (!from || !to) return null;
                const open = link.solved;
                const available = !link.solved && run.visited.includes(link.from);
                return (
                  <line
                    key={link.id}
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                    className={open ? "map-line is-open" : available ? "map-line is-ready" : "map-line"}
                  />
                );
              })}
            </svg>
            {run.rooms.map((room) => {
              const door = incoming(room.id);
              const available = !!door && !door.solved && run.visited.includes(door.from);
              const walked = run.visited.includes(room.id);
              const locked = !walked && !available;
              return (
                <button
                  key={room.id}
                  type="button"
                  className={[
                    "map-room",
                    room.id === run.position ? "is-current" : "",
                    room.kind === "sanctum" ? "is-sanctum" : "",
                    room.kind === "alcove" ? "is-alcove" : "",
                    door?.solved ? "is-open" : "",
                    door?.cracked && !door.solved ? "is-cracked" : "",
                    locked ? "is-locked" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  style={{ left: `${room.x}%`, top: `${room.y}%` }}
                  disabled={locked}
                  aria-current={room.id === run.position ? "location" : undefined}
                  onClick={() => onRoom(room.id)}
                >
                  <span className="map-room-kind">
                    {room.kind === "entrance"
                      ? t("map.entrance")
                      : room.kind === "sanctum"
                        ? t("map.sanctumRoom")
                        : room.kind === "alcove"
                          ? t("map.alcove")
                          : door?.solved
                            ? t("map.open")
                            : t("map.sealedShort")}
                  </span>
                  <span className="map-room-name">{room.name}</span>
                  {room.id === run.position && <ClayLamp className="map-lamp" />}
                </button>
              );
            })}
          </div>
        </div>
        <aside className="room-panel">
          <p className="kicker">{t("map.here")}</p>
          <h1>{here.name}</h1>
          <p>{here.description}</p>
          {run.visited.length === 1 && <p className="quest">{run.questIntro}</p>}
          <div className="door-list">
            {outgoing.map((link) => {
              const dest = run.rooms.find((room) => room.id === link.to);
              return (
                <button
                key={link.id}
                type="button"
                className="btn btn-primary"
                onClick={() => (link.solved ? onWalk(link.to) : onOpenLink(link.id))}
              >
                  {link.solved
                    ? fill(t("map.openWay"), { room: dest?.name ?? t("map.nextRoom") })
                    : link.role === "boss"
                      ? t("map.face")
                      : link.cracked
                        ? fill(t("map.mend"), { room: dest?.name ?? t("map.nextRoom") })
                        : fill(t("map.sealedTo"), { room: dest?.name ?? t("map.nextRoom") })}
                </button>
              );
            })}
            {outgoing.length === 0 && <p>{t("map.noDoor")}</p>}
          </div>
          <div className="legend">
            <span>{t("map.gold")}</span>
            <span>{t("map.green")}</span>
            <span>{t("map.alcoveNote")}</span>
          </div>
          <div className="puzzle-actions">
            <button type="button" className="btn btn-ghost" onClick={onProgress}>
              Verse shelf
            </button>
            <button type="button" className="btn btn-ghost" onClick={onOptions}>
              Options
            </button>
            {confirmLeave ? (
              <>
                <button type="button" className="btn btn-ghost" onClick={onAbandon}>
                  Confirm leaving the expedition
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => setConfirmLeave(false)}>
                  Stay
                </button>
              </>
            ) : (
              <button type="button" className="btn btn-ghost" onClick={() => setConfirmLeave(true)}>
                Leave expedition
              </button>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
