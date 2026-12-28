import { bell, clap, clink, cymbal, drum, flute, hiss, horn, knock, marimba, pad, pitch, pluck, tone } from './instruments';

/** People cheering: many voices, each sliding a little, over the rush of a crowd. */
function crowd(s, at, length, peak = .1, voices = 14) {
  hiss(s, at, { from: 700, to: 1100, q: .7, peak, rise: length * .25, hold: length * .2, fall: length * .55, echo: .3 });
  hiss(s, at + .05, { from: 1900, to: 2400, q: 1.2, peak: peak * .5, rise: length * .2, hold: length * .1, fall: length * .6, echo: .3 });
  for (let i = 0; i < voices; i++) {
    const hz = 210 + s.random() * 330, late = s.random() * length * .3;
    tone(s, at + late, { wave: 'sawtooth', hz, to: hz * (1.12 + s.random() * .3), soft: 1500, peak: peak * .16, rise: .12, hold: length * .3, fall: length * .4, echo: .4, pan: s.random() * 1.6 - .8 });
  }
  for (let i = 0; i < 9; i++) clap(s, at + .2 + s.random() * length * .7, peak * .5, s.random() * 1.6 - .8);
}

/** [seconds, how loud, what to play]. `loud` is the highest point, so quiet things stay quiet. */
export const EFFECTS = {
  // ---- Buttons and menus ----
  tap: [.22, .3, s => { knock(s, 0, 520, .5); marimba(s, .012, 84, .16, { echo: 0 }); }],
  press: [.5, .42, s => { knock(s, 0, 300, .6); marimba(s, .02, 72, .3, { echo: .1 }); marimba(s, .085, 79, .3, { echo: .15 }); }],
  open: [.5, .3, s => { hiss(s, 0, { from: 900, to: 2600, peak: .1, rise: .05, fall: .16 }); [72, 76, 79].forEach((note, i) => marimba(s, .03 + i * .05, note, .22)); }],
  close: [.45, .26, s => { hiss(s, 0, { from: 2400, to: 800, peak: .1, rise: .03, fall: .16 }); [79, 72].forEach((note, i) => marimba(s, .02 + i * .06, note, .22)); }],
  hover: [.12, .1, s => knock(s, 0, 760, .4)],
  pop: [.18, .22, s => { tone(s, 0, { hz: 320, to: 760, slide: .06, peak: .4, rise: .002, fall: .09 }); knock(s, .012, 640, .12); }],
  good: [1.1, .42, s => { [72, 76, 79, 84].forEach((note, i) => marimba(s, i * .075, note, .3)); bell(s, .3, 91, .12, .7); }],
  bad: [.6, .34, s => { [[0, 62], [.13, 58]].forEach(([at, note]) => { marimba(s, at, note, .4, { echo: .1 }); knock(s, at, 170, .3); }); }],
  spark: [1.7, .42, s => { hiss(s, 0, { from: 2600, to: 8200, q: 3, peak: .2, rise: .06, fall: .5, echo: .4 }); [74, 78, 81, 86, 90, 93].forEach((note, i) => bell(s, i * .062, note, .2 - i * .015, .9)); clink(s, .37, 3300, .14, .9); }],
  coin: [.7, .3, s => { clink(s, 0, 2100, .2, .16); clink(s, .075, 2800, .22, .45); }],

  // ---- Travelling ----
  whoosh: [.95, .4, s => { hiss(s, 0, { from: 260, to: 1700, q: .8, peak: .5, rise: .34, fall: .5, echo: .2 }); hiss(s, .1, { kind: 'lowpass', from: 300, to: 160, peak: .4, rise: .3, fall: .45 }); }],
  part: [1, .28, s => { hiss(s, 0, { from: 1500, to: 320, q: .7, peak: .5, rise: .16, fall: .75, echo: .25 }); [79, 83, 86].forEach((note, i) => bell(s, .12 + i * .07, note, .05, .5)); }],
  fly: [2.2, .3, s => { hiss(s, 0, { from: 340, to: 1100, q: .9, peak: .5, rise: .8, fall: 1.3, echo: .2, pan: -.35 }); hiss(s, .2, { from: 500, to: 260, q: .8, peak: .35, rise: .7, fall: 1.2, echo: .2, pan: .35 }); }],
  slam: [2.4, .72, s => { drum(s, 0, 44, .9, .9); drum(s, .012, 66, .6, .5); knock(s, 0, 190, .5); cymbal(s, .01, .16, 1.9); [50, 57, 62, 66, 69].forEach((note, i) => horn(s, .01, note, .7, .1, { pan: i * .3 - .6, bright: 7 })); bell(s, .05, 86, .1, 1.6); }],

  // ---- The sky and the ground ----
  night: [2.8, .34, s => { [86, 81, 78, 74, 69].forEach((note, i) => bell(s, i * .13, note, .16, 1.2)); pad(s, .2, [50, 57, 66], 2.2, .06); for (const at of [1.25, 1.62]) flute(s, at, 57, at > 1.3 ? .42 : .2, .16); }],
  day: [2.4, .36, s => { [62, 66, 69, 74, 78, 81, 86].forEach((note, i) => pluck(s, i * .07, note, .2, .6)); cymbal(s, .45, .05, 1.2); for (const [at, hz] of [[.7, 2600], [.82, 3000], [1.1, 2700], [1.19, 3200], [1.28, 2900]]) tone(s, at, { hz, to: hz * 1.25, slide: .05, peak: .07, rise: .01, fall: .07, echo: .4, pan: .4 }); }],
  splash: [.8, .34, s => { hiss(s, 0, { from: 700, to: 2600, q: .7, peak: .5, rise: .01, fall: .34, echo: .15 }); [[.05, 520], [.13, 760], [.2, 620], [.29, 980]].forEach(([at, hz]) => tone(s, at, { hz, to: hz * 1.7, slide: .05, peak: .16, rise: .004, fall: .07 })); }],
  thud: [.35, .34, s => { drum(s, 0, 82, .6, .16); hiss(s, 0, { kind: 'lowpass', from: 900, to: 300, peak: .2, rise: .004, fall: .12 }); }],
  rustle: [.6, .26, s => { for (let i = 0; i < 7; i++) hiss(s, i * .055 + s.random() * .03, { from: 3000 + s.random() * 2500, q: .8, peak: .16, rise: .015, fall: .08, pan: s.random() - .5 }); }],

  // ---- Fireworks and results ----
  boom: [2.2, .5, s => { drum(s, 0, 52, .8, .7, { echo: .6 }); hiss(s, 0, { kind: 'lowpass', from: 2200, to: 200, peak: .4, rise: .002, fall: .5, echo: .5 }); for (let i = 0; i < 38; i++) hiss(s, .22 + s.random() ** 1.6 * 1.3, { from: 3500 + s.random() * 4500, q: 3, peak: .05 + s.random() * .06, rise: .001, fall: .018, pan: s.random() * 1.4 - .7 }); }],
  launch: [1, .26, s => { tone(s, 0, { hz: 700, to: 2300, slide: .75, peak: .12, rise: .05, hold: .4, fall: .35, echo: .3 }); hiss(s, 0, { from: 1500, to: 4200, q: 2, peak: .14, rise: .05, hold: .3, fall: .4, echo: .3 }); }],
  cheer: [3, .4, s => crowd(s, 0, 2.7, .2, 20)],
  fanfare: [4.4, .66, s => {
    // Three calls and a held chord, as heralds would play it.
    for (const [at, length, notes] of [[0, .16, [62, 66, 69]], [.22, .16, [62, 66, 69]], [.44, .34, [66, 69, 74]], [.88, .2, [64, 69, 73]], [1.16, 1.9, [66, 69, 74, 78]]]) notes.forEach((note, i) => horn(s, at, note, length, .15, { pan: i * .35 - .5 }));
    for (const at of [0, .22, .44, .66, .88, 1.02, 1.16]) drum(s, at, at === 1.16 ? 48 : 70, .5, at === 1.16 ? .8 : .25);
    cymbal(s, 1.16, .17, 2.2); [86, 90, 93, 98].forEach((note, i) => bell(s, 1.3 + i * .1, note, .08, 1.2)); crowd(s, 1.2, 2.6, .07, 12);
  }],

  // ---- The voice of each building ----
  home: [2.4, .42, s => { for (const at of [0, .8]) { bell(s, at, 62, .3, 1.9); bell(s, at, 50, .2, 1.6); knock(s, at, 260, .16); } }],
  events: [2.2, .55, s => { for (const [at, hz] of [[0, 56], [.2, 80], [.32, 80], [.44, 56], [.64, 80], [.76, 56]]) drum(s, at, hz, .6, .3); horn(s, .44, 62, .55, .16); horn(s, .44, 69, .55, .13); crowd(s, .6, 1.5, .08, 8); }],
  workshops: [1.5, .4, s => { for (const [at, hz] of [[0, 1900], [.27, 1900], [.54, 2250]]) { clink(s, at, hz, .3, .55); knock(s, at, 520, .3); } }],
  pronites: [2.2, .55, s => { for (const [at, hz] of [[0, 150], [.1, 150], [.2, 110], [.3, 110], [.4, 80]]) drum(s, at, hz, .5, .18); drum(s, .52, 50, .8, .5); cymbal(s, .52, .2, 1.5); [40, 52, 59, 64].forEach(note => tone(s, .52, { wave: 'sawtooth', hz: pitch(note), soft: 2600, peak: .12, rise: .004, hold: .4, fall: .8, echo: .3 })); }],
  qrs: [1.6, .4, s => { for (let i = 0; i < 6; i++) clink(s, i * .085, 900 + s.random() * 500, .16, .1); hiss(s, .1, { from: 170, to: 260, q: 7, peak: .5, rise: .2, fall: .4, echo: .3 }); drum(s, .74, 60, .8, .4); knock(s, .74, 210, .5); }],
  accommodations: [2.1, .36, s => { for (let i = 0; i < 16; i++) hiss(s, s.random() * 1.7, { from: 1800 + s.random() * 3000, q: 3, peak: .1 + s.random() * .14, rise: .001, fall: .02, pan: s.random() - .5 }); hiss(s, 0, { kind: 'lowpass', from: 420, peak: .12, rise: .3, fall: 1.5 }); [57, 62, 66, 69, 74].forEach((note, i) => pluck(s, .1 + i * .13, note, .3, 1)); }],
  sponsors: [1.7, .38, s => { for (let i = 0; i < 15; i++) clink(s, .02 + (i / 15) ** .8 * .95 + s.random() * .03, 1900 + s.random() * 1700, .1 + s.random() * .1, .12 + s.random() * .3, { pan: s.random() * 1.2 - .6 }); bell(s, .95, 86, .12, .7); }],
  team: [2.2, .5, s => { horn(s, 0, 57, .28, .2); horn(s, .34, 62, .9, .2); horn(s, .34, 69, .9, .15, { pan: .4 }); horn(s, .34, 54, .9, .13, { pan: -.4 }); drum(s, .34, 58, .5, .5); }],
  ambassadors: [1.7, .38, s => { [81, 86, 81, 90].forEach((note, i) => bell(s, i * .16, note, .22, 1)); }],
  account: [1.7, .38, s => { hiss(s, 0, { from: 2200, to: 7500, q: 5, peak: .5, rise: .12, fall: .4, echo: .4 }); clink(s, .1, 3100, .16, .9); [74, 81, 86].forEach((note, i) => bell(s, .28 + i * .08, note, .12, .9)); }],
  gallery: [1.1, .4, s => { for (const [at, hz] of [[0, 1500], [.075, 900]]) { knock(s, at, hz, .5); hiss(s, at, { from: 3600, q: 1, peak: .3, rise: .001, fall: .03 }); } hiss(s, .13, { from: 1900, to: 2700, q: 9, peak: .16, rise: .02, hold: .1, fall: .22 }); bell(s, .1, 93, .06, .7); }],
  merchandise: [1.5, .38, s => { bell(s, 0, 88, .2, .7); bell(s, .13, 84, .2, .8); clink(s, .42, 2600, .2, .5); knock(s, .4, 700, .4); hiss(s, .4, { from: 5000, q: 1, peak: .2, rise: .001, fall: .07 }); }],
  mess: [1.9, .36, s => { hiss(s, 0, { kind: 'highpass', from: 3600, to: 5200, peak: .3, rise: .05, hold: .3, fall: 1.1 }); for (let i = 0; i < 12; i++) { const hz = 240 + s.random() * 320; tone(s, .1 + s.random() * 1.3, { hz, to: hz * 1.8, slide: .06, peak: .16, rise: .006, fall: .06, pan: s.random() - .5 }); } clink(s, .05, 1300, .2, .5); }],
  map: [1.3, .32, s => { for (let i = 0; i < 5; i++) hiss(s, i * .06, { from: 2400 + i * 500, q: .9, peak: .2, rise: .02, fall: .06, pan: i * .2 - .4 }); marimba(s, .34, 69, .3); marimba(s, .48, 76, .3); }],
  admin: [1.1, .34, s => { for (let i = 0; i < 7; i++) clink(s, i * .06 + s.random() * .02, 2500 + s.random() * 1500, .14, .1); knock(s, .5, 330, .5); knock(s, .58, 240, .5); }],
};

/** What the island sounds like from the air. [seconds, average loudness, what to play]; both repeat without a seam. */
export const AIR = {
  day: [16, .026, s => {
    for (const [at, pan] of [[0, -.5], [5.1, .5], [10.4, -.1]]) hiss(s, at, { kind: 'lowpass', from: 420, to: 900, q: .4, peak: .26, rise: 2.4, fall: 4, pan });
    const chirp = (at, hz, times, pan) => { for (let i = 0; i < times; i++) tone(s, at + i * .13, { hz: hz * (1 + i % 2 * .12), to: hz * 1.3, slide: .06, peak: .05, rise: .012, fall: .07, echo: .5, pan }); };
    chirp(1.2, 2900, 4, -.7); chirp(4.6, 3500, 3, .6); chirp(7.3, 2500, 5, .2); chirp(9.9, 3200, 3, -.4); chirp(12.8, 2800, 4, .8); chirp(14.4, 3700, 2, -.2);
    for (const [at, pan] of [[3, .6], [11.4, -.6]]) for (let i = 0; i < 3; i++) tone(s, at + i * .3, { wave: 'triangle', hz: 1150, to: 820, slide: .22, peak: .035, rise: .03, fall: .22, echo: .6, pan });
  }],
  night: [16, .021, s => {
    for (const [at, pan] of [[0, .5], [5.4, -.5], [10.6, .1]]) hiss(s, at, { kind: 'lowpass', from: 320, to: 620, q: .4, peak: .26, rise: 2.6, fall: 4, pan });
    // Crickets: quick groups of three, from two sides.
    for (let i = 0; i < 26; i++) for (let k = 0; k < 3; k++) tone(s, i * .615 + k * .045, { hz: i % 3 ? 4300 : 3900, peak: .016 + (i % 5) * .003, rise: .008, fall: .026, pan: i % 2 ? .75 : -.7 });
    for (const at of [6.2, 6.62]) flute(s, at, 58, at > 6.3 ? .5 : .22, .035, { pan: -.5 });
    for (let i = 0; i < 40; i++) hiss(s, s.random() * 15.6, { from: 1500 + s.random() * 2500, q: 3, peak: .012 + s.random() * .03, rise: .001, fall: .02 });
  }],
};
