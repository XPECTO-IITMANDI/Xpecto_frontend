import * as THREE from 'three';
import { json, layers, texture, unpack } from './files';

const blank = () => { const made = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255]), 1, 1); made.needsUpdate = true; return made; };

/**
 * Everything that Blender made for the island. `small` takes the pictures of half the size, for phones. Only the light of
 * the present hour is fetched; `hour(night)` gets the other one when it is wanted. `onProgress` hears how much is here, from 0 to 1.
 */
export async function loadIsland({ small, night, signal, onProgress = () => {} }) {
  let here = 0;
  const all = parts => Promise.all(parts.map(part => part.then(made => { onProgress(++here / parts.length); return made; })));
  const end = small ? '-small.webp' : '.webp', options = { signal }, light = Object.fromEntries(['still', 'near', 'far'].map(name => [name, { day: { value: blank() }, night: { value: blank() } }]));
  const hours = {}, hour = late => hours[late] ??= Promise.all(Object.keys(light).map(async name => { const when = late ? 'night' : 'day', made = await texture(`${name}-${when}${end}`, { ...options, sharp: name === 'still' ? 2 : 4 }), before = light[name][when].value; light[name][when].value = made; before.dispose(); }));
  const kinds = await json('stuff.json', signal), count = kinds.layers.length;
  const [shapes, land, people, plants, stuff, relief, masksOne, masksTwo, waves, crowd, sprites, daySky, nightSky, boat, timber, prints] = await all([
    unpack('shapes.bin', signal), unpack('land.bin', signal), unpack('people.bin', signal), unpack('plants.bin', signal), layers(`stuff${end}`, kinds.across, count, { ...options, colour: true }), layers(`relief${end}`, kinds.across, count, options),
    texture('masks-one.webp', options), texture('masks-two.webp', options), texture('waves.webp', { ...options, repeat: true }), texture(`people${end}`, options), texture(`plants${end}`, options), texture('sky-day.webp', options), texture('sky-night.webp', options), unpack('ship.bin', signal), texture(`ship${end}`, options), texture('prints.webp', options), hour(night),
  ]);
  for (const sky of [daySky, nightSky]) sky.wrapS = THREE.RepeatWrapping;
  return { boat, shapes, land, people, plants, kinds, light, hour, pictures: { stuff, relief, masksOne, masksTwo, waves, crowd, sprites, daySky, nightSky, timber, prints } };
}
