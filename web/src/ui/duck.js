// A cartoon duck in a cowboy hat and a red bandana, facing right (the game mirrors it for ducks flying left).
// The wing (.wing) is animated by CSS; the number plank is added by the game as a separate element so it never mirrors.
const OUTLINE = 'stroke="#8a5a00" stroke-width="3" stroke-linejoin="round"';

export function duckSvg() {
  return `<svg viewBox="0 0 220 170" aria-hidden="true">
  <path d="M44 96 Q18 88 12 62 Q40 66 58 84 Z" fill="#f2b705" ${OUTLINE}/>
  <path class="wing" d="M62 82 Q74 26 132 30 Q128 64 108 86 Z" fill="#f5c400" ${OUTLINE}/>
  <ellipse cx="100" cy="105" rx="62" ry="42" fill="#ffd93b" ${OUTLINE}/>
  <path d="M70 142 Q62 158 76 160 L92 160 Q88 150 90 144 Z M108 142 Q104 158 118 160 L134 160 Q128 150 130 144 Z" fill="#ff8c1a" stroke="#b85c00" stroke-width="2.5" stroke-linejoin="round"/>
  <circle cx="158" cy="62" r="30" fill="#ffd93b" ${OUTLINE}/>
  <path d="M182 60 Q212 54 214 68 Q210 82 182 76 Z" fill="#ff8c1a" stroke="#b85c00" stroke-width="3" stroke-linejoin="round"/>
  <circle cx="168" cy="58" r="5.5" fill="#222"/><circle cx="170" cy="56" r="1.8" fill="#fff"/>
  <path d="M130 84 Q158 106 186 84 L158 128 Z" fill="#e63946" stroke="#9d1c28" stroke-width="3" stroke-linejoin="round"/>
  <circle cx="148" cy="94" r="3" fill="#fff"/><circle cx="168" cy="94" r="3" fill="#fff"/><circle cx="158" cy="108" r="3" fill="#fff"/>
  <path d="M136 40 Q132 6 150 4 Q158 14 166 4 Q184 6 182 40 Z" fill="#a56a35" stroke="#5c3a18" stroke-width="3" stroke-linejoin="round"/>
  <path d="M135 40 L183 40 L182 31 L136 31 Z" fill="#5c3a18"/>
  <path d="M104 44 Q112 54 158 50 Q204 54 212 44 Q204 30 184 38 L134 38 Q114 30 104 44 Z" fill="#8b5a2b" stroke="#5c3a18" stroke-width="3" stroke-linejoin="round"/>
</svg>`;
}
