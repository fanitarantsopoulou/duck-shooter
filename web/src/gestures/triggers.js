// "Shoot" gestures. Each trigger is fed one hand per frame and says whether it fired this frame.
// Several can be enabled at once (the teacher chooses in the settings), so a pupil can use whichever is comfortable.

/** Finger gun: with the index pointing and the thumb up, lowering the thumb (the hammer) fires. */
export class GunTrigger {
  constructor({ up = 0.8, down = 0.55, graceMs = 150, cooldownMs = 350 } = {}) {
    if (down >= up) throw new Error("down threshold must be below up threshold");
    Object.assign(this, { up, down, graceMs, cooldownMs });
    this.reset();
  }

  /** gun: is the hand in the finger-gun pose; reach: thumbReach(); returns true on the frame the thumb drops. */
  update(gun, reach, nowMs) {
    if (gun) this.lastGunAt = nowMs;
    const inGun = nowMs - this.lastGunAt <= this.graceMs; // the index may curl a little as the thumb drops
    if (!inGun || reach == null) {
      this.armed = false;
      return false;
    }
    if (reach > this.up) this.armed = true;
    if (this.armed && reach < this.down && nowMs - this.lastFireAt > this.cooldownMs) {
      this.armed = false;
      this.lastFireAt = nowMs;
      return true;
    }
    return false;
  }

  reset() {
    this.armed = false;
    this.lastGunAt = -Infinity;
    this.lastFireAt = -Infinity;
  }
}

/** Open palm closing into a fist (like grabbing the duck) fires. */
export class FistTrigger {
  constructor({ windowMs = 700, minOpenMs = 100, cooldownMs = 500 } = {}) {
    Object.assign(this, { windowMs, minOpenMs, cooldownMs });
    this.reset();
  }

  update(pose, nowMs) {
    if (pose === "open") {
      if (nowMs - this.lastOpenAt > this.windowMs) this.openSince = nowMs; // a fresh opening
      this.lastOpenAt = nowMs;
      return false;
    }
    if (pose === "fist" && nowMs - this.lastOpenAt <= this.windowMs && this.lastOpenAt - this.openSince >= this.minOpenMs && nowMs - this.lastFireAt > this.cooldownMs) {
      this.lastOpenAt = -Infinity; // must open again before the next shot
      this.lastFireAt = nowMs;
      return true;
    }
    return false;
  }

  reset() {
    this.openSince = -Infinity;
    this.lastOpenAt = -Infinity;
    this.lastFireAt = -Infinity;
  }
}
