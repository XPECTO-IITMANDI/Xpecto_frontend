import * as THREE from 'three';
import { json, layers, rest, stack, texture, unpack } from './files';
import { FIRST } from './first';

const blank = () => { const made = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255]), 1, 1); made.needsUpdate = true; return made; };
/** Surfaces without bumps, neither shiny nor dull. */
const flat = many => stack(new Uint8Array(Array.from({ length: many }, () => [128, 128, 170, 255]).flat()), 1, many);

/**
 * Everything that Blender made for the island, in three waves. The first is light, so that everyone gets in quickly:
 * pictures at half their size and plain bodies. `second()` brings the bumps of all surfaces, the ships and the gallery's
 * photographs, and `finer()` sharp pictures and fine bodies for large screens. Only the light of the
 * present hour is fetched; `hour(night)` gets the other one when it is wanted. `onProgress` hears how much of the first
 * wave is here, from 0 to 1.
 */
export async function loadIsland({ night, signal, onProgress = () => {} }) {
  let here = 0;
  const many = FIRST(night).length, count = async part => { const made = await part; onProgress(Math.min(1, ++here / many)); return made; }, options = { signal };
  const lit = name => ({ ...options, sharp: name === 'still' ? 2 : 4 }), light = Object.fromEntries(['still', 'near', 'far'].map(name => [name, { day: { value: blank() }, night: { value: blank() } }]));
  const hours = {}, hour = late => hours[late] ??= Promise.all(Object.keys(light).map(async name => { const when = late ? 'night' : 'day', made = await count(texture(`${name}-${when}-small.avif`, lit(name))), before = light[name][when].value; light[name][when].value = made; before.dispose(); })).catch(error => { delete hours[late]; throw error; });
  const kinds = await count(json('stuff.json', signal)), many_ = kinds.layers.length;
  const [shapes, land, people, plants, stuff, masksOne, masksTwo, waves, crowd, sprites, daySky, nightSky] = await Promise.all([
    ...['shapes', 'land', 'people', 'plants'].map(name => unpack(`${name}.bin`, signal)), layers('stuff-small.avif', kinds.across, many_, { ...options, colour: true }),
    texture('masks-one.webp', options), texture('masks-two.webp', options), texture('waves.webp', { ...options, repeat: true }), ...['people-small.avif', 'plants-small.avif', 'sky-day.avif', 'sky-night.webp'].map(file => texture(file, options)), hour(night),
  ].map((part, i, { length }) => i < length - 1 ? count(part) : part));
  for (const sky of [daySky, nightSky]) sky.wrapS = THREE.RepeatWrapping;
  rest();
  const relief = flat(many_), prints = blank(), pictures = { stuff, relief, masksOne, masksTwo, waves, crowd, sprites, daySky, nightSky, prints };

  let fine = null;
  /** Puts a new picture where the one called `name` was. */
  const better = (use, name, made) => use({ made, old: () => pictures[name] }).then(() => { pictures[name] = made; });
  /** The sharp light of one hour. */
  const sharpen = async late => { await hour(late); for (const name of Object.keys(light)) { const when = late ? 'night' : 'day', made = await texture(`${name}-${when}.avif`, lit(name)); await fine({ made, old: () => light[name][when].value }); } };
  return {
    shapes, land, people, plants, kinds, light, pictures,
    async hour(late) { const fresh = !hours[late]; await hour(late); if (fine && fresh) sharpen(late).catch(() => { /* The light picture stays. */ }); },
    /**
     * Fetches the second wave. `use(change)` gets each change to the picture: a function, or { made, old, done } where the
     * texture `made` takes the place of `old()`. Both may cost a picture or two, so they should wait until nobody would notice;
     * the promise that `use` returns says when it is done.
     * `onShip` gets the ship.
     */
    async second(use, onShip) {
      const [bumps, photos, boat, timber] = await Promise.all([layers('relief-small.avif', kinds.across, many_, options), texture('prints-small.avif', options), unpack('ship.bin', signal), texture('ship-small.avif', options)]);
      pictures.timber = timber;
      await Promise.all([better(use, 'relief', bumps), better(use, 'prints', photos), use(() => onShip(boat))]);
      rest();
    },
    /** Fetches the third wave, one part after another: nothing else has to wait for it, and big pictures don't pile up in memory. `onBodies` gets the fine bodies. */
    async finer(late, use, onBodies) {
      fine = use;
      const bodies = await unpack('people-fine.bin', signal); await use(() => onBodies(bodies));
      await better(use, 'crowd', await texture('people.avif', options));
      for (const name of ['stuff', 'relief']) await better(use, name, await layers(`${name}.avif`, kinds.across, many_, { ...options, colour: name === 'stuff' }));
      await sharpen(late);
      for (const [name, file] of [['sprites', 'plants'], ['timber', 'ship'], ['prints', 'prints']]) await better(use, name, await texture(`${file}.avif`, options));
      rest();
    },
  };
}
