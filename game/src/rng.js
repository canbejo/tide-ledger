// Deterministic Mulberry32 PRNG and sampling helpers.
// Used across gameplay, headless simulation tests, and ?shot= presets.

export function createRng(seed = 7) {
  let state = (seed >>> 0) || 1;

  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  return {
    next,
    range(min, max) {
      return min + next() * (max - min);
    },
    int(min, max) {
      return Math.floor(min + next() * (max - min + 1));
    },
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    weighted(items, weightFn) {
      let total = 0;
      for (const item of items) total += Math.max(0, weightFn(item));
      if (total <= 0) return items[0];
      let roll = next() * total;
      for (const item of items) {
        roll -= Math.max(0, weightFn(item));
        if (roll <= 0) return item;
      }
      return items[items.length - 1];
    },
    getSeed() {
      return state;
    },
  };
}
