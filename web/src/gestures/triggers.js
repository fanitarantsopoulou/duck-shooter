// The "shoot" gesture: an open palm held over a duck that closes into a fist, like grabbing it.
// A trigger is fed one hand per frame and says whether it fired this frame; more gestures can be added as more triggers.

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
