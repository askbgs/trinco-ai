import { cn } from "@/lib/utils";

/**
 * Illustrated placeholder artwork used when a destination has no photo yet.
 * Pure SVG — no external requests, renders instantly, prints well.
 */
const palettes = [
  { sky1: "#0b1f33", sky2: "#087ea4", sun: "#fbbf4a", sea1: "#14b8a6", sea2: "#076a8b", land: "#0a4459" },
  { sky1: "#f97362", sky2: "#fbbf4a", sun: "#fff4d6", sea1: "#087ea4", sea2: "#0b1f33", land: "#0b1f33" },
  { sky1: "#6cc4e0", sky2: "#d2eef7", sun: "#fbbf4a", sea1: "#2fa3c8", sea2: "#087ea4", land: "#08566f" },
  { sky1: "#0a4459", sky2: "#14b8a6", sun: "#f4e7d3", sea1: "#087ea4", sea2: "#0b1f33", land: "#0b1f33" },
];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function DestinationArt({ seed, category, className }: { seed: string; category?: string; className?: string }) {
  const p = palettes[hash(seed) % palettes.length];
  const id = `g${hash(seed + (category ?? ""))}`;
  const motif = category ?? "beaches";
  return (
    <svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" className={cn("h-full w-full", className)} role="img" aria-label="">
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.sky1} />
          <stop offset="1" stopColor={p.sky2} />
        </linearGradient>
        <linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.sea1} />
          <stop offset="1" stopColor={p.sea2} />
        </linearGradient>
      </defs>
      <rect width="400" height="260" fill={`url(#${id}s)`} />
      <circle cx={motif === "wildlife" ? 300 : 110 + (hash(seed) % 180)} cy="92" r="34" fill={p.sun} opacity="0.95" />
      {motif === "religious-places" && (
        <g fill={p.land}>
          <path d="M0 150 L120 120 L170 135 L170 260 L0 260Z" />
          <path d="M70 128 h36 v-10 h-6 v-10 h-6 v-10 h-6 v-10 h-6 v10 h-6 v10 h-6 v10 h-6z" />
          <rect x="84" y="72" width="8" height="6" />
        </g>
      )}
      {motif === "historical-sites" && (
        <g fill={p.land}>
          <path d="M0 160 h400 v100 H0z" opacity="0.4" />
          <path d="M40 150 h220 v-22 h-12 v8 h-12 v-8 h-12 v8 h-12 v-8 h-12 v8 h-12 v-8 h-12 v8 h-12 v-8 h-12 v8 h-12 v-8 h-12 v8 h-12 v-8 h-12 v8 h-12 v-8 h-12 v8 h-12 v-8 h-12 v8 h-12 v-8 h-12z" />
          <path d="M140 150 v-20 a14 14 0 0 1 28 0 v20z" fill={p.sun} opacity="0.5" />
        </g>
      )}
      {(motif === "nature" || motif === "adventure") && (
        <g>
          <path d="M0 170 L90 90 L150 140 L230 70 L330 150 L400 120 V260 H0Z" fill={p.land} opacity="0.85" />
          <path d="M0 200 Q100 170 200 200 T400 195 V260 H0Z" fill={p.sea2} opacity="0.7" />
        </g>
      )}
      <path d="M0 175 Q50 168 100 175 T200 175 T300 175 T400 175 V260 H0Z" fill={`url(#${id}w)`} />
      <path d="M0 196 Q50 190 100 196 T200 196 T300 196 T400 196" stroke="white" strokeOpacity="0.35" strokeWidth="2" fill="none" />
      <path d="M0 214 Q50 208 100 214 T200 214 T300 214 T400 214" stroke="white" strokeOpacity="0.2" strokeWidth="2" fill="none" />
      {(motif === "beaches" || motif === "family-attractions" || motif === "photography-spots") && (
        <g>
          <path d="M220 260 Q300 215 400 222 V260Z" fill="#f4e7d3" />
          <g fill={p.land}>
            <path d="M338 230 q-6 -50 4 -96 l5 1 q-8 46 -2 95z" />
            <path d="M343 136 q-30 -10 -52 8 q26 -6 50 -2z M343 136 q26 -16 52 -2 q-28 -4 -50 6z M343 136 q-8 -24 -34 -30 q20 14 30 32z M343 136 q14 -24 40 -24 q-24 8 -36 28z" />
          </g>
        </g>
      )}
      {(motif === "water-activities" || motif === "wildlife") && (
        <g fill="white" opacity="0.85">
          <path d="M120 222 q14 -10 28 0 q-14 10 -28 0z M148 222 l8 -6 v12z" />
          <path d="M200 238 q10 -7 20 0 q-10 7 -20 0z M220 238 l6 -4 v8z" />
          <path d="M60 205 q24 -30 48 0" stroke="white" strokeWidth="3" fill="none" opacity="0.6" />
        </g>
      )}
      {motif === "cultural-experiences" && (
        <g fill={p.land}>
          <path d="M20 170 h150 v-50 l-75 -30 l-75 30z" />
          <g fill={p.sun} opacity="0.6">
            <rect x="40" y="130" width="14" height="40" /><rect x="70" y="130" width="14" height="40" /><rect x="100" y="130" width="14" height="40" /><rect x="130" y="130" width="14" height="40" />
          </g>
        </g>
      )}
    </svg>
  );
}
