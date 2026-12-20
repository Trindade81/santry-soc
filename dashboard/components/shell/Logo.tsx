"use client";

// Original mark: a five-bastion star fort seen from above, with a radar sweep turning inside it.
const PTS = Array.from({ length: 10 }, (_, i) => {
  const a = -Math.PI / 2 + (i * Math.PI) / 5;
  const r = i % 2 === 0 ? 11 : 6.6;
  return `${(14 + Math.cos(a) * r).toFixed(2)},${(14 + Math.sin(a) * r).toFixed(2)}`;
}).join(" ");

export function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden className="shrink-0 overflow-visible">
      <defs>
        <radialGradient id="bastion-core" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#3DDBB5" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#3DDBB5" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="bastion-sweep" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#3DDBB5" stopOpacity="0" />
          <stop offset="100%" stopColor="#3DDBB5" stopOpacity="0.9" />
        </linearGradient>
        <clipPath id="bastion-clip">
          <polygon points={PTS} />
        </clipPath>
      </defs>
      <polygon points={PTS} fill="#0F1B1F" stroke="#3DDBB5" strokeWidth="1.3" strokeLinejoin="round" />
      <g clipPath="url(#bastion-clip)">
        <circle cx="14" cy="14" r="9" fill="url(#bastion-core)" />
        <g className="radar-spin" style={{ transformOrigin: "14px 14px" }}>
          <path d="M14 14 L25 14 A11 11 0 0 0 21.8 6.2 Z" fill="url(#bastion-sweep)" opacity="0.55" />
        </g>
      </g>
      <circle cx="14" cy="14" r="3.4" fill="none" stroke="#3DDBB5" strokeOpacity="0.55" strokeWidth="0.8" />
      <circle cx="14" cy="14" r="1.5" fill="#E8FFF8" />
    </svg>
  );
}
