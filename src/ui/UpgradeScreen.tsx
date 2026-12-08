import { FULL_VERSION_PRODUCT_ID, SUGGESTED_APP_ID } from "../game/entitlement.ts";
import { useI18n } from "../i18n/context.tsx";

type Props = {
  fullVersion: boolean;
  onBack: () => void;
  onPurchase: () => void;
  onRestore: () => void;
};

export function UpgradeScreen({ fullVersion, onBack, onPurchase, onRestore }: Props) {
  const { t } = useI18n();
  return (
    <div className="road-screen" data-screen="upgrade">
      <div className="screen-top">
        <button type="button" className="btn btn-ghost" onClick={onBack}>{t("common.back")}</button>
      </div>
      <p className="kicker">{t("upgrade.kicker")}</p>
      <h1>{t("upgrade.title")}</h1>
      <p className="lede">{t("upgrade.lede")}</p>
      <ul className="upgrade-list">
        <li>{t("upgrade.john")}</li>
        <li>{t("upgrade.shrinesItem")}</li>
        <li>{t("upgrade.charterItem")}</li>
        <li>{t("upgrade.archiveItem")}</li>
        <li>{t("upgrade.relicsItem")}</li>
      </ul>
      <p>
        This browser preview stores a flag on this device. It does not charge you, and it is not an app-store purchase.
        A later build can use the non-consumable product <code>{FULL_VERSION_PRODUCT_ID}</code>. A suggested application id is <code>{SUGGESTED_APP_ID}</code>.
      </p>
      {fullVersion ? (
        <p className="pack-note">{t("upgrade.unlocked")}</p>
      ) : (
        <div className="puzzle-actions">
          <button type="button" className="btn btn-primary" onClick={onPurchase}>{t("upgrade.preview")}</button>
          <button type="button" className="btn btn-ghost" onClick={onRestore}>{t("upgrade.restore")}</button>
        </div>
      )}
    </div>
  );
}
