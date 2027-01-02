import { bansuri, blips, braam, choir, cymbal, drum, horns, organ, piano, shaker, snare, spiccato, strings, sub, swellUp, synth, taiko, tick, tone } from './instruments';

// The island's score, written as for a film: sixteen bars in D minor at 96 beats a minute, four beats to a bar. An
// orchestra, the machines of a techfest and the flute and drums of the hills play it together. The day, the night and
// the drums that join in while something is on share its length and its chords, so one can fade into another at any
// moment. Each function plays one bar, from 0 to 15.
const BEAT = 60 / 96, EIGHTH = BEAT / 2, STEP = BEAT / 4;
export const BARS = 16, BAR = BEAT * 4;
/** How long the last notes of a bar may ring on into the next. */
export const RING = 2.4;

const NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** 'F#5' or 'Bb4' as a MIDI note. */
const note = name => NAMES[name[0]] + ({ '#': 1, b: -1 }[name[1]] ?? 0) + (Number(name.at(-1)) + 1) * 12;

/** One bar from a line of notes: each word is an eighth, '.' is silence and '-' holds the note before. */
function read(line, bar) {
  const steps = line.trim().split(/\s+/).slice(bar * 8, bar * 8 + 8);
  return steps.flatMap((step, i) => {
    if (step === '.' || step === '-') return [];
    let held = 1;
    while (steps[i + held] === '-') held++;
    return { at: i * EIGHTH, note: note(step), length: held * EIGHTH };
  });
}

// The chords, one to a bar: the first half climbs out of the dark, the second sets off from B flat and comes home
// through A major.
const CHORDS = ['Dm', 'Bb', 'F', 'C', 'Dm', 'Bb', 'F', 'C', 'Bb', 'F', 'C', 'Dm', 'Bb', 'F', 'Gm', 'A'];
/** The root in the bass, the chord in the middle and the chord up high. */
const SHAPE = {
  Dm: [38, [50, 53, 57], [62, 65, 69, 74]], Bb: [34, [50, 53, 58], [62, 65, 70, 74]], F: [41, [48, 53, 57], [60, 65, 69, 72]],
  C: [36, [48, 52, 55], [60, 64, 67, 72]], Gm: [43, [50, 55, 58], [62, 67, 70, 74]], A: [45, [49, 52, 57], [61, 64, 69, 73]],
};

// The theme of the lamp. It rises a fifth and falls a step, like a spark that jumps and settles: first on D, as a
// question; in the second half on B flat, F and C, as a call; and it comes home on A, ready to start again.
const THEME = `
  A4 - E5 - D5 - - -   F5 - - - D5 - C5 -   C5 - - - - - A4 -   G4 - - - - - - -
  A4 - E5 - D5 - - -   F5 - - - G5 - F5 -   A5 - - - G5 - F5 -   E5 - - - D5 - C5 -`;
const CALL = `
  F4 - C5 - Bb4 - - -   C5 - G5 - F5 - - -   G5 - - - E5 - C5 -   D5 - - - - - - -
  F4 - C5 - Bb4 - D5 -   C5 - G5 - F5 - A5 -   G5 - - - F5 - D5 -   E5 - - - C#5 - - -`;

// The machines: which note of the high chord the synthesizer plays on each sixteenth.
const ARP = [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 2, 1, 2, 3];
// The low strings run on every sixteenth, in groups of three, three and two: the root, or the octave or fifth above it.
export const DRIVE = [0, 0, 12, 0, 0, 12, 0, 12, 0, 0, 12, 0, 0, 12, 7, 12];
export const LEAN = [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0];
/** A dhol's eight steps in the nati, the dance of the hills, dha ge na ti na ka dhi na: 'B' is the deep side, 't' the bright one, 'X' both. */
export const DHOL = 'XBt.tkXt';
// The great drums on each sixteenth: 'X' a big hit, 'x' a smaller drum, 'o' a smaller one still. Every fourth bar they roll.
const TAIKO = 'X..x..x.X.x..x..', TAIKO_FILL = 'X..x..x.XoxoXxXX';

/** The dhol of the nati, with `peak` for its deep side. */
export function nati(s, at, peak = .22) {
  [...DHOL].forEach((hit, step) => {
    const when = at + step * EIGHTH;
    if ('XB'.includes(hit)) drum(s, when, 74, peak, .2);
    if ('Xt'.includes(hit)) drum(s, when, 230, peak * .4, .08, { pan: .2 });
    if (hit === 'k') drum(s, when, 180, peak * .28, .05, { pan: .2 });
  });
}

/** How far the flute slides into each note: from the note before when it is held, or from a step below. */
function sung(notes) {
  return notes.map((n, i) => ({ ...n, from: n.length < BEAT ? 0 : i ? Math.max(-4, Math.min(4, notes[i - 1].note - n.note)) : -2 }));
}

/** By day: the pulse of the machines, running strings, the flute of the hills, and the horns and drums of the second half. */
export function byDay(s, bar) {
  const [root, low, high] = SHAPE[CHORDS[bar]], grown = Math.min(1, bar / 8), big = bar >= 8;
  ARP.forEach((i, step) => synth(s, step * STEP, high[i], STEP * 1.8, (step % 4 ? .04 : .055) * (big ? 1.1 : 1), { open: 900 + grown * 1900 + (big ? 900 : 0), pan: step % 2 ? .6 : -.6 }));
  sub(s, 0, root, BAR, .08);
  low.forEach((n, i) => strings(s, 0, n, BAR, big ? .085 : .045, { pan: i * .6 - .6 }));
  if (bar >= 4) for (let step = 0; step < 16; step++) shaker(s, step * STEP, (step % 4 === 2 ? .03 : .014) * (big ? 1.4 : 1), step % 2 ? .45 : -.45);
  if (big) strings(s, 0, root + 12, BAR, .07, { pan: -.3 });
  if (bar >= 4) DRIVE.forEach((up, step) => spiccato(s, step * STEP, root + 12 + up, (LEAN[step] ? .12 : .065) * (big ? 1.25 : 1), { pan: -.3 }));

  if (bar < 4) for (const { at, note: n } of read(THEME, bar)) piano(s, at, n, .2, { pan: .15 });
  else if (!big) {
    for (const { at, note: n, length, from } of sung(read(THEME, bar))) bansuri(s, at, n, length, .15, { from, pan: .2 });
    [0, 2].forEach(beat => piano(s, beat * BEAT, high[beat === 0 ? 0 : 2], .07, { pan: -.3 }));
    nati(s, 0, .16);
  } else {
    for (const { at, note: n, length } of read(CALL, bar - 8)) {
      horns(s, at, n, length, .12, { pan: .15 });
      horns(s, at, n - 12, length, .1, { pan: -.15 });
      if (bar >= 12) strings(s, at, n + 12, length, .045, { rise: .12, pan: .35 });
    }
    choir(s, 0, low.map(n => n + 12), BAR, .05);
  }

  if (bar >= 4 && !big) taiko(s, 0, .24);
  if (big) [...(bar % 4 === 3 ? TAIKO_FILL : TAIKO)].forEach((hit, step) => { if (hit !== '.' && !(bar === 15 && step > 9)) taiko(s, step * STEP, hit === 'X' ? .42 : hit === 'x' ? .2 : .14, { size: hit === 'X' ? 1 : .75, pan: hit === 'X' ? 0 : step % 2 ? .35 : -.35 }); });
  // A cymbal swells into the second half, and the brass opens it. At the very end the drums drop out, and it breathes in to start again.
  if (bar === 7) swellUp(s, BEAT * 2, BEAT * 2, .12);
  if (bar === 8) { braam(s, 0, [34, 41, 46], BEAT * 2, .3, { fall: 1.2 }); cymbal(s, 0, .13, 2.4); }
  if (bar === 15) swellUp(s, BEAT * 2.5, BEAT * 1.5, .08);
}

/** By night: an organ in a great hall, a clock that ticks the time, a piano far away, and the flute alone. */
export function byNight(s, bar) {
  const [root, low, high] = SHAPE[CHORDS[bar]], big = bar >= 8;
  organ(s, 0, [root + 12, ...low, ...(big ? high.slice(1, 3) : [])], BAR, big ? .1 : .075, { stops: big ? 'full' : 'soft', rise: .3, fall: .8 });
  sub(s, 0, root, BAR, .07, .4);
  for (const beat of [0, 2]) tick(s, beat * BEAT, .05, beat === 2, { pan: beat ? .3 : -.3 });
  if (!big) for (const { at, note: n } of read(THEME, bar)) piano(s, at, n + 12, .11, { pan: .3, echo: .9 });
  else {
    [0, 1, 2, 3, 2, 1, 2, 3].forEach((i, step) => organ(s, step * EIGHTH, [high[i] - 12], EIGHTH * .85, .05, { rise: .02, fall: .3, pan: step % 2 ? .3 : -.3 }));
    for (const { at, note: n, length, from } of sung(read(CALL, bar - 8))) bansuri(s, at, n, length, .14, { from, pan: -.15, echo: .8 });
    choir(s, 0, low, BAR, .04, { vowel: 'u' });
    if (bar % 4 === 0) taiko(s, 0, .3, { size: 1.6, echo: .9 });
  }
  // Far off, the lights of machines blink.
  blips(s, 0, 3, BAR, .016);
  if (bar === 7) swellUp(s, BEAT * 2, BEAT * 2, .07);
}

/** Drums, a deep kick, a snare and low brass on top, for while something is on. They fit the day and the night alike. */
export function andDrums(s, bar) {
  const [root] = SHAPE[CHORDS[bar]], fill = bar % 4 === 3;
  [...(fill ? TAIKO_FILL : TAIKO)].forEach((hit, step) => { if (hit !== '.') taiko(s, step * STEP, hit === 'X' ? .55 : hit === 'x' ? .28 : .2, { size: hit === 'X' ? 1 : hit === 'x' ? .8 : .62, pan: hit === 'X' ? 0 : step % 2 ? .35 : -.35 }); });
  nati(s, 0, .2);
  for (let step = 0; step < 16; step++) shaker(s, step * STEP, step % 4 === 2 ? .075 : .036, step % 2 ? .5 : -.5);
  for (const step of [0, 8]) tone(s, step * STEP, { hz: 120, to: 42, slide: .12, peak: .45, rise: .002, fall: .32 });
  for (const beat of [1, 3]) snare(s, beat * BEAT, .2);
  if (fill) braam(s, BEAT * 3, [root, root + 7, root + 12], BEAT * .55, .22, { fall: .5 });
}
