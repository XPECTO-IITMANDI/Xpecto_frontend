export const TAU = Math.PI * 2;

/** Repeatable pseudo-random numbers, so the village looks the same on every visit. */
export function seeded(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
