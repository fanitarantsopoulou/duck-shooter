// Per-frame hand features (a port of the useful parts of src/gesture_vision/features/geometry.py).
// `world` / `image` are arrays of 21 {x, y, z} as returned by MediaPipe.

export const L = {
  WRIST: 0,
  INDEX_MCP: 5,
  INDEX_TIP: 8,
  MIDDLE_MCP: 9,
  MIDDLE_TIP: 12,
  RING_MCP: 13,
  RING_TIP: 16,
  PINKY_MCP: 17,
  PINKY_TIP: 20,
};

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const FINGERS = [
  [L.INDEX_MCP, L.INDEX_TIP],
  [L.MIDDLE_MCP, L.MIDDLE_TIP],
  [L.RING_MCP, L.RING_TIP],
  [L.PINKY_MCP, L.PINKY_TIP],
];

/** Middle of the palm (wrist + the four finger bases) in image coordinates: stays put when the hand opens or closes. */
export function palmCenter(image) {
  const ids = [L.WRIST, L.INDEX_MCP, L.MIDDLE_MCP, L.RING_MCP, L.PINKY_MCP];
  return { x: ids.reduce((s, i) => s + image[i].x, 0) / ids.length, y: ids.reduce((s, i) => s + image[i].y, 0) / ids.length };
}

/** [index, middle, ring, pinky]: |wrist->tip| / |wrist->MCP|. ~2 extended, ~1 curled. */
export function fingerExtensions(world) {
  const w = world[L.WRIST];
  return FINGERS.map(([mcp, tip]) => dist(w, world[tip]) / (dist(w, world[mcp]) || 1e-6));
}

const CURLED_MAX = 1.25;
const EXTENDED_MIN = 1.6;

export function classifyPose(ext) {
  if (ext.every((e) => e < CURLED_MAX)) return "fist";
  if (ext.every((e) => e > EXTENDED_MIN)) return "open";
  return "other";
}
