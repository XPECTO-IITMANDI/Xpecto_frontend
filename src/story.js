import { destinations } from './village/destinations';

/**
 * The story that joins the pages, in three acts. The great lamp of Kamand, whose lighting begins the fest, has gone out
 * in a storm, and its sparks are scattered over the island. Barfi, a snow leopard cub, leads the way to them. Then the
 * storm turns out to be no weather, and the lamp turns out to have gone out because of Barfi. The keepers forgive, the
 * colleges are called, and the last spark is the visitor. `id` is the place in village/destinations.js.
 */
const CHAPTERS = [
  // The dark.
  ['home', 'The lamp goes out', 'Every year the great lamp of Kamand is lit, and that night the fest begins. Last night a storm with no rain blew it out, and its sparks flew all over the island. I caught this one. Without the rest the valley stays dark. Will you help me?'],
  ['events', 'Robots at dawn', 'A spark fell in the arena, and two robots have been fighting over it since dawn. I took it while they argued. They say a spark goes to whoever builds the best thing. No wonder everyone fights so hard in here.'],
  ['workshops', 'How to hold a spark', 'Ouch, sparks are hot! The makers in this yard showed me the trick: you don’t hold a spark, you build something around it. Then it stays. They can teach you too.'],
  ['mess', 'Light in the soup', 'Something in that pot is glowing, and I don’t think it’s the chilli. Eat while I fish it out. We have a long way to go, and the storm is still out there, circling the lamp.'],
  // The storm.
  ['accommodations', 'What the storm is', 'We camp here tonight. By the fire an old keeper told me what the storm is. It isn’t weather. It comes when the valley stops making things, and it grows in the dark. I didn’t sleep much.'],
  ['pronites', 'Follow the drums', 'The storm can’t stand music. When the drums start on this stage it backs away, just a little. There’s a spark dancing right in front of the speakers. Grab it, and stay for a song.'],
  ['map', 'Halfway', 'From up here you can see every path, and the storm, coiled round the lamp on its hill. It’s waiting for us. There was a spark under the map. That makes half. We can do this.'],
  ['merchandise', 'A fair trade', 'The shopkeeper had this spark on a shelf with a price on it. We agreed on a swap: one spark for one very good hug. Don’t tell anyone how cheap it was.'],
  ['gallery', 'Caught on camera', 'The photographer showed me a picture from the night of the storm. Someone is on top of the lamp, just before it went out. Small. White. A long tail. That’s me. I have to tell you something.'],
  ['sponsors', 'What I did', 'I climbed the lamp to see the sparks up close, and I knocked its glass loose. The storm got in because of me. You can go home if you like… You’re still here? These friends kept a spark safe for us anyway.'],
  // The light.
  ['ambassadors', 'Calling every college', 'The keepers say a lamp this big was never lit by one pair of paws. So we call for help. A signal from this tower reaches every college in the country. Send it, and they will come.'],
  ['team', 'The lamp keepers', 'I was scared to face the keepers. But every one of them once broke something that mattered, and that’s how they learned to build. They left a spark on the doorstep, with a note: “Come home.”'],
  ['account', 'A name in stone', 'This altar holds the name of everyone who ever lit the lamp. There’s an empty space at the end, just your size. Put your name there. The spark was under the shield.'],
  ['qrs', 'The last spark', 'I looked everywhere for the last spark, and then I understood. It was never lost. It’s the one walking in through this gate: you. Scan in, and let’s go and light the lamp.'],
];

export const chapters = CHAPTERS.map(([id, name, line], i) => ({ id, number: i + 1, name, line, place: destinations.find(place => place.id === id) }));
export const chapterOf = id => chapters.find(chapter => chapter.id === id);

/** The first chapter after `id` whose spark is still missing, going round to the start; undefined when all are found. */
export function nextChapter(found, id) {
  const from = chapters.findIndex(chapter => chapter.id === id) + 1;
  return [...chapters.slice(from), ...chapters.slice(0, from)].find(chapter => chapter.id !== id && !found.includes(chapter.id));
}
