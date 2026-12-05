import test from "node:test";
import assert from "node:assert/strict";
import { Deck, nearMisses } from "../src/game/deck.js";
import { PinchDetector } from "../src/gestures/pinch.js";
import { FistTrigger, GunTrigger } from "../src/gestures/triggers.js";
import { L, classifyPose, fingerExtensions, isGun, palmCenter, thumbReach } from "../src/gestures/geometry.js";

test("deck: every question is a real product with 4 distinct options including the answer", () => {
  const deck = new Deck();
  for (let i = 0; i < 300; i++) {
    const { a, b, answer, options } = deck.next();
    assert.equal(answer, a * b);
    assert.ok(a >= 1 && a <= 10 && b >= 1 && b <= 10);
    assert.equal(options.length, 4);
    assert.equal(new Set(options).size, 4);
    assert.ok(options.includes(answer));
    assert.ok(options.every((o) => Number.isInteger(o) && o >= 1 && o <= 100));
  }
});

test("deck: one pass deals all 100 questions exactly once", () => {
  const deck = new Deck();
  const seen = new Set();
  for (let i = 0; i < 100; i++) {
    const { a, b } = deck.next();
    seen.add(`${a}x${b}`);
  }
  assert.equal(seen.size, 100);
});

test("deck: a single table only asks that table, whichever side it is written on", () => {
  const deck = new Deck({ table: 7 });
  const bs = new Set();
  for (let i = 0; i < 10; i++) {
    const { a, b } = deck.next();
    assert.ok(a === 7 || b === 7, `${a} x ${b}`);
    bs.add(a === 7 ? b : a);
  }
  assert.equal(bs.size, 10); // 7 x 1 .. 7 x 10, each once
});

test("deck: the same question is never asked twice in a row, even across passes", () => {
  const deck = new Deck({ table: 3, rng: () => 0.5 });
  let last = null;
  for (let i = 0; i < 50; i++) {
    const { a, b } = deck.next();
    const key = `${a}x${b}`;
    assert.notEqual(key, last);
    last = key;
  }
});

test("near misses are products with one factor off by one or two, never the answer", () => {
  const misses = nearMisses(6, 7);
  assert.ok(misses.includes(35) && misses.includes(48) && misses.includes(36) && misses.includes(49));
  assert.ok(!misses.includes(42));
  assert.ok(nearMisses(10, 10).every((n) => n <= 100));
});

test("pinch: hysteresis and release debounce", () => {
  const p = new PinchDetector({ start: 0.3, release: 0.45, releaseFrames: 3 });
  assert.equal(p.update(0.5), false);
  assert.equal(p.update(0.2), true);
  assert.equal(p.update(0.4), true); // between thresholds stays active
  assert.equal(p.update(0.6), true);
  assert.equal(p.update(0.6), true);
  assert.equal(p.update(0.6), false); // third open frame releases
  assert.equal(p.update(null), false);
});

// --- hand shapes built from landmarks: wrist at the origin, middle MCP at distance 1 ---
function hand({ index = 2, middle = 2, ring = 2, pinky = 2, thumb = [0.9, 0.6, 0] } = {}) {
  const lm = Array.from({ length: 21 }, () => ({ x: 0, y: 0, z: 0 }));
  const finger = (mcp, tip, x, ext) => {
    lm[mcp] = { x, y: -1, z: 0 }; // base of the finger
    lm[tip] = { x, y: -ext * Math.hypot(1, x) * 0.9 - 0.1, z: 0 };
  };
  finger(L.INDEX_MCP, L.INDEX_TIP, -0.3, index);
  finger(L.MIDDLE_MCP, L.MIDDLE_TIP, 0, middle);
  finger(L.RING_MCP, L.RING_TIP, 0.3, ring);
  finger(L.PINKY_MCP, L.PINKY_TIP, 0.55, pinky);
  lm[L.THUMB_TIP] = { x: thumb[0], y: -thumb[1], z: thumb[2] };
  return lm;
}

test("finger gun: index out, other fingers folded; an open hand or a fist is not a gun", () => {
  assert.ok(isGun(fingerExtensions(hand({ index: 2, middle: 1, ring: 1, pinky: 1 }))));
  assert.ok(!isGun(fingerExtensions(hand())));
  assert.ok(!isGun(fingerExtensions(hand({ index: 1, middle: 1, ring: 1, pinky: 1 }))));
  assert.equal(classifyPose(fingerExtensions(hand())), "open");
  assert.equal(classifyPose(fingerExtensions(hand({ index: 1, middle: 1, ring: 1, pinky: 1 }))), "fist");
});

test("thumb reach is large with the thumb out and small with it folded against the index finger", () => {
  const out = thumbReach(hand({ thumb: [0.9, 0.5, 0] }));
  const folded = thumbReach(hand({ thumb: [-0.2, 0.9, 0] }));
  assert.ok(out > 0.8, out);
  assert.ok(folded < 0.55, folded);
});

test("palm centre is the average of the wrist and the finger bases", () => {
  const image = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.5, z: 0 }));
  image[L.WRIST] = { x: 0.4, y: 0.9, z: 0 };
  const c = palmCenter(image);
  assert.ok(Math.abs(c.x - 0.48) < 1e-9 && Math.abs(c.y - 0.58) < 1e-9);
});

test("gun trigger: fires once when the thumb drops, not while it stays up or down", () => {
  const g = new GunTrigger();
  let t = 0;
  const step = (gun, reach) => g.update(gun, reach, (t += 33));
  assert.equal(step(true, 1.0), false); // cocked
  assert.equal(step(true, 0.7), false); // between thresholds
  assert.equal(step(true, 0.4), true); // thumb down: bang
  assert.equal(step(true, 0.4), false); // still down: nothing more
  for (let i = 0; i < 12; i++) step(true, 0.4); // held down past the cooldown
  assert.equal(step(true, 0.3), false); // never re-cocked, so no second shot
  assert.equal(step(true, 1.0), false);
  assert.equal(step(true, 0.4), true); // cocked again, fires again
});

test("gun trigger: a thumb that is down from the start, or a hand that is not a gun, never fires", () => {
  const g = new GunTrigger();
  let t = 0;
  assert.equal(g.update(true, 0.3, (t += 33)), false);
  assert.equal(g.update(false, 1.0, (t += 500)), false);
  assert.equal(g.update(false, 0.3, (t += 33)), false);
});

test("gun trigger: still fires if the index curls a hair as the thumb drops", () => {
  const g = new GunTrigger();
  assert.equal(g.update(true, 1.0, 1000), false);
  assert.equal(g.update(false, 0.4, 1060), true); // within the grace period
});

test("fist trigger: an open palm that closes fires once; a fist that was never open does not", () => {
  const f = new FistTrigger();
  assert.equal(f.update("fist", 0), false);
  for (let t = 100; t <= 400; t += 33) assert.equal(f.update("open", t), false);
  assert.equal(f.update("other", 450), false); // closing
  assert.equal(f.update("fist", 500), true);
  assert.equal(f.update("fist", 540), false); // staying closed does not shoot again
  assert.equal(f.update("fist", 2000), false);
});

test("fist trigger: ignores an open hand that flickers for one frame, and a slow close", () => {
  const f = new FistTrigger();
  f.update("open", 1000);
  assert.equal(f.update("fist", 1033), false); // open for only one frame
  const s = new FistTrigger();
  for (let t = 0; t <= 300; t += 33) s.update("open", t);
  assert.equal(s.update("fist", 2000), false); // closed a second and a half later: too slow
});
