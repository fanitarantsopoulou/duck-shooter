// The "ΜΠΟΥΜ!" when a duck is hit: a comic burst, confetti and feathers, a little screen shake. Cartoon only: nothing gets hurt.
// Pieces are plain DOM elements animated with the Web Animations API and removed when they finish.

const WORDS = ["ΜΠΟΥΜ!", "ΜΠΑΜ!", "ΠΑΦ!"];
const CONFETTI = ["#ff4d6d", "#ffd93b", "#4cc9f0", "#7ed957", "#ff9f1c", "#b388ff"];
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const rand = (a, b) => a + Math.random() * (b - a);

function piece(layer, x, y, css, text = "") {
  const el = document.createElement("div");
  el.className = "bit";
  el.style.cssText = `left:${x}px;top:${y}px;${css}`;
  el.textContent = text;
  layer.appendChild(el);
  return el;
}

function fly(el, dx, dy, { spin = 360, ms = 900, fall = 140 } = {}) {
  const a = el.animate(
    [
      { transform: "translate(-50%, -50%) scale(0.3) rotate(0deg)", opacity: 1 },
      { transform: `translate(calc(-50% + ${dx * 0.75}px), calc(-50% + ${dy}px)) scale(1) rotate(${spin / 2}deg)`, opacity: 1, offset: 0.45 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy + fall}px)) scale(0.8) rotate(${spin}deg)`, opacity: 0 },
    ],
    { duration: ms, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)", fill: "forwards" },
  );
  a.onfinish = () => el.remove();
}

/** good: colourful confetti and stars; otherwise feathers and a grey puff of smoke ("oops"). */
export function boom(layer, x, y, { good = true } = {}) {
  const star = document.createElement("div");
  star.className = `boom ${good ? "good" : "bad"}`;
  star.style.cssText = `left:${x}px;top:${y}px`;
  star.innerHTML = `<span>${pick(WORDS)}</span>`;
  layer.appendChild(star);
  setTimeout(() => star.remove(), 900);

  const n = good ? 26 : 16;
  for (let i = 0; i < n; i++) {
    const angle = rand(0, Math.PI * 2);
    const dist = rand(70, good ? 210 : 150);
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist - 40;
    if (i % 3 === 0) {
      // a feather
      const el = piece(layer, x, y, `width:${rand(12, 20)}px;height:${rand(26, 40)}px;border-radius:50% 50% 50% 50% / 70% 70% 30% 30%;background:${pick(["#fff", "#ffe98a", "#fff6c9"])};box-shadow:inset -2px 0 0 rgba(0,0,0,0.12)`);
      fly(el, dx, dy, { spin: rand(-540, 540), ms: rand(900, 1300), fall: 220 });
    } else if (good && i % 3 === 1) {
      const el = piece(layer, x, y, `font-size:${rand(22, 34)}px;color:${pick(CONFETTI)};line-height:1`, "★");
      fly(el, dx, dy, { spin: rand(-360, 360), ms: rand(800, 1100) });
    } else if (good) {
      const el = piece(layer, x, y, `width:${rand(8, 14)}px;height:${rand(14, 22)}px;background:${pick(CONFETTI)};border-radius:2px`);
      fly(el, dx, dy, { spin: rand(-720, 720), ms: rand(900, 1300), fall: 200 });
    } else {
      const s = rand(26, 46);
      const el = piece(layer, x, y, `width:${s}px;height:${s}px;border-radius:50%;background:rgba(150,150,160,0.75)`);
      fly(el, dx * 0.6, dy * 0.6, { spin: 0, ms: rand(700, 1000), fall: -20 });
    }
  }
}

/** A shot that hit nothing: just a little dust. */
export function dust(layer, x, y) {
  for (let i = 0; i < 5; i++) {
    const s = rand(10, 20);
    const el = piece(layer, x, y, `width:${s}px;height:${s}px;border-radius:50%;background:rgba(255,255,255,0.8)`);
    fly(el, rand(-30, 30), rand(-30, 10), { spin: 0, ms: rand(350, 550), fall: -10 });
  }
}

/** A short jolt of the given elements (the background and the ducks), like the bang of a shot. */
export function shake(els) {
  for (const el of els) {
    el.animate(
      [{ translate: "0 0" }, { translate: "-7px 4px" }, { translate: "6px -4px" }, { translate: "-3px 2px" }, { translate: "0 0" }],
      { duration: 220, easing: "ease-out" },
    );
  }
}
