import { FAR_SPAN, mapRelative, raisedHands, reference } from "./gestures/body-pointer.js";
import { PinchDetector } from "./gestures/pinch.js";
import { FistTrigger, GunTrigger } from "./gestures/triggers.js";
import { classifyPose, fingerExtensions, indexCurled, indexTip, isGun, palmCenter, pinchDistance, pinchPoint, thumbReach } from "./gestures/geometry.js";

const SMOOTHING = 0.35; // EMA weight of the previous cursor position
const MARGIN_X = 0.12; // the outer part of the camera view is unreachable with the hand; stretch the rest to the screen
const MARGIN_Y = 0.1;
const clamp01 = (v) => Math.min(1, Math.max(0, v));

const MATCH_FRACTION = 0.35; // a hand keeps its slot if it moved less than this fraction of the screen width since the last frame
const PINCH_AIM = 0.5; // thumb-index distance (palm units) below which the aim point moves to the pinch
// The hand moves a little while it fires (the gun kicks up, a fist closes), so the shot goes where the cursor was just before.
const AIM_LAG_MS = { gun: 130, fist: 150, pinch: 80 };
const TRAIL_MS = 400;

/**
 * The game's pointers, each {id, x, y, source, dwell} in screen pixels: up to two hands, or the mouse when no hand is seen.
 * Shots are separate events (consumeShots): {x, y, source}.
 */
export class Pointer {
  constructor(target) {
    // One slot per hand; a hand is matched to the slot it was nearest to in the previous frame.
    this.slots = [0, 1].map(() => ({ pinch: new PinchDetector(), gun: new GunTrigger(), fist: new FistTrigger(), wasPinching: false, cursor: null, trail: [], state: null }));
    this.enabled = { gun: true, fist: true, pinch: true }; // which gestures shoot (teacher settings)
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
      const gun = isGun(ext);
      const blocked = pose === "fist" || indexCurled(ext); // in a fist the thumb rests on the index finger; that is not a pinch
      // Aim with the fingertip of a finger gun, the pinch point of a pinch, otherwise the middle of the palm.
      const p = gun ? indexTip(hand.image) : !blocked && pinchDistance(hand.world) < PINCH_AIM ? pinchPoint(hand.image) : palmCenter(hand.image);
      const pos = far
        ? mapRelative(p, this.ref, this.vw, this.vh, width, height)
        : {
            x: clamp01((1 - p.x - MARGIN_X) / (1 - 2 * MARGIN_X)) * width, // 1 - x: selfie view
            y: clamp01((p.y - MARGIN_Y) / (1 - 2 * MARGIN_Y)) * height,
          };
      return { hand, ext, pose, gun, blocked, x: pos.x, y: pos.y };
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
        slot.pinch.update(null);
        slot.gun.reset();
        slot.fist.reset();
        slot.wasPinching = false;
        slot.cursor = null;
        slot.trail = [];
        slot.state = null;
        return;
      }
      const { hand, ext, pose, gun, blocked, x, y } = items[i];
      this.handSeenAt = nowMs;
      slot.cursor = slot.cursor
        ? { x: SMOOTHING * slot.cursor.x + (1 - SMOOTHING) * x, y: SMOOTHING * slot.cursor.y + (1 - SMOOTHING) * y }
        : { x, y };
      slot.trail.push({ t: nowMs, ...slot.cursor });
      while (slot.trail.length && nowMs - slot.trail[0].t > TRAIL_MS) slot.trail.shift();

      const reach = thumbReach(hand.world);
      const pinching = slot.pinch.update(blocked ? Infinity : pinchDistance(hand.world));
      const fired = [];
      if (slot.gun.update(gun, reach, nowMs) && this.enabled.gun) fired.push("gun");
      if (slot.fist.update(pose, nowMs) && this.enabled.fist) fired.push("fist");
      if (pinching && !slot.wasPinching && this.enabled.pinch) fired.push("pinch");
      slot.wasPinching = pinching;
      if (fired.length) {
        const at = this.aimAt(slot, nowMs - Math.max(...fired.map((k) => AIM_LAG_MS[k])));
        this.shots.push({ ...at, source: "hand", by: fired[0] });
      }

      slot.state = { id: j, ...slot.cursor, pose, gun, source: "hand", dwell: this.dwellMode === "always" };
      debug.push(`hand ${j}: ${gun ? "gun" : pose} ext=${ext.map((e) => e.toFixed(1)).join("/")} thumb=${reach.toFixed(2)}${slot.gun.armed ? " ARMED" : ""} pinch=${pinchDistance(hand.world).toFixed(2)}`);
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
