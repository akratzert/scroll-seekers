import { useI18n } from "../i18n/context.tsx";

export function ClayLamp({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 48" aria-hidden="true">
      <ellipse cx="32" cy="40" rx="10" ry="3" fill="rgba(70,42,18,0.18)" />
      <path d="M8 30c2-8 10-12 18-12h8c6 0 12 2 16 8 2 4 1 8-2 10H14c-4 0-7-2-6-6z" fill="#c47a45" />
      <path d="M14 28h28c2 3 1 6-1 8H16c-2-2-3-5-2-8z" fill="#a86434" />
      <path d="M40 22c8 1 14 4 16 8" fill="none" stroke="#8d4e28" strokeWidth="3" strokeLinecap="round" />
      <path className="flame" d="M30 18c2 4 0 7-2 8 4 0 8-3 7-8-2 2-4 2-5 0z" fill="#f0c56e" />
    </svg>
  );
}

export function StoneDoor({ open, cracked }: { open: boolean; cracked: boolean }) {
  const { t } = useI18n();
  return (
    <svg className="door-svg" viewBox="0 0 220 280" role="img" aria-label={open ? t("map.doorOpen") : t("map.doorSealed")}>
      <rect x="18" y="36" width="184" height="220" rx="92" fill="#e7d3b4" stroke="#6e543c" strokeWidth="3" />
      <rect x="34" y="78" width="152" height="164" rx="8" fill="#f6ecda" stroke="#8a6a4b" strokeWidth="2" />
      <g className={open ? "door-leaf is-open" : "door-leaf"}>
        <rect x="42" y="86" width="136" height="148" rx="6" fill="#d9c3a0" stroke="#6e543c" strokeWidth="2" />
        <circle cx="154" cy="162" r="5" fill="#8a5a28" />
        <path d="M58 112h104M58 132h104M58 152h104" stroke="#b89a74" strokeWidth="2" />
      </g>
      {cracked && (
        <path d="M70 40l18 36 10-8 16 48" fill="none" stroke="#8a3e32" strokeWidth="2.5" strokeLinecap="round" />
      )}
      <g transform="translate(0,8)">
        <ellipse cx="28" cy="168" rx="10" ry="3" fill="rgba(70,42,18,0.15)" />
        <path d="M16 160c1-6 6-8 11-8h4c4 0 8 1 10 5 1 3 0 6-2 7H20c-3 0-5-1-4-4z" fill="#c47a45" />
        <path className="flame" d="M28 146c1 3 0 5-1 6 3 0 5-2 4-6-1 1-2 1-3 0z" fill="#f0c56e" />
      </g>
    </svg>
  );
}
