// Static cartoon background: a Wild West desert. Blue sky, big sun, red mesas, sand, cacti, a saloon, a fence and a tumbleweed.
const cactus = (x, y, s, flip = 1) => `
  <g transform="translate(${x} ${y}) scale(${s * flip} ${s})">
    <rect x="-16" y="-150" width="32" height="150" rx="16" fill="#3f9a4a" stroke="#2b6f33" stroke-width="4"/>
    <path d="M-16 -70 H-44 Q-58 -70 -58 -84 V-112 Q-58 -122 -48 -122 Q-38 -122 -38 -112 V-92 H-16 Z" fill="#3f9a4a" stroke="#2b6f33" stroke-width="4" stroke-linejoin="round"/>
    <path d="M16 -50 H40 Q54 -50 54 -64 V-96 Q54 -106 44 -106 Q34 -106 34 -96 V-72 H16 Z" fill="#3f9a4a" stroke="#2b6f33" stroke-width="4" stroke-linejoin="round"/>
    <path d="M0 -140 V-10 M-8 -130 V-20 M8 -130 V-20" stroke="#2b6f33" stroke-width="2" opacity="0.5"/>
  </g>`;

export const SCENE_SVG = `
<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#4fb3f6"/><stop offset="0.55" stop-color="#9edcff"/><stop offset="1" stop-color="#ffe9c2"/>
    </linearGradient>
    <linearGradient id="sand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6d28f"/><stop offset="1" stop-color="#e2a85c"/></linearGradient>
    <linearGradient id="sand2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eebd72"/><stop offset="1" stop-color="#cf8f45"/></linearGradient>
    <radialGradient id="sun" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff7a8"/><stop offset="0.6" stop-color="#ffe14d"/><stop offset="1" stop-color="#ffe14d" stop-opacity="0"/></radialGradient>
    <g id="puff"><ellipse cx="60" cy="50" rx="60" ry="30"/><ellipse cx="110" cy="38" rx="48" ry="34"/><ellipse cx="150" cy="52" rx="55" ry="26"/><ellipse cx="85" cy="30" rx="38" ry="28"/></g>
  </defs>
  <rect width="1600" height="900" fill="url(#sky)"/>
  <circle cx="1340" cy="170" r="190" fill="url(#sun)"/>
  <circle cx="1340" cy="170" r="66" fill="#ffd93b"/>
  <g fill="#fff" opacity="0.9">
    <use href="#puff" x="260" y="80"/><use href="#puff" x="820" y="40" transform="translate(0 0)"/><use href="#puff" x="560" y="250" transform="translate(280 70) scale(0.7)"/>
  </g>
  <!-- far mesas -->
  <path d="M0 640 V560 H70 L90 520 H250 L270 560 H330 V600 H470 L490 548 H560 L575 520 H700 L715 548 V610 H900 V570 H960 L975 540 H1090 L1105 570 V620 H1300 L1320 560 H1480 L1500 600 H1600 V640 Z" fill="#d98c6b"/>
  <path d="M0 640 V610 H140 L160 580 H300 L320 610 H520 V630 H760 L780 596 H880 L900 630 H1120 L1140 600 H1260 L1280 630 H1600 V640 Z" fill="#c4694a"/>
  <g stroke="#b5543a" stroke-width="3" opacity="0.5"><path d="M95 540 H245 M580 540 H695 M980 556 H1085 M1325 580 H1475"/></g>
  <!-- desert floor -->
  <path d="M0 630 C 260 600 520 640 820 625 S 1340 600 1600 630 V900 H0 Z" fill="url(#sand)"/>
  <!-- saloon -->
  <g transform="translate(1180 520)">
    <rect x="0" y="40" width="250" height="130" fill="#b36a35" stroke="#6d4420" stroke-width="4"/>
    <path d="M-10 40 H260 V14 H175 V-20 H75 V14 H-10 Z" fill="#c47a40" stroke="#6d4420" stroke-width="4" stroke-linejoin="round"/>
    <rect x="86" y="-8" width="78" height="26" rx="4" fill="#fff1c9" stroke="#6d4420" stroke-width="3"/>
    <text x="125" y="11" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="17" fill="#6d4420">SALOON</text>
    <rect x="14" y="62" width="48" height="52" fill="#ffe9a8" stroke="#6d4420" stroke-width="3"/>
    <rect x="188" y="62" width="48" height="52" fill="#ffe9a8" stroke="#6d4420" stroke-width="3"/>
    <path d="M104 170 V108 H146 V170 Z" fill="#7a4524" stroke="#6d4420" stroke-width="3"/>
    <path d="M104 108 H125 V150 H104 Z M125 108 H146 V150 H125 Z" fill="#8f5530" opacity="0.8"/>
    <rect x="-6" y="126" width="262" height="10" fill="#8b5a2b" stroke="#6d4420" stroke-width="3"/>
  </g>
  <path d="M0 740 C 300 690 560 730 820 750 S 1340 760 1600 700 V900 H0 Z" fill="url(#sand2)"/>
  ${cactus(150, 700, 1.1)}
  ${cactus(1010, 690, 0.8, -1)}
  ${cactus(1480, 760, 1.25)}
  <!-- tumbleweed -->
  <g transform="translate(640 770)" fill="none" stroke="#a9772f" stroke-width="3" stroke-linecap="round">
    <circle r="30"/><circle r="20"/><path d="M-30 0 H30 M0 -30 V30 M-21 -21 L21 21 M21 -21 L-21 21"/>
  </g>
  <!-- fence -->
  <g fill="#a8672f" stroke="#6d4420" stroke-width="3" stroke-linejoin="round">
    <rect x="0" y="800" width="1600" height="14" rx="3"/><rect x="0" y="838" width="1600" height="14" rx="3"/>
    ${Array.from({ length: 11 }, (_, i) => `<path d="M${40 + i * 160} 872 V784 L${52 + i * 160} 770 L${64 + i * 160} 784 V872 Z"/>`).join("")}
  </g>
</svg>`;
