// Question logic (the multiplication table, 1 to 10), free of any DOM so it can be unit tested.

export function shuffle(items, rng = Math.random) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const NUMBERS = Array.from({ length: 10 }, (_, i) => i + 1);

/** Wrong answers a pupil could plausibly pick: one factor off by one or two. */
export function nearMisses(a, b) {
  const out = new Set();
  for (const d of [-1, 1, -2, 2]) {
    if (a + d >= 1 && a + d <= 10) out.add((a + d) * b);
    if (b + d >= 1 && b + d <= 10) out.add(a * (b + d));
  }
  out.delete(a * b);
  return [...out];
}

/** Deals every question once per pass, in random order, never repeating one back to back across passes. */
export class Deck {
  /** table: "all" for 1x1 .. 10x10, or a number 1-10 for just that table. */
  constructor({ rng = Math.random, choices = 4, table = "all" } = {}) {
    this.rng = rng;
    this.choices = choices;
    this.setTable(table);
  }

  setTable(table) {
    this.table = table === "all" ? "all" : Number(table);
    this.queue = [];
    this.last = null;
  }

  pairs() {
    if (this.table === "all") return NUMBERS.flatMap((a) => NUMBERS.map((b) => [a, b]));
    return NUMBERS.map((b) => (this.rng() < 0.5 ? [this.table, b] : [b, this.table]));
  }

  next() {
    if (!this.queue.length) {
      this.queue = shuffle(this.pairs(), this.rng);
      if (this.last && this.queue.length > 1 && this.same(this.queue[this.queue.length - 1], this.last)) this.queue.reverse();
    }
    const [a, b] = this.queue.pop();
    this.last = [a, b];
    const answer = a * b;
    const options = new Set([answer]);
    for (const n of shuffle(nearMisses(a, b), this.rng)) if (options.size < this.choices - 1) options.add(n); // mostly look-alikes...
    while (options.size < this.choices) options.add(NUMBERS[Math.floor(this.rng() * 10)] * NUMBERS[Math.floor(this.rng() * 10)]); // ...and a random one
    return { a, b, answer, options: shuffle([...options], this.rng) };
  }

  same(p, q) {
    return p[0] === q[0] && p[1] === q[1];
  }
}
