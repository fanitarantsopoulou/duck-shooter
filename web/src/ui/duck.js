// A classic flat-style duck: round head on a plump body, a big light wing, orange legs and feet, a flat open-mouthed duck bill,
// plus a cowboy hat and a bandana. It faces right (the game mirrors it for ducks flying left). It holds still:
// the wing does not flap. The number plank is added by the game as a separate element, over the belly, so the number never mirrors.
const YELLOW = "#ffd52b";
const EDGE = "#e0a300";
const BODY = '<rect x="34" y="86" width="134" height="80" rx="40"/>';
const HEAD = '<circle cx="118" cy="62" r="38"/>';

export function duckSvg() {
  return `<svg viewBox="0 0 200 200" aria-hidden="true">
  <path d="M40 110 Q18 92 24 66 Q46 78 56 102 Z" fill="#ff9b1a"/>
  <rect x="88" y="156" width="6" height="32" fill="#ff9b1a"/><rect x="120" y="156" width="6" height="32" fill="#d4572a"/>
  <rect x="78" y="186" width="28" height="7" rx="3.5" fill="#ff9b1a"/><rect x="110" y="186" width="28" height="7" rx="3.5" fill="#d4572a"/>
  <g fill="${EDGE}" stroke="${EDGE}" stroke-width="5" stroke-linejoin="round">${BODY}${HEAD}</g>
  <g fill="${YELLOW}">${BODY}</g>
  <path d="M112 92 C80 78 44 90 12 134 C40 148 80 148 102 130 C118 118 122 100 112 92 Z" fill="#fff04a"/>
  <g stroke-linejoin="round">
    <path d="M94 96 L150 100 L124 132 Z" fill="#8a4b2e"/>
    <path d="M102 103 L141 106 L123 126 Z" fill="none" stroke="#fff" stroke-width="1.8" stroke-dasharray="2.5 3.5" opacity="0.9"/>
    <circle cx="122" cy="113" r="2.6" fill="#fff"/>
    <ellipse cx="92" cy="98" rx="5.5" ry="4.5" fill="#e9dcc0" stroke="#b9a77f" stroke-width="1.5"/>
  </g>
  <g fill="${YELLOW}">${HEAD}</g>
  <g stroke-linejoin="round">
    <path d="M147 65.5 L176 64.5 L172 69.5 Z" fill="#7a2a12"/>
    <path d="M148 66.5 L171 69 Q174 70 172 72 Q167 77 158 77 Q151 76.5 148 73 Z" fill="#e8661c"/>
    <path d="M146 60 Q158 54.5 166 55 Q174 56 178 61.5 Q179 64 176 64.5 L146 65 Z" fill="#ff9d1c"/>
    <ellipse cx="161" cy="59" rx="1.9" ry="1.2" fill="#c4561a"/>
  </g>
  <ellipse cx="134" cy="56" rx="10" ry="11.5" fill="#fff"/>
  <circle cx="136" cy="57" r="6.5" fill="#373a4a"/><circle cx="138" cy="54.5" r="2" fill="#fff"/>
  <g transform="translate(118 25) rotate(-8) scale(0.68) translate(-146 -44)" stroke-linejoin="round">
    <path d="M112 46 Q108 14 124 8 Q146 20 168 8 Q184 14 180 46 Z" fill="#a8662b"/>
    <path d="M111 38 Q146 48 181 38 L180 47 Q146 57 112 47 Z" fill="#5a3314"/>
    <path d="M88 38 Q96 57 146 57 Q196 57 204 38 Q190 47 146 47 Q102 47 88 38 Z" fill="#8a4e24"/>
  </g>
</svg>`;
}
