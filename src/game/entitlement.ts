/**
 * Full-expedition access.
 *
 * The web build stores a preview flag on this device. It is not a charge.
 * A shipped app can replace `createWebPreviewEntitlement` with a store plugin
 * (RevenueCat or a Capacitor purchase plugin) for the non-consumable product
 * `scroll_seekers_full_version`. Suggested application id: com.<owner>.scrollseekers
 */

export const FULL_VERSION_PRODUCT_ID = "scroll_seekers_full_version";
export const SUGGESTED_APP_ID = "com.<owner>.scrollseekers";

export type Entitlement = {
  fullVersion: boolean;
  source: "none" | "web-preview";
};

export type EntitlementService = {
  isFullVersion(): boolean;
  purchaseFullVersion(): Promise<Entitlement>;
  restorePurchases(): Promise<Entitlement>;
};

export function emptyEntitlement(): Entitlement {
  return { fullVersion: false, source: "none" };
}

type Memory = {
  load: () => Entitlement;
  save: (value: Entitlement) => void;
};

export function createWebPreviewEntitlement(memory: Memory): EntitlementService {
  return {
    isFullVersion() {
      return memory.load().fullVersion;
    },
    async purchaseFullVersion() {
      const next: Entitlement = { fullVersion: true, source: "web-preview" };
      memory.save(next);
      return next;
    },
    async restorePurchases() {
      const current = memory.load();
      return current.fullVersion ? current : emptyEntitlement();
    },
  };
}
