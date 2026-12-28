import { destinations } from './village/destinations';

/**
 * The story that joins the pages: a storm has put out the great lamp of Kamand, and every place on the island holds one
 * of its sparks. Barfi, a snow leopard cub, tells it. `id` is the place in village/destinations.js.
 */
const CHAPTERS = [
  ['home', 'The lamp goes out', 'Last night a storm blew out the great lamp of Kamand, and its sparks scattered over the island. This is the first one. Will you help me find the rest?'],
  ['events', 'Robots at dawn', 'I followed a glow to the arena and found two robots fighting over a spark. I took it while they argued. The contests in here are for you.'],
  ['workshops', 'How to hold a spark', 'Ouch, sparks are hot! The makers in this yard showed me how to carry one. They can teach you a thing or two as well.'],
  ['mess', 'Light in the soup', 'Something in that pot is glowing, and I don’t think it’s the chilli. Eat something while I fish it out. We have a long walk ahead.'],
  ['accommodations', 'Camp at dusk', 'It’s getting dark, so we camp here. A spark kept our fire going all night and didn’t burn a single log.'],
  ['pronites', 'Follow the drums', 'I can’t sleep. Can you? There’s music behind the trees, and a spark is dancing right in front of the stage.'],
  ['map', 'The whole valley', 'Good morning! From up here you can see every path, and the lamp on its hill. There was a spark hiding under the map.'],
  ['merchandise', 'A fair trade', 'The shopkeeper had this spark on the shelf with a price on it. We agreed on a swap: one spark for one very good hug.'],
  ['gallery', 'Caught on camera', 'Nobody believed we would come this far, so I asked for a photo. Look closely. There’s a spark behind the lens.'],
  ['sponsors', 'Oil for the lamp', 'A lamp needs more than sparks. These are the friends who keep it filled, and they looked after a spark for us.'],
  ['ambassadors', 'Calling every college', 'A signal from this tower reaches every college. Send one! We could use more hands for the last climb.'],
  ['team', 'The lamp keepers', 'These people look after the lamp all year. They heard we were coming and left a spark on the doorstep.'],
  ['account', 'A name in stone', 'Every explorer has a place at this altar, and there’s one for you too. Look under the shield. That’s where I found the spark.'],
  ['qrs', 'The way in', 'This spark was at the gate all along, waiting to welcome you to the fest. Once you have them all, look up at the lamp.'],
];

export const chapters = CHAPTERS.map(([id, name, line], i) => ({ id, number: i + 1, name, line, place: destinations.find(place => place.id === id) }));
export const chapterOf = id => chapters.find(chapter => chapter.id === id);

/** The first chapter after `id` whose spark is still missing, going round to the start; undefined when all are found. */
export function nextChapter(found, id) {
  const from = chapters.findIndex(chapter => chapter.id === id) + 1;
  return [...chapters.slice(from), ...chapters.slice(0, from)].find(chapter => chapter.id !== id && !found.includes(chapter.id));
}
