type Props = { id: string; muted?: boolean };

const PATHS: Record<string, string> = {
  shekel: "M8 32h48M16 22h32v20H16z",
  denarius: "M32 10a22 22 0 1 0 0 44 22 22 0 0 0 0-44zm0 8a14 14 0 1 1 0 28 14 14 0 0 1 0-28z",
  mite: "M32 18a14 14 0 1 0 0 28 14 14 0 0 0 0-28z",
  lamp: "M14 36h28l6-8H20l-6 8zm8-8c0-8 6-14 10-14s4 6 4 6",
  potsherd: "M18 40c8 8 22 8 30-2 2-14-8-22-16-18-6 2-14 4-14 20z",
  mustard: "M32 44V26m-8 6c4-8 8-8 8 0m8 0c-4-10-8-8-8 2",
  drachma: "M32 12a20 20 0 1 0 0 40 20 20 0 0 0 0-40zM24 32h16",
  alabaster: "M26 18h12l4 8v20H22V26z",
  sling: "M14 40c12-18 24-18 36 0M28 28h8v8h-8z",
  "scroll-fragment": "M20 16h18l8 8v24H20zM38 16v8h8",
  frankincense: "M32 44c-8-8-12-14-8-22 6 2 10 2 16 0 4 8 0 14-8 22z",
  myrrh: "M24 20h16v8l-8 18-8-18z",
  ophir: "M18 40l14-24 14 24z",
  cedar: "M32 46V18m-10 14l10-16 10 16m-12 6l12-8 0 8",
  onyx: "M22 36l10-16 10 16-10 8z",
  talent: "M16 28h32v16H16zM24 28V20h16v8",
  seal: "M32 14a10 10 0 0 0-6 18v16h12V32a10 10 0 0 0-6-18z",
  pearl: "M32 16a16 16 0 1 0 0 32 16 16 0 0 0 0-32z",
  almond: "M32 44c-10-4-12-16-6-24 6 6 8 6 12 0 6 8 4 20-6 24z",
  jordan: "M18 40l8-18 6 10 6-14 8 22z",
  manna: "M22 30h20v14H22zM26 30c0-8 12-8 12 0",
};

export function TreasureIcon({ id, muted }: Props) {
  const d = PATHS[id] ?? "M20 20h24v24H20z";
  return (
    <svg className={muted ? "relic-icon is-dim" : "relic-icon"} viewBox="0 0 64 64" aria-hidden="true">
      <rect x="6" y="6" width="52" height="52" rx="14" fill="currentColor" opacity="0.12" />
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
    </svg>
  );
}

export function ScrollGlyph({ open }: { open?: boolean }) {
  return (
    <svg className="relic-icon" viewBox="0 0 64 64" aria-hidden="true">
      <path
        d={open ? "M12 20h40v28H12zM12 20c0-6 6-8 10-4M52 20c0-6-6-8-10-4" : "M18 14h20c6 0 10 4 10 10v26H18V14z"}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
      />
    </svg>
  );
}
