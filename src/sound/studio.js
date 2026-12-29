import { seeded } from '../village/random';

/** A stone courtyard: how long a sound hangs in the air. It ends after a second, when hardly anything is left of it: a longer one takes browsers long to get ready. */
function courtyard(context, random) {
  const whole = context.sampleRate * 1.7, length = Math.floor(context.sampleRate * 1.05), buffer = context.createBuffer(2, length, context.sampleRate);
  for (let side = 0; side < 2; side++) {
    const data = buffer.getChannelData(side);
    let dull = 0;
    for (let i = 0; i < length; i++) {
      const left = 1 - i / whole;
      // The echo loses its brightness as it fades.
      dull += (random() * 2 - 1 - dull) * (.12 + .6 * left ** 3);
      data[i] = dull * left ** 3.2 * Math.min(1, (length - i) / length * 5);
    }
  }
  return buffer;
}

/** The echo and the noise that every performance at this sample rate shares. */
const shared = new Map();
function surroundings(context) {
  const rate = context.sampleRate;
  if (!shared.has(rate)) {
    const random = seeded(3), noise = context.createBuffer(1, rate * 2, rate), data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = random() * 2 - 1;
    shared.set(rate, { echo: courtyard(context, random), noise });
  }
  return shared.get(rate);
}

/** Somewhere to play the instruments. The same `seed` always gives the same performance. */
function studio(context, seed) {
  const { echo, noise } = surroundings(context), dry = context.createGain(), room = context.createConvolver(), wet = context.createGain();
  dry.connect(context.destination);
  room.buffer = echo; wet.gain.value = .55;
  room.connect(wet).connect(context.destination);
  return {
    context, noise, random: seeded(seed),
    /** Sends a sound to the listener, `pan` from -1 (left) to 1 (right), with some of it to the room. */
    out(node, echo, pan) {
      let last = node;
      if (pan) { const side = context.createStereoPanner(); side.pan.value = pan; last = node.connect(side); }
      last.connect(dry);
      if (echo) { const send = context.createGain(); send.gain.value = echo; last.connect(send).connect(room); }
    },
  };
}

/** Adds a recording to `sum` from sample `at` on. What runs past the end carries on at the start, so a loop has no seam. */
function lay(sum, buffer, at) {
  sum.forEach((to, side) => { const from = buffer.getChannelData(side); for (let i = 0, n = at % to.length; i < from.length; i++) { to[n] += from[i]; if (++n === to.length) n = 0; } });
}

/** The highest point, and the average power, of a recording. */
function measure(sides) {
  let peak = 0, power = 0;
  for (const data of sides) for (let i = 0; i < data.length; i++) { const v = data[i]; if (v > peak) peak = v; else if (-v > peak) peak = -v; power += v * v; }
  return { peak, power: Math.sqrt(power / sides.length / sides[0].length) };
}

const RING = 1.6;
/** Waits until the page has nothing better to do, though not for long. */
const quiet = () => new Promise(done => window.requestIdleCallback ? requestIdleCallback(done, { timeout: 500 }) : setTimeout(done, 60));
const listen = (perform, seconds, rate, seed) => { const context = new OfflineAudioContext(2, Math.ceil(seconds * rate), rate); perform(studio(context, seed)); return context.startRendering(); };

/** Plays `perform(studio)` faster than it sounds and keeps the result, so nothing has to be made up while the page draws. `loud` is its highest point. */
export async function record(perform, { seconds, loud = .8, rate = 44100, seed = 7, hurry = true }) {
  if (!hurry) await quiet();
  const buffer = await listen(perform, seconds, rate, seed), sides = [0, 1].map(side => buffer.getChannelData(side)), { peak } = measure(sides);
  if (peak) for (const data of sides) for (let i = 0; i < data.length; i++) data[i] *= loud / peak;
  return buffer;
}

/**
 * Records a loop of `parts` equal parts of `seconds` each, where `perform(studio, part)` plays one of them. Taking them
 * one at a time is many times quicker than all at once, and leaves the page time to draw. `power` is how loud it is on average.
 */
export async function recordLoop(perform, { parts = 1, seconds, power, rate = 32000 }) {
  const length = Math.round(seconds * parts * rate), loop = new AudioBuffer({ numberOfChannels: 2, length, sampleRate: rate }), sides = [0, 1].map(side => loop.getChannelData(side));
  for (let part = 0; part < parts; part++) { await quiet(); lay(sides, await listen(s => perform(s, part), seconds + RING, rate, part + 1), Math.round(part * seconds * rate)); }
  await quiet();
  const level = power / (measure(sides).power || 1);
  // The rare high peak is rounded off instead of making everything else quieter.
  for (const data of sides) for (let i = 0; i < data.length; i++) { const v = data[i] * level, high = Math.abs(v) - .6; data[i] = high > 0 ? Math.sign(v) * (.6 + .3 * Math.tanh(high / .3)) : v; }
  return loop;
}
