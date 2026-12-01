// Deterministic seeded random numbers (mulberry32) for weather, aphids and orders.
export function createRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomInt(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

export function pickRandom(random, items) {
  return items[Math.floor(random() * items.length)];
}
