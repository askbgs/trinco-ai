/** Layered illustration of the Trincomalee coast at golden hour (Swami Rock, temple, palms, sea). */
export function HeroScene() {
  return (
    <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        <linearGradient id="hs-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0b1f33" />
          <stop offset="0.45" stopColor="#08566f" />
          <stop offset="0.75" stopColor="#f2a65a" />
          <stop offset="1" stopColor="#fbd38d" />
        </linearGradient>
        <linearGradient id="hs-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#14b8a6" />
          <stop offset="0.4" stopColor="#087ea4" />
          <stop offset="1" stopColor="#0b1f33" />
        </linearGradient>
        <radialGradient id="hs-sun" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff4d6" />
          <stop offset="0.5" stopColor="#fbbf4a" stopOpacity="0.9" />
          <stop offset="1" stopColor="#fbbf4a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hs-glint" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff4d6" stopOpacity="0.8" />
          <stop offset="1" stopColor="#fff4d6" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="1440" height="900" fill="url(#hs-sky)" />
      <g fill="white" opacity="0.6">
        <circle cx="180" cy="90" r="1.4" /><circle cx="420" cy="60" r="1" /><circle cx="640" cy="120" r="1.2" /><circle cx="980" cy="70" r="1" /><circle cx="1240" cy="140" r="1.4" /><circle cx="1360" cy="50" r="1" />
      </g>
      <circle cx="980" cy="560" r="220" fill="url(#hs-sun)" />
      <circle cx="980" cy="560" r="70" fill="#fff4d6" />
      <g fill="#0b1f33" opacity="0.35">
        <path d="M0 600 Q200 540 420 580 T860 570 T1440 590 V640 H0Z" />
      </g>
      <rect y="600" width="1440" height="300" fill="url(#hs-sea)" />
      <path d="M900 600 h160 l60 300 h-280z" fill="url(#hs-glint)" opacity="0.55" />
      <g stroke="white" strokeOpacity="0.25" strokeWidth="2" fill="none">
        <path d="M0 660 Q60 652 120 660 T240 660 T360 660 T480 660 T600 660 T720 660 T840 660 T960 660 T1080 660 T1200 660 T1320 660 T1440 660" />
        <path d="M0 720 Q60 712 120 720 T240 720 T360 720 T480 720 T600 720 T720 720 T840 720 T960 720 T1080 720 T1200 720 T1320 720 T1440 720" strokeOpacity="0.15" />
      </g>
      {/* Swami Rock headland with temple and Shiva statue */}
      <g fill="#071423">
        <path d="M0 470 L120 440 L260 452 L360 420 L470 438 L540 520 L560 610 L0 640Z" />
        <path d="M300 432 h70 v-16 h-8 v-14 h-8 v-14 h-8 v-14 h-8 v-12 h-6 v12 h-8 v14 h-8 v14 h-8 v14 h-8z" />
        <rect x="331" y="350" width="8" height="10" />
        <path d="M410 432 q4 -40 14 -60 q10 20 14 60z" />
        <circle cx="424" cy="366" r="7" />
      </g>
      {/* Palms and beach on the right */}
      <path d="M1040 900 Q1200 780 1440 800 V900Z" fill="#e9d2b0" />
      <path d="M1100 900 Q1240 820 1440 834 V900Z" fill="#f4e7d3" />
      <g fill="#071423">
        <path d="M1290 830 q-14 -150 18 -300 l9 3 q-26 140 -14 296z" />
        <path d="M1308 534 q-90 -30 -160 26 q80 -24 156 -10z M1308 534 q70 -60 160 -10 q-90 -14 -152 22z M1308 534 q-20 -70 -100 -96 q66 40 92 104z M1308 534 q40 -70 120 -70 q-76 24 -110 82z M1308 534 q-50 20 -80 90 q40 -50 84 -80z" />
        <path d="M1380 860 q-6 -110 22 -210 l8 2 q-22 96 -18 206z" />
        <path d="M1402 652 q-70 -20 -120 20 q60 -16 116 -8z M1402 652 q50 -44 120 -8 q-66 -10 -114 16z M1402 652 q-10 -50 -70 -70 q48 30 66 74z" />
      </g>
      {/* Fishing boat */}
      <g fill="#071423" opacity="0.85">
        <path d="M640 640 q40 14 90 0 l-8 12 q-36 8 -74 0z" />
        <path d="M684 640 v-46 l28 40z" />
      </g>
    </svg>
  );
}
