export interface Prng {
  next(): number;
  range(min: number, max: number): number;
  int(min: number, maxInclusive: number): number;
  pick<T>(items: readonly T[]): T;
  gaussian(): number;
}

/**
 * Deterministic Mulberry32 PRNG so every generated EKG can be reproduced
 * or varied cleanly on demand.
 */
export function createPrng(seed: number): Prng {
  let state = seed >>> 0;
  if (state === 0) state = 0x9e3779b9;

  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const range = (min: number, max: number): number => min + next() * (max - min);

  const int = (min: number, maxInclusive: number): number =>
    Math.floor(range(min, maxInclusive + 0.999999));

  const pick = <T>(items: readonly T[]): T => items[Math.floor(next() * items.length)];

  const gaussian = (): number => {
    const u1 = Math.max(1e-7, next());
    const u2 = next();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  };

  return { next, range, int, pick, gaussian };
}
