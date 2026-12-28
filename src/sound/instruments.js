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
