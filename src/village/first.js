/**
 * What the island needs before it can be shown, for everyone. index.html asks for these before the code is here (see
 * vite.config.js). What few would miss in the first moment comes after them: see `second` in island.js.
 */
export const FIRST = night => [
  'shapes.bin', 'people.bin', 'land.bin', 'plants.bin', 'stuff.json', 'masks-one.webp', 'masks-two.webp', 'waves.webp', 'sky-day.avif', 'sky-night.webp',
  ...['stuff', 'plants', 'people', ...['still', 'near', 'far'].map(name => `${name}-${night ? 'night' : 'day'}`)].map(name => `${name}-small.avif`),
];
