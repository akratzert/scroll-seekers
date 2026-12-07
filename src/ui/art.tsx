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
  return (
    <svg className="door-svg" viewBox="0 0 220 280" role="img" aria-label={open ? "An open stone door" : "A sealed stone door"}>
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

export function RuinHero() {
  return (
    <svg className="hero-svg" viewBox="0 0 640 300" role="img" aria-label="A sunlit stone arch with a clay lamp">
      <rect width="640" height="300" fill="#d7e7ea" />
      <circle cx="528" cy="62" r="32" fill="#f0c56e" />
      <path d="M0 176c100-36 170-8 260-34 110-32 170 10 250-8 60-14 90 6 130 14v152H0z" fill="#ead9c0" />
      <path d="M0 214c130-18 190 6 300-10 120-18 180 12 340 6v90H0z" fill="#d8c4a4" />
      <rect x="176" y="112" width="26" height="128" rx="2" fill="#f6ecda" stroke="#6e543c" strokeWidth="3" />
      <rect x="438" y="112" width="26" height="128" rx="2" fill="#f6ecda" stroke="#6e543c" strokeWidth="3" />
      <path d="M176 132V118Q320 28 464 118v14" fill="#f8f1e4" stroke="#6e543c" strokeWidth="4" />
      <path d="M214 240V146q106-70 212 0V240" fill="#cbb892" />
      <path d="M242 240V158q78-52 156 0V240" fill="#3a2c22" opacity="0.2" />
      <path d="M70 230c28-48 46-62 46-62" fill="none" stroke="#2f5d45" strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="78" cy="164" rx="16" ry="7" fill="#3d6b4e" />
      <ellipse cx="96" cy="156" rx="12" ry="6" fill="#4e7d5c" />
      <g transform="translate(486,168)">
        <ellipse cx="34" cy="62" rx="18" ry="4" fill="rgba(70,42,18,0.16)" />
        <path d="M6 42c2-14 16-20 28-20h8c10 0 18 4 24 12 4 6 2 14-4 16H14c-7 0-11-4-8-8z" fill="#c47a45" />
        <path d="M14 40h36c2 4 1 8-2 10H16c-3-2-4-6-2-10z" fill="#a86434" />
        <path className="flame" d="M34 14c4 8 0 14-4 16 8 0 14-6 12-16-4 4-7 4-8 0z" fill="#f0c56e" />
      </g>
    </svg>
  );
}
