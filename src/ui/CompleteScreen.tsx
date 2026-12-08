import type { Run } from "../game/types.ts";
import { useI18n } from "../i18n/context.tsx";
import { fill } from "../i18n/messages.ts";

type Props = {
  run: Run;
  onMap: () => void;
  onAgain: () => void;
  onProgress: () => void;
};

export function CompleteScreen({ run, onMap, onAgain, onProgress }: Props) {
  const { t } = useI18n();
  const sideOpen = run.links.some((link) => link.role === "side" && !link.solved);
  const seals = run.pureSeals > 0
    ? fill(t("complete.seals"), { n: String(run.pureSeals), word: run.pureSeals === 1 ? t("complete.seal") : t("complete.sealsWord") })
    : "";
  return (
    <div className="complete-screen">
      <p className="kicker">{fill(t("door.expedition"), { seed: run.seed })}</p>
      <h1>{t("complete.title")}</h1>
      <p className="lede">{fill(t("complete.lede"), { oil: String(run.lampOil), seals })}</p>
      <ul className="result-list">
        {run.links.map((link) => (
          <li key={link.id}>
            <span>{link.role === "boss" ? t("map.sanctumRoom") : link.verse.reference}</span>
            <span>{link.solved ? (link.bestTier ?? t("complete.opened")) : t("complete.sealed")}</span>
          </li>
        ))}
      </ul>
      {sideOpen && <p>{t("complete.alcove")}</p>}
      <div className="puzzle-actions">
        <button type="button" className="btn btn-primary" onClick={onMap}>
          {t("complete.map")}
        </button>
        <button type="button" className="btn btn-gold" onClick={onAgain}>
          {t("complete.again")}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onProgress}>
          {t("title.shelf")}
        </button>
      </div>
    </div>
  );
}
