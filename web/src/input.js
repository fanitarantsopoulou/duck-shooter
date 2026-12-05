import { FAR_SPAN, mapRelative, raisedHands, reference } from "./gestures/body-pointer.js";
import { FistTrigger } from "./gestures/triggers.js";
import { classifyPose, fingerExtensions, palmCenter } from "./gestures/geometry.js";

const SMOOTHING = 0.35; // EMA weight of the previous cursor position
const MARGIN_X = 0.12; // the outer part of the camera view is unreachable with the hand; stretch the rest to the screen
const MARGIN_Y = 0.1;
const clamp01 = (v) => Math.min(1, Math.max(0, v));

const MATCH_FRACTION = 0.35; // a hand keeps its slot if it moved less than this fraction of the screen width since the last frame
// The hand moves a little while it closes, so the shot goes where the cursor was just before.
const AIM_LAG_MS = 150;
const TRAIL_MS = 400;

/**
 * The game's pointers, each {id, x, y, source, dwell} in screen pixels: up to two hands, or the mouse when no hand is seen.
 * Shots are separate events (consumeShots): {x, y, source}.
 */
export class Pointer {
  constructor(target) {
    // One slot per hand; a hand is matched to the slot it was nearest to in the previous frame.
    this.slots = [0, 1].map(() => ({ fist: new FistTrigger(), cursor: null, trail: [], state: null }));
    this.enabled = { fist: true }; // which gestures shoot (teacher settings)
    this.dwellMode = "far"; // "far": only a pupil too far for the fingers to be seen; "always"; "never"
    this.handSeenAt = -Infinity;
    this.ref = null; // the pupil's shoulders {mx, my, span, frac} from the latest pose, and when it was seen
    this.refAt = -Infinity;
    this.bodyHands = []; // raised hands read from the body pose; used while the hand model sees none
    this.bodySeenAt = -Infinity;
    this.mouse = { x: 0, y: 0, active: false, overUi: false };
    this.shots = [];
    this.debug = "";

    target.addEventListener("pointermove", (e) => {
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
      this.mouse.active = true;
      this.mouse.overUi = !!e.target.closest("[data-ui]"); // buttons and panels are not part of the game
    });
    target.addEventListener("pointerdown", (e) => {
      if (e.target.closest("[data-ui]")) return;
      this.shots.push({ x: e.clientX, y: e.clientY, source: "mouse" }); // a click is a shot
    });
  }

  /** Feed the latest body pose (or null) so that a far-away pupil's hands are mapped relative to their shoulders. */
  setFrame(body, nowMs, vw, vh) {
    const ref = reference(body, vw, vh);
    if (ref) {
      this.ref = ref;
      this.refAt = nowMs;
    }
    this.vw = vw;
    this.vh = vh;
  }

  /** Feed the tracker's hands (possibly none) for this frame. */
  updateHands(hands, nowMs, width, height) {
    // A pupil standing far away only moves their hands over a small part of the camera frame: measure from the shoulders instead.
    const far = this.ref && nowMs - this.refAt < 1000 && this.ref.frac < FAR_SPAN;
    const items = hands.map((hand) => {
      const ext = fingerExtensions(hand.world);
      const pose = classifyPose(ext);
      const p = palmCenter(hand.image); // the middle of the palm stays put while the hand closes
      const pos = far
        ? mapRelative(p, this.ref, this.vw, this.vh, width, height)
        : {
            x: clamp01((1 - p.x - MARGIN_X) / (1 - 2 * MARGIN_X)) * width, // 1 - x: selfie view
            y: clamp01((p.y - MARGIN_Y) / (1 - 2 * MARGIN_Y)) * height,
          };
      return { hand, ext, pose, x: pos.x, y: pos.y };
    });

    // Greedy matching: closest (hand, slot) pairs first; whatever is left takes a free slot.
    const pairs = [];
    items.forEach((it, i) =>
      this.slots.forEach((s, j) => s.cursor && pairs.push({ i, j, d: Math.hypot(it.x - s.cursor.x, it.y - s.cursor.y) })),
    );
    pairs.sort((a, b) => a.d - b.d);
    const slotOf = new Map(); // item index -> slot index
    const taken = new Set();
    for (const { i, j, d } of pairs) {
      if (d > MATCH_FRACTION * width || slotOf.has(i) || taken.has(j)) continue;
      slotOf.set(i, j);
      taken.add(j);
    }
    items.forEach((_, i) => {
      if (slotOf.has(i)) return;
      const j = this.slots.findIndex((s, k) => !taken.has(k) && !s.cursor);
      const any = j >= 0 ? j : this.slots.findIndex((_s, k) => !taken.has(k));
      if (any >= 0) {
        slotOf.set(i, any);
        taken.add(any);
      }
    });

    const debug = [];
    this.slots.forEach((slot, j) => {
      const i = [...slotOf].find(([, k]) => k === j)?.[0];
      if (i === undefined) {
        slot.fist.reset();
        slot.cursor = null;
        slot.trail = [];
        slot.state = null;
        return;
      }
      const { ext, pose, x, y } = items[i];
      this.handSeenAt = nowMs;
      slot.cursor = slot.cursor
        ? { x: SMOOTHING * slot.cursor.x + (1 - SMOOTHING) * x, y: SMOOTHING * slot.cursor.y + (1 - SMOOTHING) * y }
        : { x, y };
      slot.trail.push({ t: nowMs, ...slot.cursor });
      while (slot.trail.length && nowMs - slot.trail[0].t > TRAIL_MS) slot.trail.shift();

      if (slot.fist.update(pose, nowMs) && this.enabled.fist) {
        this.shots.push({ ...this.aimAt(slot, nowMs - AIM_LAG_MS), source: "hand" });
      }

      slot.state = { id: j, ...slot.cursor, pose, source: "hand", dwell: this.dwellMode === "always" };
      debug.push(`hand ${j}: ${pose}${pose === "open" ? " (ready to close)" : ""} ext=${ext.map((e) => e.toFixed(1)).join("/")}`);
    });
    this.debug = debug.join("\n");
  }

  /** The cursor position at (about) time t, from the recent trail. */
  aimAt(slot, t) {
    let best = slot.trail[0] ?? slot.cursor;
    for (const p of slot.trail) if (Math.abs(p.t - t) < Math.abs(best.t - t)) best = p;
    return { x: best.x, y: best.y };
  }

  /** Feed the body pose (or null to say the hand model has the hands) for this frame. */
  updateBody(body, nowMs, width, height, vw, vh) {
    const found = body ? raisedHands(body, vw, vh, width, height) : [];
    if (!found.length) {
      this.bodyHands = [];
      return;
    }
    this.bodySeenAt = nowMs;
    this.bodyHands = found.map((f) => {
      const old = this.bodyHands.find((o) => o.id === f.id);
      return {
        id: f.id,
        x: old ? SMOOTHING * old.x + (1 - SMOOTHING) * f.x : f.x,
        y: old ? SMOOTHING * old.y + (1 - SMOOTHING) * f.y : f.y,
        source: "body", // no fingers at this distance: holding the hand over a duck shoots it
        dwell: this.dwellMode !== "never",
      };
    });
  }

  /** Shots fired since the last call (mouse clicks and hand gestures); each is {x, y, source}. */
  consumeShots() {
    const shots = this.shots;
    this.shots = [];
    return shots;
  }

  /** Current pointers: the hands when any was seen recently, then raised hands from the body pose, otherwise the mouse (for testing and no-camera setups). */
  getAll(nowMs) {
    const hands = nowMs - this.handSeenAt < 300 ? this.slots.filter((s) => s.state).map((s) => s.state) : [];
    if (hands.length) return hands;
    if (nowMs - this.bodySeenAt < 300 && this.bodyHands.length) return this.bodyHands;
    if (this.mouse.active && !this.mouse.overUi) return [{ id: "mouse", x: this.mouse.x, y: this.mouse.y, source: "mouse", dwell: false }];
    return [];
  }
}
