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

/**
 * A great hall, where the film score is played: the first echoes come back off the walls after a moment, and the rest
 * hangs for three seconds, growing darker. Each side of the room sounds a little different, which makes it wide.
 */
export const HALL = 3.2;
function hall(context, random) {
  const rate = context.sampleRate, length = Math.floor(rate * HALL), buffer = context.createBuffer(2, length, rate), gap = Math.floor(rate * .024);
  for (let side = 0; side < 2; side++) {
    const data = buffer.getChannelData(side);
    let dull = 0;
    for (let i = gap; i < length; i++) {
      const t = (i - gap) / rate;
      dull += (random() * 2 - 1 - dull) * (.2 + .6 * Math.exp(-t * 2.2));
      data[i] = dull * Math.exp(-t * 2.3) * Math.min(1, t / .05 + .3) * Math.min(1, (length - i) / (rate * .4));
    }
    // A few strong early echoes, off the nearest walls.
    for (const [late, loud] of [[.011, .5], [.019, .35], [.031, .3], [.047, .22]]) data[Math.floor(rate * (late + side * .003))] += loud * (side ? -1 : 1);
  }
  return buffer;
}

/** The echoes and the noise that every performance at this sample rate shares. */
const shared = new Map();
function surroundings(context) {
  const rate = context.sampleRate;
  if (!shared.has(rate)) {
    const random = seeded(3), noise = context.createBuffer(1, rate * 2, rate), data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = random() * 2 - 1;
    shared.set(rate, { echo: courtyard(context, random), noise, hall: null });
  }
  const it = shared.get(rate);
  // Only the score needs the hall.
  it.hall ??= { get buffer() { return (it.hallBuffer ??= hall(context, seeded(11))); } };
  return it;
}

/**
 * Somewhere to play the instruments. The same `seed` always gives the same performance. `space` is where: the
 * 'courtyard', the 'hall', or 'apart', which keeps what goes to the room on two channels of its own, so that
 * recordLoop() can add the hall to a whole loop at once.
 */
function studio(context, seed, space = 'courtyard') {
  const { echo, noise, hall: great } = surroundings(context), dry = context.createGain(), send = context.createGain();
  if (space === 'apart') {
    // A sound from the middle must reach both sides before the channels are pulled apart.
    for (const bus of [dry, send]) Object.assign(bus, { channelCount: 2, channelCountMode: 'explicit', channelInterpretation: 'speakers' });
    const merge = context.createChannelMerger(4);
    [dry, send].forEach((bus, n) => { const split = context.createChannelSplitter(2); bus.connect(split); split.connect(merge, 0, n * 2); split.connect(merge, 1, n * 2 + 1); });
    merge.connect(context.destination);
  } else {
    const room = context.createConvolver(), wet = context.createGain();
    dry.connect(context.destination);
    room.buffer = space === 'hall' ? great.buffer : echo; wet.gain.value = space === 'hall' ? .7 : .55;
    send.connect(room).connect(wet).connect(context.destination);
  }
  return {
    context, noise, random: seeded(seed),
    /** Sends a sound to the listener, `pan` from -1 (left) to 1 (right), with some of it to the room. */
    out(node, echo, pan) {
      let last = node;
      if (pan) { const side = context.createStereoPanner(); side.pan.value = pan; last = node.connect(side); }
      last.connect(dry);
      if (echo) { const amount = context.createGain(); amount.gain.value = echo; last.connect(amount).connect(send); }
    },
  };
}

/** Adds a recording to `sum` from sample `at` on. What runs past the end carries on at the start, so a loop has no seam. */
function lay(sum, buffer, at) {
  sum.forEach((to, side) => { const from = buffer.getChannelData(side); for (let i = 0, n = at % to.length; i < from.length; i++) { to[n] += from[i]; if (++n === to.length) n = 0; } });
}

/**
 * The highest point, and the average power, of a recording. With `heard`, the power leaves out the deepest notes, as
 * small speakers and ears do, so a score with a big low end is not made too quiet.
 */
function measure(sides, heard = false) {
  let peak = 0, power = 0;
  // A gentle filter that lets through what lies above about 150 Hz.
  const keep = heard ? 1 / (1 + 2 * Math.PI * 150 / 32000) : 0;
  for (const data of sides) {
    let last = 0, high = 0;
    for (let i = 0; i < data.length; i++) {
      const v = data[i];
      if (v > peak) peak = v; else if (-v > peak) peak = -v;
      if (heard) { high = keep * (high + v - last); last = v; power += high * high; } else power += v * v;
    }
  }
  return { peak, power: Math.sqrt(power / sides.length / sides[0].length) };
}

/** Waits until the page has nothing better to do, though not for long. */
const quiet = () => new Promise(done => window.requestIdleCallback ? requestIdleCallback(done, { timeout: 500 }) : setTimeout(done, 60));
const listen = (perform, seconds, rate, seed, space) => { const context = new OfflineAudioContext(space === 'apart' ? 4 : 2, Math.ceil(seconds * rate), rate); perform(studio(context, seed, space)); return context.startRendering(); };

/**
 * Plays `perform(studio)` faster than it sounds and keeps the result, so nothing has to be made up while the page draws.
 * `loud` is its highest point. With `hall`, it is played in the great hall instead of the courtyard.
 */
export async function record(perform, { seconds, loud = .8, rate = 44100, seed = 7, hurry = true, hall = false }) {
  if (!hurry) await quiet();
  const buffer = await listen(perform, seconds, rate, seed, hall ? 'hall' : 'courtyard'), sides = [0, 1].map(side => buffer.getChannelData(side)), { peak } = measure(sides);
  if (peak) for (const data of sides) for (let i = 0; i < data.length; i++) data[i] *= loud / peak;
  return buffer;
}

/** Puts the part of a loop that went to the room through the great hall, all at once, and adds it. The echo of the end carries on into the start. */
async function reverberate(sides, rate, amount) {
  const length = sides[0].length, tail = Math.ceil(HALL * rate), context = new OfflineAudioContext(2, length + tail, rate), source = context.createBufferSource(), room = context.createConvolver(), wet = context.createGain();
  const sent = context.createBuffer(2, length, rate);
  sent.copyToChannel(sides[2], 0); sent.copyToChannel(sides[3], 1);
  room.buffer = surroundings(context).hall.buffer; wet.gain.value = amount;
  source.buffer = sent; source.connect(room).connect(wet).connect(context.destination); source.start();
  lay(sides.slice(0, 2), await context.startRendering(), 0);
}

const RING = 1.6;
/**
 * Records a loop of `parts` equal parts of `seconds` each, where `perform(studio, part)` plays one of them. Taking them
 * one at a time is many times quicker than all at once, and leaves the page time to draw. `power` is how loud it is on
 * average. With `hall`, the loop is played in the great hall, and `ring` is how long the last notes of a part go on.
 */
export async function recordLoop(perform, { parts = 1, seconds, power, rate = 32000, hall = 0, ring = RING }) {
  const length = Math.round(seconds * parts * rate), space = hall ? 'apart' : 'courtyard';
  const sides = Array.from({ length: hall ? 4 : 2 }, () => new Float32Array(length));
  for (let part = 0; part < parts; part++) { await quiet(); lay(sides, await listen(s => perform(s, part), seconds + ring, rate, part + 1, space), Math.round(part * seconds * rate)); }
  if (hall) { await quiet(); await reverberate(sides, rate, hall); }
  await quiet();
  const loop = new AudioBuffer({ numberOfChannels: 2, length, sampleRate: rate }), stereo = sides.slice(0, 2);
  const level = power / (measure(stereo, !!hall).power || 1);
  // The rare high peak is rounded off instead of making everything else quieter.
  stereo.forEach((data, side) => {
    for (let i = 0; i < data.length; i++) { const v = data[i] * level, high = Math.abs(v) - .6; data[i] = high > 0 ? Math.sign(v) * (.6 + .3 * Math.tanh(high / .3)) : v; }
    loop.copyToChannel(data, side);
  });
  return loop;
}
