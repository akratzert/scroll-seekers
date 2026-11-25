import { FULL_VERSION_PRODUCT_ID, SUGGESTED_APP_ID } from "../game/entitlement.ts";

type Props = {
  fullVersion: boolean;
  onBack: () => void;
  onPurchase: () => void;
  onRestore: () => void;
};

export function UpgradeScreen({ fullVersion, onBack, onPurchase, onRestore }: Props) {
  return (
    <div className="road-screen" data-screen="upgrade">
      <div className="screen-top">
        <button type="button" className="btn btn-ghost" onClick={onBack}>Back</button>
      </div>
      <p className="kicker">Full expedition</p>
      <h1>The rest of the library</h1>
      <p className="lede">
        The Book of John stays open either way. The full expedition adds the other roads, when you want them.
      </p>
      <ul className="upgrade-list">
        <li>The Long Road beyond the Gospel of John</li>
        <li>The Shrines, every topical road</li>
        <li>The Charter Stones: creeds, catechisms, the Lord's Prayer, and the Ten Commandments</li>
        <li>The Hidden Archive, if you choose to show the deuterocanonical books</li>
        <li>Relics, treasures, and archaeology scrolls from the whole library</li>
      </ul>
      <p>
        This browser preview stores a flag on this device. It does not charge you, and it is not an app-store purchase.
        A later build can use the non-consumable product <code>{FULL_VERSION_PRODUCT_ID}</code>. A suggested application id is <code>{SUGGESTED_APP_ID}</code>.
      </p>
      {fullVersion ? (
        <p className="pack-note">The full expedition is unlocked on this device.</p>
      ) : (
        <div className="puzzle-actions">
          <button type="button" className="btn btn-primary" onClick={onPurchase}>Preview the full expedition</button>
          <button type="button" className="btn btn-ghost" onClick={onRestore}>Restore purchases</button>
        </div>
      )}
    </div>
  );
}
