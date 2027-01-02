// Every sound on the site is made here, in code: there are no recordings. An instrument is played on `s`, a studio
// (see studio.js) that holds the audio context, where the sound goes, and a source of repeatable noise.

/** The pitch of a MIDI note in hertz: 69 is the A above middle C. */
export const pitch = note => 440 * 2 ** ((note - 69) / 12);

/** A volume that rises to `peak` in `rise` seconds and dies away over `fall`. */
function swell(s, at, peak, rise, fall, hold = 0) {
  const gain = s.context.createGain();
  gain.gain.setValueAtTime(.0001, at);
  gain.gain.exponentialRampToValueAtTime(Math.max(.0002, peak), at + rise);
  if (hold) gain.gain.setValueAtTime(Math.max(.0002, peak), at + rise + hold);
  gain.gain.exponentialRampToValueAtTime(.0001, at + rise + hold + fall);
  return gain;
}

/** One wave. `to` slides the pitch there during the note; `echo` is how much of it goes to the room. */
export function tone(s, at, { wave = 'sine', hz, to, slide, peak = .3, rise = .004, hold = 0, fall = .3, soft, echo = 0, pan = 0, detune = 0 }) {
  const osc = s.context.createOscillator(), gain = swell(s, at, peak, rise, fall, hold), end = at + rise + hold + fall + .02;
  osc.type = wave; osc.detune.value = detune;
  osc.frequency.setValueAtTime(hz, at);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, at + (slide || rise + hold + fall));
  let last = osc;
  if (soft) { const filter = s.context.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = soft; last = last.connect(filter); }
  s.out(last.connect(gain), echo, pan);
  osc.start(at); osc.stop(end);
}

/** Filtered noise: wind, water, breath, cloth, crowds. `from` and `to` are the filter's pitch at each end. */
export function hiss(s, at, { kind = 'bandpass', from = 1000, to, q = 1, peak = .2, rise = .01, hold = 0, fall = .2, echo = 0, pan = 0 }) {
  const source = s.context.createBufferSource(), filter = s.context.createBiquadFilter(), gain = swell(s, at, peak, rise, fall, hold), end = at + rise + hold + fall;
  source.buffer = s.noise; source.loop = true;
  filter.type = kind; filter.Q.value = q; filter.frequency.setValueAtTime(from, at);
  if (to) filter.frequency.exponentialRampToValueAtTime(to, end);
  s.out(source.connect(filter).connect(gain), echo, pan);
  source.start(at, s.random() * (s.noise.duration - 1)); source.stop(end + .02);
}

/** A wooden bar struck with a soft mallet. */
export function marimba(s, at, note, peak = .3, options = {}) {
  const hz = pitch(note), fall = .95 * 2 ** ((60 - note) / 24);
  tone(s, at, { hz, peak, fall, echo: .25, ...options });
  tone(s, at, { hz: hz * 3.93, peak: peak * .22, fall: fall * .28, ...options });
  tone(s, at, { hz: hz * 9.2, peak: peak * .05, fall: .05, ...options });
}

/** A small metal bell. */
export function bell(s, at, note, peak = .2, fall = 1.6, options = {}) {
  const hz = pitch(note);
  for (const [ratio, level, length] of [[1, 1, 1], [2.01, .5, .7], [2.99, .28, .5], [4.23, .2, .3], [6.8, .1, .16]]) tone(s, at, { hz: hz * ratio, peak: peak * level, fall: fall * length, echo: .4, ...options });
}

/** A plucked string: a burst of bright sound that darkens as it rings. */
export function pluck(s, at, note, peak = .22, fall = .5, options = {}) {
  const hz = pitch(note);
  for (const detune of [-5, 5]) {
    const osc = s.context.createOscillator(), filter = s.context.createBiquadFilter(), gain = swell(s, at, peak * .5, .003, fall);
    osc.type = 'sawtooth'; osc.frequency.value = hz; osc.detune.value = detune;
    filter.type = 'lowpass'; filter.Q.value = 1.4;
    filter.frequency.setValueAtTime(Math.min(9000, hz * 9), at); filter.frequency.exponentialRampToValueAtTime(hz * 1.4, at + fall * .7);
    s.out(osc.connect(filter).connect(gain), options.echo ?? .2, options.pan ?? 0);
    osc.start(at); osc.stop(at + fall + .05);
  }
}

/** Brass, one player per note. It opens up as it is blown. */
export function horn(s, at, note, length, peak = .16, options = {}) {
  const hz = pitch(note), rise = options.rise ?? .06;
  for (const [detune, wave] of [[-7, 'sawtooth'], [6, 'sawtooth'], [0, 'triangle']]) {
    const osc = s.context.createOscillator(), filter = s.context.createBiquadFilter(), gain = swell(s, at, peak * .42, rise, .22, Math.max(.01, length - rise));
    osc.type = wave; osc.detune.value = detune;
    osc.frequency.setValueAtTime(hz * .985, at); osc.frequency.linearRampToValueAtTime(hz, at + .05);
    filter.type = 'lowpass'; filter.Q.value = .8;
    filter.frequency.setValueAtTime(hz * 1.2, at); filter.frequency.linearRampToValueAtTime(Math.min(7000, hz * (options.bright ?? 6)), at + rise * 1.6); filter.frequency.linearRampToValueAtTime(hz * 2.4, at + length + .2);
    s.out(osc.connect(filter).connect(gain), options.echo ?? .35, options.pan ?? 0);
    osc.start(at); osc.stop(at + length + .4);
  }
}

/** A flute with a little breath and vibrato. */
export function flute(s, at, note, length, peak = .13, options = {}) {
  const hz = pitch(note), osc = s.context.createOscillator(), shake = s.context.createOscillator(), depth = s.context.createGain(), gain = swell(s, at, peak, .05, .14, Math.max(.01, length - .1));
  osc.type = 'triangle'; osc.frequency.value = hz; shake.frequency.value = 5.2;
  depth.gain.setValueAtTime(0, at); depth.gain.linearRampToValueAtTime(hz * .009, at + Math.min(.4, length));
  shake.connect(depth).connect(osc.frequency);
  s.out(osc.connect(gain), options.echo ?? .45, options.pan ?? 0);
  for (const wave of [osc, shake]) { wave.start(at); wave.stop(at + length + .3); }
  hiss(s, at, { from: hz * 2, q: 3, peak: peak * .14, rise: .03, fall: length * .8 });
}

/** A slow, warm chord. */
export function pad(s, at, notes, length, peak = .05, soft = 900) {
  notes.forEach((note, i) => { for (const detune of [-8, 7]) tone(s, at, { wave: 'sawtooth', hz: pitch(note), detune, peak: peak / 2, rise: length * .3, hold: length * .35, fall: length * .5, soft, echo: .3, pan: (i / Math.max(1, notes.length - 1) - .5) * .8 }); });
}

/** Skin drums, from a big war drum (low `hz`) to a small hand drum. */
export function drum(s, at, hz, peak = .5, fall = .32, options = {}) {
  tone(s, at, { hz: hz * 2.1, to: hz, slide: .05, peak, rise: .002, fall, echo: .12, ...options });
  hiss(s, at, { kind: 'lowpass', from: hz * 14, to: hz * 4, peak: peak * .35, rise: .001, fall: .05, ...options });
}

export const shaker = (s, at, peak = .05, pan = .3) => hiss(s, at, { kind: 'highpass', from: 6500, peak, rise: .012, fall: .055, pan });
export const clap = (s, at, peak = .16, pan = 0) => { for (const [late, level] of [[0, .6], [.011, .7], [.024, 1]]) hiss(s, at + late, { from: 1500, q: 1.1, peak: peak * level, rise: .001, fall: late ? .12 : .02, echo: .25, pan }); };
export const cymbal = (s, at, peak = .12, fall = 1.4) => hiss(s, at, { kind: 'highpass', from: 5200, to: 7800, peak, rise: .002, fall, echo: .2 });
/** A struck block of wood. */
export const knock = (s, at, hz = 420, peak = .4, options = {}) => { tone(s, at, { hz: hz * 1.5, to: hz, slide: .02, peak, rise: .001, fall: .075, ...options }); hiss(s, at, { from: hz * 5, q: 1.5, peak: peak * .4, rise: .001, fall: .018, ...options }); };
/** Metal on metal. */
export const clink = (s, at, hz = 2400, peak = .14, fall = .35, options = {}) => { for (const [ratio, level] of [[1, 1], [1.47, .7], [2.09, .5], [2.71, .3]]) tone(s, at, { hz: hz * ratio, peak: peak * level, rise: .001, fall: fall / ratio, echo: .2, ...options }); };

// ---- The orchestra of the film score: strings, brass, organ, choir, piano and great drums, with the machines of a
// techfest and the bamboo flute of the hills beside them. ----

/** A curve that rounds off loud sound as an overdriven amplifier does: `much` from 1 (warm) to 8 (growling). */
const curves = new Map();
function grit(s, much) {
  if (!curves.has(much)) {
    const curve = new Float32Array(1025);
    for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh((i / 512 - 1) * much) / Math.tanh(much);
    curves.set(much, curve);
  }
  const shaper = s.context.createWaveShaper(); shaper.curve = curves.get(much); shaper.oversample = '2x';
  return shaper;
}

/**
 * A section of players on one note, a little out of tune with each other as real players are, and spread across the
 * stage. The filter opens from `dark` to `bright` times the pitch over `grow` seconds, which is what makes brass blare.
 * `vibrato` is in cents; `scoop` starts the note that many cents low, as horn players do; `much` adds growl.
 */
function section(s, at, note, length, { peak = .1, voices = 4, wave = 'sawtooth', cents = 9, rise = .2, fall = .6, bright = 6, dark = 1.5, grow, top = 8000, q = .7, vibrato = 0, scoop = 0, much = 0, echo = .45, pan = 0, spread = .6 } = {}) {
  const hz = pitch(note), hold = Math.max(0, length - rise), end = at + rise + hold + fall + .05;
  const filter = s.context.createBiquadFilter(), gain = swell(s, at, peak / Math.sqrt(voices), rise, fall, hold);
  filter.type = 'lowpass'; filter.Q.value = q;
  filter.frequency.setValueAtTime(Math.min(top, hz * dark), at);
  filter.frequency.linearRampToValueAtTime(Math.min(top, hz * bright), at + (grow ?? rise * 1.4));
  filter.frequency.setTargetAtTime(Math.min(top, hz * (dark + bright) / 2), at + (grow ?? rise * 1.4) + .1, Math.max(.2, length * .6));
  (much ? filter.connect(grit(s, much)) : filter).connect(gain);
  let depth;
  if (vibrato) {
    const shake = s.context.createOscillator(); depth = s.context.createGain();
    shake.frequency.value = 4.6 + s.random() * 1.2;
    depth.gain.setValueAtTime(0, at); depth.gain.linearRampToValueAtTime(vibrato, at + Math.min(length, .7));
    shake.connect(depth); shake.start(at); shake.stop(end);
  }
  for (let i = 0; i < voices; i++) {
    const osc = s.context.createOscillator(), side = s.context.createStereoPanner(), off = voices > 1 ? i / (voices - 1) * 2 - 1 : 0;
    osc.type = wave;
    osc.frequency.value = hz;
    osc.detune.setValueAtTime(off * cents + (s.random() - .5) * 3 - scoop, at);
    if (scoop) osc.detune.linearRampToValueAtTime(off * cents, at + .09);
    depth?.connect(osc.detune);
    side.pan.value = off * spread;
    osc.connect(side).connect(filter);
    osc.start(at); osc.stop(end);
  }
  s.out(gain, echo, pan);
}

/** Strings, bowed long: from the cellos (low notes) to the violins. */
export const strings = (s, at, note, length, peak = .1, options = {}) => section(s, at, note, length, { voices: 5, cents: 8, rise: .35, fall: .9, bright: note < 55 ? 11 : 9, dark: 3.5, top: 6500, vibrato: 11, echo: .55, spread: .9, ...options, peak });

/** Strings bounced off the bow, short and driving: the running notes under an action film. */
export const spiccato = (s, at, note, peak = .1, options = {}) => section(s, at, note, .05, { voices: 3, cents: 7, rise: .006, fall: .12, bright: 16, dark: 5, grow: .01, top: 6500, echo: .3, spread: .7, ...options, peak });

/** French horns: round and warm, opening up as they are blown. */
export const horns = (s, at, note, length, peak = .1, options = {}) => section(s, at, note, length, { voices: 3, cents: 6, rise: .14, fall: .5, bright: note < 60 ? 9 : 6, dark: 1.6, top: 4200, vibrato: 4, scoop: 30, much: 1.4, echo: .55, spread: .6, ...options, peak });

/**
 * The great low brass blast of film trailers: trombones, tubas and horns on a low chord, played so hard that they
 * growl, with a floor of sub-bass under them.
 */
export function braam(s, at, notes, length, peak = .5, { rise = .06, fall = 1.6, echo = .6 } = {}) {
  for (const note of notes) section(s, at, note, length, { peak: peak / Math.sqrt(notes.length), voices: 5, cents: 14, rise, fall, dark: 2, bright: note < 40 ? 14 : 8, grow: .28, top: 2600, q: 1.6, scoop: 45, much: 5, echo, spread: .8 });
  tone(s, at, { hz: pitch(Math.min(...notes)), peak: peak * .4, rise: rise * 2, hold: Math.max(0, length - rise), fall });
  hiss(s, at, { kind: 'lowpass', from: 900, to: 240, peak: peak * .18, rise: .02, hold: length * .5, fall: fall * .8, echo });
}

// For each stop of an organ, how many times the pitch its pipes sound, and how loud.
const STOPS = { soft: [[1, 1], [2, .45], [4, .12]], full: [[.5, .6], [1, 1], [2, .6], [3, .26], [4, .32], [6, .12], [8, .08]] };
/** A pipe organ, as in a great hall: every note sounds on rows of pipes tuned in octaves and fifths, the low pipes on one side and the high on the other. */
export function organ(s, at, notes, length, peak = .08, { stops = 'soft', rise = .1, fall = .6, echo = .7, pan = 0 } = {}) {
  const gain = swell(s, at, peak, rise, fall, Math.max(0, length - rise)), end = at + length + fall + .05;
  const level = 1 / Math.sqrt(notes.length * STOPS[stops].length);
  for (const [n, note] of notes.entries()) for (const [ratio, loud] of STOPS[stops]) {
    const osc = s.context.createOscillator(), part = s.context.createGain(), side = s.context.createStereoPanner(), hz = pitch(note) * ratio;
    if (hz > 12000) continue;
    osc.frequency.value = hz; osc.detune.value = (s.random() - .5) * 4;
    part.gain.value = loud * level; side.pan.value = notes.length > 1 ? (n / (notes.length - 1) * 2 - 1) * .7 : 0;
    osc.connect(part).connect(side).connect(gain); osc.start(at); osc.stop(end);
    // Air rushes into a pipe before it speaks.
    if (ratio === 2) hiss(s, at, { from: hz * 1.5, q: 5, peak: peak * level * .8, rise: .01, fall: .07, pan });
  }
  s.out(gain, echo, pan);
}

// Where the mouth rings for each vowel: [hertz, how loud].
const VOWELS = { a: [[800, 1], [1150, .5], [2900, .2], [3900, .12]], o: [[450, 1], [800, .45], [2830, .1]], u: [[325, 1], [700, .3], [2530, .06]] };
/** A choir on a chord, singing a vowel: 'a' (aah), 'o' (ooh) or 'u' (a hum). */
export function choir(s, at, notes, length, peak = .1, { vowel = 'a', rise = .7, fall = 1.4, echo = .75, pan = 0 } = {}) {
  const mouth = s.context.createGain(), gain = swell(s, at, peak, rise, fall, Math.max(0, length - rise)), end = at + length + fall + .05;
  mouth.gain.value = 3.2 / Math.sqrt(notes.length * 3);
  for (const [hz, loud] of VOWELS[vowel]) {
    const filter = s.context.createBiquadFilter(), level = s.context.createGain();
    filter.type = 'bandpass'; filter.frequency.value = hz; filter.Q.value = hz / 90; level.gain.value = loud;
    mouth.connect(filter).connect(level).connect(gain);
  }
  notes.forEach((note, n) => {
    for (let i = 0; i < 3; i++) {
      const osc = s.context.createOscillator(), shake = s.context.createOscillator(), depth = s.context.createGain(), side = s.context.createStereoPanner();
      osc.type = 'sawtooth'; osc.frequency.value = pitch(note); osc.detune.value = (i - 1) * 11 + (s.random() - .5) * 6;
      shake.frequency.value = 5 + s.random() * .8; depth.gain.value = 14;
      shake.connect(depth).connect(osc.detune);
      side.pan.value = ((n + i / 3) / notes.length * 2 - 1) * .7;
      osc.connect(side).connect(mouth);
      for (const wave of [osc, shake]) { wave.start(at); wave.stop(end); }
    }
  });
  s.out(gain, echo, pan);
}

/** A piano with felt on its hammers: soft, close and a little muffled, as in quiet moments of a film. */
export function piano(s, at, note, peak = .2, { fall, echo = .6, pan = 0 } = {}) {
  const hz = pitch(note), ring = fall ?? 2.8 * 2 ** ((60 - note) / 28);
  for (const [n, level, length] of [[1, 1, 1], [2, .5, .62], [3, .24, .42], [4, .14, .3], [5, .08, .22], [6, .05, .16], [7, .03, .12], [8, .02, .09]]) {
    // Piano strings are stiff, so their higher tones ring a little sharp.
    tone(s, at, { hz: hz * n * Math.sqrt(1 + .0004 * n * n), peak: peak * level, rise: .004, fall: ring * length, echo, pan });
  }
  tone(s, at, { hz, detune: 2.5, peak: peak * .35, rise: .004, fall: ring * .9, echo, pan });
  hiss(s, at, { kind: 'lowpass', from: 1400, peak: peak * .25, rise: .001, fall: .03, pan });
}

/**
 * A bansuri, the bamboo flute of the hills: breathy, and bending into its notes. `from` is how many semitones away it
 * slides in from; the vibrato only comes once the note is held.
 */
export function bansuri(s, at, note, length, peak = .12, { from = 0, echo = .6, pan = 0 } = {}) {
  const hz = pitch(note), end = at + length + .4, gain = swell(s, at, peak, .06, .28, Math.max(.01, length - .06));
  const shake = s.context.createOscillator(), depth = s.context.createGain();
  shake.frequency.value = 5.3; depth.gain.setValueAtTime(0, at); depth.gain.setValueAtTime(0, at + Math.min(.3, length * .5)); depth.gain.linearRampToValueAtTime(22, at + Math.max(.4, length));
  shake.start(at); shake.stop(end);
  for (const [ratio, level, wave] of [[1, 1, 'triangle'], [2, .18, 'sine'], [3, .05, 'sine']]) {
    const osc = s.context.createOscillator(), part = s.context.createGain();
    osc.type = wave; part.gain.value = level;
    osc.frequency.setValueAtTime(pitch(note + from) * ratio, at);
    if (from) osc.frequency.exponentialRampToValueAtTime(hz * ratio, at + .13);
    shake.connect(depth).connect(osc.detune);
    osc.connect(part).connect(gain); osc.start(at); osc.stop(end);
  }
  s.out(gain, echo, pan);
  hiss(s, at, { from: hz * 2.2, q: 2.5, peak: peak * .16, rise: .04, hold: length * .6, fall: .3, echo: echo * .5, pan });
  hiss(s, at, { from: hz * 3, q: 1.5, peak: peak * .3, rise: .005, fall: .06, pan });
}

/** A taiko, the great drum struck with both arms. `size` above 1 is a bigger, deeper one. */
export function taiko(s, at, peak = .5, { size = 1, echo = .5, pan = 0 } = {}) {
  const hz = 64 / size;
  tone(s, at, { hz: hz * 2.6, to: hz, slide: .06, peak: peak * .75, rise: .002, fall: .6 * size, echo, pan });
  tone(s, at, { hz: hz * 3.3, to: hz * 3, slide: .05, peak: peak * .4, rise: .002, fall: .22 * size, echo, pan });
  hiss(s, at, { kind: 'lowpass', from: 3200 / size, to: 600, peak: peak * .7, rise: .001, fall: .13, echo, pan });
  hiss(s, at, { from: 1400, q: 1.1, peak: peak * .4, rise: .001, fall: .025, pan });
}

/** The hit of a film trailer: a great drum, a floor that drops away, and a crash of metal. */
export function impact(s, at, peak = .6, { echo = .6 } = {}) {
  taiko(s, at, peak, { size: 1.35, echo });
  tone(s, at, { hz: 78, to: 30, slide: 1.5, peak: peak * .55, rise: .003, fall: 1.6 });
  hiss(s, at, { kind: 'lowpass', from: 7000, to: 420, peak: peak * .4, rise: .002, fall: 1.3, echo: .8 });
  for (const [ratio, level] of [[1, 1], [1.53, .6], [2.31, .4], [3.07, .25]]) tone(s, at, { hz: 164 * ratio, peak: peak * .09 * level, rise: .002, fall: 1.6 / ratio, echo: .8 });
  cymbal(s, at + .005, peak * .22, 2.6);
}

/** A snare of a marching band: rattling wires over a short tone. */
export const snare = (s, at, peak = .2, options = {}) => { hiss(s, at, { from: 2600, q: .6, peak, rise: .001, fall: .14, echo: .4, ...options }); tone(s, at, { hz: 220, to: 170, slide: .05, peak: peak * .5, rise: .001, fall: .07, ...options }); };
/** A snare roll that gets faster and louder for `length` seconds. */
export function roll(s, at, length, peak = .2) {
  for (let t = 0, gap = .11; t < length; gap = Math.max(.034, gap * .94), t += gap) snare(s, at + t, peak * (.12 + .88 * (t / length) ** 2), { pan: (s.random() - .5) * .3 });
}

/**
 * A sound that seems to rise for ever: tones an octave apart all slide up one octave, each fading in at the bottom and
 * out at the top, over a rushing wind that rises with them.
 */
export function riser(s, at, length, peak = .12, { base = 98, echo = .5 } = {}) {
  hiss(s, at, { from: 320, to: 7200, q: 1.1, peak, rise: length * .96, fall: .06, echo });
  const rows = 5, points = 48;
  for (let k = 0; k < rows; k++) {
    const osc = s.context.createOscillator(), gain = s.context.createGain(), curve = new Float32Array(points);
    for (let i = 0; i < points; i++) { const u = i / (points - 1); curve[i] = peak * .5 * Math.sin(Math.PI * (k + u) / rows) ** 2 * (.15 + .85 * u * u); }
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(base * 2 ** k, at); osc.frequency.exponentialRampToValueAtTime(base * 2 ** (k + 1), at + length);
    gain.gain.value = 0; gain.gain.setValueCurveAtTime(curve, at, length);
    s.out(osc.connect(gain), echo, (k % 2 ? .3 : -.3));
    osc.start(at); osc.stop(at + length + .02);
  }
}

/** A cymbal played backwards: it swells out of nothing for `length` seconds and stops dead. */
export const swellUp = (s, at, length, peak = .16) => hiss(s, at, { kind: 'highpass', from: 2400, to: 9000, peak, rise: length, fall: .05, echo: .4 });

/** The tick of a big clock, and the lower `tock` after it. */
export const tick = (s, at, peak = .08, tock = false, options = {}) => {
  const hz = tock ? 1350 : 1850;
  tone(s, at, { hz, peak, rise: .0008, fall: .02, ...options });
  tone(s, at, { hz: hz * 2.76, peak: peak * .3, rise: .0005, fall: .01, ...options });
  hiss(s, at, { from: hz * 2.3, q: 4, peak: peak * .7, rise: .0005, fall: .012, ...options });
};

/** A note from a synthesizer: two buzzing waves through a filter that snaps shut, the sound of the machines. */
export function synth(s, at, note, length, peak = .08, { open = 2400, shut = 320, q = 5, echo = .3, pan = 0 } = {}) {
  const hz = pitch(note), filter = s.context.createBiquadFilter(), gain = swell(s, at, peak, .003, length * .7, length * .25), end = at + length + .05;
  filter.type = 'lowpass'; filter.Q.value = q;
  filter.frequency.setValueAtTime(Math.max(open, hz * 1.5), at); filter.frequency.exponentialRampToValueAtTime(Math.max(shut, hz * 1.05), at + length * .85);
  for (const [detune, wave] of [[-6, 'sawtooth'], [6, 'square']]) { const osc = s.context.createOscillator(); osc.type = wave; osc.frequency.value = hz; osc.detune.value = detune; osc.connect(filter); osc.start(at); osc.stop(end); }
  s.out(filter.connect(gain), echo, pan);
}

/** A low, steady note felt more than heard. */
export const sub = (s, at, note, length, peak = .2, rise = .08) => tone(s, at, { hz: pitch(note), peak, rise, hold: Math.max(0, length - rise - .3), fall: .5 });

/** Something electric dying: a hum that sinks and crackles out. */
export function powerDown(s, at, length = 1.6, peak = .2) {
  tone(s, at, { wave: 'sawtooth', hz: 740, to: 38, slide: length, peak, rise: .004, hold: length * .4, fall: length * .6, soft: 2200, echo: .6 });
  tone(s, at, { wave: 'square', hz: 370, to: 22, slide: length * .9, peak: peak * .35, rise: .004, hold: length * .3, fall: length * .6, soft: 900, echo: .6 });
  drum(s, at, 46, peak * .8, .7, { echo: .5 });
  for (let i = 0; i < 14; i++) hiss(s, at + (s.random() ** 1.7) * length * .9, { from: 1800 + s.random() * 5000, q: 2, peak: peak * (.2 + s.random() * .4) * (1 - i / 16), rise: .0008, fall: .012 + s.random() * .02, pan: s.random() * 1.2 - .6 });
}

/** Tiny bright blips, like lights on a circuit board, on the notes of D minor high up. */
const BLIPS = [86, 88, 89, 93, 96, 98];
export function blips(s, at, count, length, peak = .03) {
  for (let i = 0; i < count; i++) tone(s, at + s.random() * length, { hz: pitch(BLIPS[Math.floor(s.random() * BLIPS.length)]), peak: peak * (.5 + s.random() * .5), rise: .002, fall: .07, echo: .6, pan: s.random() * 1.6 - .8 });
}
