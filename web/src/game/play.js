import { Deck, shuffle } from "./deck.js";
import { duckSvg } from "../ui/duck.js";
import { boom, dust, shake } from "../ui/effects.js";

const DWELL_S = 0.3; // hold a hand over a duck this long to shoot it (only where the settings allow it)
const NEXT_ROUND_S = 2.8; // long enough to read the finished sum
const DUCKS = 4; // one right answer and three wrong ones
const LANES = [0.15, 0.32, 0.49, 0.66]; // height of each duck's flight path, as a fraction of the screen height
const SPEED = 0.09; // flight speed at the default setting, in screen widths per second (the teacher scales it)
const WRONG_RESPAWN_S = 1; // a duck that was wrong flies back in after this long
const WRONG_MESSAGES = ["Προσπάθησε ξανά!", "Σχεδόν! Δοκίμασε ξανά.", "Ωχ! Ξαναπροσπάθησε!"];
const CHEERS = ["Μπράβο!", "Σωστά!", "Εξαιρετικά!", "Τα κατάφερες!"];

/** The multiplication shooting gallery: ducks fly across the screen, each carrying a number; shoot the one with the right answer. */
export class Play {
  constructor({ els, sfx }) {
    this.sfx = sfx; // {shot(), miss(), win(), wrong()}
    this.deck = new Deck({ choices: DUCKS });
    this.els = els; // {ducks, fx, shake: [elements], prompt, question, bubble, avatar, score}
    this.ducks = [];
    this.round = null;
    this.score = 0; // questions answered right on the first try
    this.total = Infinity;
    this.asked = 0;
    this.attempts = 0;
    this.pupil = "";
    this.table = "all";
    this.onFinish = () => {};
    this.locked = false;
    this.paused = false;
    this.rounds = 0;
    this.speed = 1; // multiplier set from the teacher's speed slider
    this.nextIn = 0;
    this.bubbleIn = 0;
    this.time = 0;
    this.size = { w: innerWidth, h: innerHeight };
  }

  /** Begins a session of `rounds` questions for the (optional) pupil name; `table` is "all" or 1-10. */
  start({ rounds, name = "", table = "all" }) {
    this.score = 0;
    this.asked = 0;
    this.total = rounds;
    this.rounds = rounds;
    this.paused = false;
    this.pupil = name;
    this.table = table;
    this.deck.setTable(table);
    this.newRound();
    if (name) this.say(`Γεια σου, ${name}!`, true, 2.5);
  }

  /** Same pupil, same number of questions, from the first one. */
  restart() {
    this.stop();
    this.start({ rounds: this.rounds, name: this.pupil, table: this.table });
  }

  /** Moves on to the next question without counting this one as right. */
  skip() {
    if (!this.round) return;
    if (this.asked >= this.total) this.finish();
    else this.newRound();
  }

  stop() {
    this.pose(null);
    this.ducks.forEach((d) => d.el.remove());
    this.ducks = [];
    this.round = null;
    this.els.fx.replaceChildren();
    this.hideBubble();
  }

  resize(w, h) {
    this.size = { w, h };
    const dw = Math.min(250, Math.max(140, w * 0.15));
    for (const d of this.ducks) {
      d.w = dw;
      d.h = dw * 0.773; // the drawing is 220 x 170
      d.el.style.width = `${d.w}px`;
      d.el.style.height = `${d.h}px`;
      d.num.style.fontSize = `${d.h * (d.label.length > 2 ? 0.2 : 0.26)}px`;
    }
  }

  get ground() {
    return this.size.h * 0.7;
  }

  newRound() {
    this.pose(null);
    this.round = this.deck.next();
    this.asked += 1;
    this.attempts = 0;
    this.showScore();
    this.locked = false;
    this.els.question.textContent = `${this.round.a} × ${this.round.b} = ?`;
    this.els.prompt.hidden = false;
    this.hideBubble();

    this.ducks.forEach((d) => d.el.remove());
    const lanes = shuffle(LANES.map((_, i) => i));
    this.ducks = this.round.options.map((value, i) => {
      const dir = Math.random() < 0.5 ? 1 : -1;
      const el = document.createElement("div");
      el.className = `duck${dir < 0 ? " left" : ""}`;
      el.style.setProperty("--flap-delay", `${-Math.random() * 0.3}s`);
      el.innerHTML = `<div class="flip">${duckSvg()}</div>`;
      const num = document.createElement("span");
      num.className = "num";
      num.textContent = String(value);
      el.appendChild(num);
      this.els.ducks.appendChild(el);
      return {
        el, num, value, label: String(value), lane: lanes[i], dir, mul: 0.8 + Math.random() * 0.45, phase: Math.random() * 6.28,
        x: this.size.w * (0.12 + 0.76 * ((i + Math.random() * 0.7) / DUCKS)), cy: 0, w: 0, h: 0, dwell: 0, state: "fly", respawnIn: 0,
      };
    });
    this.resize(this.size.w, this.size.h);
  }

  /** pointers: [{id, x, y, dwell}] (any number, e.g. both hands); shots: [{x, y}] fired this frame. dt in seconds. */
  update(dt, pointers, shots = []) {
    if (this.paused) return;
    this.time += dt;
    if (this.bubbleIn > 0 && (this.bubbleIn -= dt) <= 0) this.hideBubble();
    if (this.locked) {
      if ((this.nextIn -= dt) <= 0) {
        if (this.asked >= this.total) this.finish();
        else this.newRound();
      }
      this.fly(dt);
      return;
    }
    this.fly(dt);
    this.aim(dt, pointers);
    for (const s of shots) {
      if (this.locked) break;
      const duck = this.duckAt(s.x, s.y);
      if (duck) this.hit(duck);
      else this.miss(s);
    }
  }

  /** Moves every duck along its flight path. */
  fly(dt) {
    const { w, h } = this.size;
    for (const d of this.ducks) {
      if (d.state === "down") {
        if (!this.locked && (d.respawnIn -= dt) <= 0) this.reenter(d);
        continue;
      }
      d.x += d.dir * w * SPEED * this.speed * d.mul * dt;
      if (d.dir > 0 && d.x - d.w / 2 > w) d.x = -d.w / 2; // out on one side, back in on the other
      else if (d.dir < 0 && d.x + d.w / 2 < 0) d.x = w + d.w / 2;
      d.cy = LANES[d.lane] * h + Math.sin(this.time * 2.2 + d.phase) * h * 0.008;
      d.el.style.transform = `translate(${d.x - d.w / 2}px, ${d.cy - d.h / 2}px)`;
    }
  }

  /** A duck that was shot wrongly flies back in from the edge of the screen. */
  reenter(d) {
    d.state = "fly";
    d.x = d.dir > 0 ? -d.w : this.size.w + d.w;
    d.el.style.visibility = "";
    d.el.classList.remove("enter");
    void d.el.offsetWidth;
    d.el.classList.add("enter");
  }

  /** The duck under a screen point (the closest one if several overlap), or null. */
  duckAt(x, y) {
    let best = null;
    let bestD = 1;
    for (const d of this.ducks) {
      if (d.state !== "fly") continue;
      const dx = (x - d.x) / (d.w * 0.58);
      const dy = (y - d.cy) / (d.h * 0.58);
      const dist = dx * dx + dy * dy;
      if (dist <= bestD) {
        best = d;
        bestD = dist;
      }
    }
    return best;
  }

  /** Highlights the duck under each pointer and shoots it when a pointer that allows it has stayed there for DWELL_S. */
  aim(dt, pointers) {
    const under = pointers.map((p) => this.duckAt(p.x, p.y));
    let chosen = null;
    for (const d of this.ducks) {
      const over = pointers.filter((_, k) => under[k] === d);
      d.el.classList.toggle("hover", over.length > 0);
      d.dwell = over.some((p) => p.dwell) ? d.dwell + dt : Math.max(0, d.dwell - dt * 2);
      d.el.style.setProperty("--dwell", Math.min(1, d.dwell / DWELL_S));
      if (!chosen && d.dwell >= DWELL_S) chosen = d;
    }
    if (chosen) this.hit(chosen);
  }

  miss(shot) {
    dust(this.els.fx, shot.x, shot.y);
    this.sfx?.miss();
  }

  hit(duck) {
    const good = duck.value === this.round.answer;
    duck.dwell = 0;
    duck.el.style.setProperty("--dwell", 0);
    duck.el.classList.remove("hover");
    duck.state = "down";
    duck.el.style.visibility = "hidden";
    boom(this.els.fx, duck.x, duck.cy, { good });
    shake(this.els.shake);
    this.sfx?.shot();
    if (good) {
      this.locked = true;
      this.nextIn = NEXT_ROUND_S;
      for (const d of this.ducks) if (d !== duck) d.el.classList.add("fade");
      this.els.question.textContent = `${this.round.a} × ${this.round.b} = ${this.round.answer}`;
      if (this.attempts === 0) this.score += 1;
      this.showScore();
      this.say(`${CHEERS[this.asked % CHEERS.length]} ${this.round.answer}`, true);
      setTimeout(() => this.sfx?.win(), 250); // after the bang
      this.pose("win");
    } else {
      this.attempts += 1;
      duck.respawnIn = WRONG_RESPAWN_S;
      this.say(WRONG_MESSAGES[Math.floor(Math.random() * WRONG_MESSAGES.length)], false);
      setTimeout(() => this.sfx?.wrong(), 250);
      this.pose("oops");
      this.poseTimer = setTimeout(() => this.pose(null), 1200);
    }
  }

  /** Sets the avatar's pose: "win", "oops" or null for the idle sway. */
  pose(name) {
    clearTimeout(this.poseTimer);
    const a = this.els.avatar;
    a.classList.remove("pose-win", "pose-point", "pose-oops");
    if (name) {
      void a.offsetWidth; // restart the animation if the same pose is set again
      a.classList.add(`pose-${name}`);
    }
  }

  say(text, good, seconds = good ? NEXT_ROUND_S : 2) {
    const b = this.els.bubble;
    b.textContent = text;
    b.className = good ? "good" : "";
    b.hidden = false;
    this.bubbleIn = seconds;
  }

  hideBubble() {
    this.els.bubble.hidden = true;
    this.bubbleIn = 0;
  }

  showScore() {
    const who = this.pupil ? `${this.pupil} · ` : "";
    this.els.score.textContent = `${who}Ερώτηση ${Math.min(this.asked, this.total)}/${this.total} · ⭐ ${this.score}`;
  }

  finish() {
    const result = { score: this.score, total: this.total, name: this.pupil };
    this.stop();
    this.onFinish(result);
  }
}
