import type { Run } from "../game/types.ts";

type Props = {
  run: Run;
  onMap: () => void;
  onAgain: () => void;
  onProgress: () => void;
};

export function CompleteScreen({ run, onMap, onAgain, onProgress }: Props) {
  const sideOpen = run.links.some((link) => link.role === "side" && !link.solved);
  return (
    <div className="complete-screen">
      <p className="kicker">Expedition {run.seed}</p>
      <h1>The roof is open</h1>
      <p className="lede">
        Daylight falls on the last table. You carried {run.lampOil} measures of lamp oil
        {run.pureSeals > 0 ? ` and ${run.pureSeals} pure ${run.pureSeals === 1 ? "seal" : "seals"}` : ""}. The King
        James lines are still on the shelf when you want them.
      </p>
      <ul className="result-list">
        {run.links.map((link) => (
          <li key={link.id}>
            <span>{link.role === "boss" ? "Sanctum" : link.verse.reference}</span>
            <span>{link.solved ? (link.bestTier ?? "opened") : "still sealed"}</span>
          </li>
        ))}
      </ul>
      {sideOpen && <p>An alcove is still quiet, if you want to walk back and open it.</p>}
      <div className="puzzle-actions">
        <button type="button" className="btn btn-primary" onClick={onMap}>
          Walk the map
        </button>
        <button type="button" className="btn btn-gold" onClick={onAgain}>
          New expedition
        </button>
        <button type="button" className="btn btn-ghost" onClick={onProgress}>
          Verse shelf
        </button>
      </div>
    </div>
  );
}
