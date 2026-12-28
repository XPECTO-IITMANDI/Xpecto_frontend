import { bell, clap, drum, flute, horn, marimba, pad, pluck, shaker } from './instruments';

// The island's theme: sixteen bars in D, eight steps to a bar. The day, the night and the drums that join in while
// something is on share its length, so one can fade into another at any moment.
// Each function plays one bar, from 0 to 15.
const STEP = 30 / 108;
export const BARS = 16, BAR = STEP * 8;

const NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** 'F#5' as a MIDI note. */
const note = name => NAMES[name[0]] + (name[1] === '#' ? 1 : 0) + (Number(name.at(-1)) + 1) * 12;

/** One bar from a line of notes: each word is one step, '.' is silence and '-' holds the note before. */
function read(line, bar) {
  const steps = line.trim().split(/\s+/).slice(bar * 8, bar * 8 + 8);
  return steps.flatMap((step, i) => {
    if (step === '.' || step === '-') return [];
    let held = 1;
    while (steps[i + held] === '-') held++;
    return { at: i * STEP, note: note(step), length: held * STEP };
  });
}

const CHORDS = ['D', 'D', 'G', 'A', 'D', 'Bm', 'G', 'A', 'Bm', 'G', 'D', 'A', 'Bm', 'G', 'Em', 'A'];
/** The root in the bass, and the chord above it. */
const SHAPE = { D: [38, [62, 66, 69, 74]], G: [43, [59, 62, 67, 71]], A: [45, [61, 64, 69, 73]], Bm: [35, [59, 62, 66, 71]], Em: [40, [59, 64, 67, 71]] };

const TUNE = `
  D5 . F#5 . A5 . F#5 D5   E5 F#5 E5 D5 B4 . A4 .   B4 . D5 . G5 . F#5 E5   E5 . C#5 . A4 . . .
  D5 . F#5 . A5 . B5 A5   F#5 . D5 . B4 . D5 .   G5 F#5 E5 D5 B4 . D5 .   E5 . F#5 . E5 . . .`;
const ANSWER = `
  F#5 - - B5 - - A5 F#5   G5 - - D5 - - . .   F#5 - - A5 - - G5 F#5   E5 - - - C#5 - . .
  D5 - - F#5 - - B5 -   B5 - A5 - G5 - F#5 -   G5 - F#5 - E5 - D5 -   E5 - - - A4 - C#5 -`;
const LULLABY = `
  . . . . A4 - D5 -   F#5 - - - - - . .   . . . . B4 - D5 -   C#5 - - - - - . .
  . . . . A4 - D5 -   B4 - - - - - . .   . . B4 - G4 - B4 -   A4 - - - - - . .
  . . . . D5 - F#5 -   D5 - - - - - . .   . . . . F#5 - A5 -   E5 - - - - - . .
  . . . . F#5 - D5 -   B4 - - - D5 - - -   G4 - - - B4 - - -   A4 - - - - - . .`;

/** A dhol's eight steps, dha ge na ti na ka dhi na: 'B' is the deep side, 't' the bright one, 'X' both. */
const DHOL = 'XBt.tkXt';

export function byDay(s, bar) {
  const [root, chord] = SHAPE[CHORDS[bar]];
  for (const { at, note } of read(TUNE, bar)) {
    marimba(s, at, note, .26, { pan: -.15 });
    // The second time round a flute joins in above.
    if (bar >= 4) flute(s, at, note + 12, STEP * 1.2, .05, { pan: .35 });
  }
  if (bar >= 8) for (const { at, note, length } of read(ANSWER, bar - 8)) flute(s, at, note, length, .12, { pan: .2 });
  for (const [step, up] of [[0, 0], [3, 7], [4, 12], [6, 7]]) pluck(s, step * STEP, root + up, .24, .42, { echo: .05 });
  if (bar >= 8) [0, 1, 2, 3, 2, 1, 2, 3].forEach((i, step) => marimba(s, step * STEP, chord[i], step % 2 ? .08 : .12, { pan: -.35 }));
  else for (const step of [2, 5]) chord.slice(0, 3).forEach(note => pluck(s, step * STEP, note, .07, .22, { pan: .3 }));
  [...DHOL].forEach((hit, step) => {
    const at = step * STEP;
    if ('XB'.includes(hit)) drum(s, at, 74, .3, .2);
    if ('Xt'.includes(hit)) drum(s, at, 230, .11, .08, { pan: .2 });
    if (hit === 'k') drum(s, at, 180, .07, .05, { pan: .2 });
    shaker(s, at, step % 2 ? .035 : .018);
  });
  if (bar % 4 === 3) [86, 81, 78].forEach((note, i) => bell(s, (5 + i) * STEP, note, .03, .7, { pan: .5 }));
}

export function byNight(s, bar) {
  const [root, chord] = SHAPE[CHORDS[bar]];
  for (const { at, note, length } of read(LULLABY, bar)) flute(s, at, note, length, .1, { pan: .15, echo: .6 });
  pad(s, 0, chord.map(note => note - 12).slice(0, 3), BAR, .05, 700);
  pluck(s, 0, root + 12, .2, 1.3, { echo: .2 }); pluck(s, 4 * STEP, root + 19, .09, 1, { echo: .2 });
  [0, 2, 1, 3, 2, 3, 1, 2].forEach((i, step) => { if (step || bar % 2) bell(s, step * STEP, chord[i] + 12, step % 4 ? .035 : .055, 1.1, { pan: step % 2 ? .4 : -.4 }); });
  drum(s, 0, 62, .14, .4); if (bar % 2) drum(s, 6 * STEP, 74, .07, .25);
}

/** Drums, claps and horns on top, for while something is on. */
export function andDrums(s, bar) {
  const [root, chord] = SHAPE[CHORDS[bar]];
  for (const step of [0, 4]) drum(s, step * STEP, 50, .5, .3);
  for (const step of [2, 6]) clap(s, step * STEP, .14);
  for (const step of [3, 5, 7]) drum(s, step * STEP, 140, .16, .1, { pan: -.3 });
  if (bar % 4 === 3) for (let i = 0; i < 8; i++) drum(s, (4 + i / 2) * STEP, 110 + i * 9, .1 + i * .025, .1, { pan: i / 8 - .5 });
  for (const [step, length] of bar % 2 ? [[0, .3]] : [[0, .22], [3, .22]]) [root + 24, ...chord.slice(1, 3)].forEach((note, i) => horn(s, step * STEP, note, length, .07, { pan: i * .3 - .3, rise: .03 }));
}
