// Seeded randomness for Emberfall. Every run, map, shuffle and reward flows
// through one generator so a seed always rebuilds the same climb, which is
// also what makes the screenshot scenes reproducible.

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  // xorshift32: tiny, fast, good enough for shuffles and map carving.
  function next() {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  }
  return {
    next,
    range(lo, hi) { return lo + next() * (hi - lo); },
    int(lo, hi) { return lo + Math.floor(next() * (hi - lo + 1)); },
    chance(p) { return next() < p; },
    pick(list) { return list[Math.floor(next() * list.length)]; },
    shuffle(list) {
      const a = list.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    // Weighted choice over [value, weight] pairs.
    weighted(pairs) {
      let total = 0;
      for (const [, w] of pairs) total += w;
      let roll = next() * total;
      for (const [v, w] of pairs) { roll -= w; if (roll <= 0) return v; }
      return pairs[pairs.length - 1][0];
    },
  };
}

export function seedFromString(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// A fresh seed for a new climb when the player did not pin one in the URL.
export function randomSeed() {
  return Math.floor(Math.random() * 0xffffffff) >>> 0;
}
