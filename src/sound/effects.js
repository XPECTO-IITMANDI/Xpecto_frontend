import { bansuri, bell, blips, braam, choir, clap, clink, cymbal, drum, flute, hiss, horn, horns, impact, knock, marimba, organ, piano, pitch, pluck, powerDown, riser, roll, spiccato, strings, sub, swellUp, synth, taiko, tick, tone } from './instruments';
import { DRIVE, LEAN, nati } from './music';

// The times of the opening film in village/camera.js: its cuts, and the moment the camera reaches the island.
const CUTS = [3.6, 6.1, 8.7], LAND = 12.1, BEAT = 60 / 96, STEP = BEAT / 4;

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

/** [seconds, how loud, what to play, { hall }]. `loud` is the highest point, so quiet things stay quiet. With `hall`, it is played in the great hall of the score. */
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
  spark: [2, .42, s => { hiss(s, 0, { from: 2600, to: 8200, q: 3, peak: .2, rise: .06, fall: .5, echo: .4 }); [74, 77, 81, 86, 88, 93].forEach((note, i) => bell(s, i * .062, note, .2 - i * .015, .9)); clink(s, .37, 3300, .14, .9); blips(s, .3, 7, .5, .05); }, { hall: true }],
  coin: [.7, .3, s => { clink(s, 0, 2100, .2, .16); clink(s, .075, 2800, .22, .45); }],

  // ---- Travelling ----
  // The clouds close with a rush that swells from below, and part on the far side with a soft, deep drum.
  whoosh: [1, .42, s => { hiss(s, 0, { from: 260, to: 1700, q: .8, peak: .5, rise: .34, fall: .5, echo: .2 }); hiss(s, .1, { kind: 'lowpass', from: 300, to: 160, peak: .4, rise: .3, fall: .45 }); tone(s, 0, { hz: 44, to: 62, slide: .6, peak: .32, rise: .45, fall: .35 }); swellUp(s, 0, .6, .05); }],
  part: [2, .3, s => { hiss(s, 0, { from: 1500, to: 320, q: .7, peak: .5, rise: .16, fall: .75, echo: .25 }); taiko(s, 0, .3, { size: 1.6, echo: .6 }); [81, 86, 88].forEach((note, i) => bell(s, .12 + i * .07, note, .05, .7)); }, { hall: true }],
  fly: [2.2, .3, s => { hiss(s, 0, { from: 340, to: 1100, q: .9, peak: .5, rise: .8, fall: 1.3, echo: .2, pan: -.35 }); hiss(s, .2, { from: 500, to: 260, q: .8, peak: .35, rise: .7, fall: 1.2, echo: .2, pan: .35 }); tone(s, 0, { hz: 38, to: 52, slide: 1.4, peak: .25, rise: .9, fall: 1 }); }],
  // The title lands: the great blast of the trailers, a drum, a crash and a choir. Heard when the opening film is skipped.
  slam: [4.6, .76, s => { braam(s, 0, [26, 38, 45, 50], 1.1, .9, { fall: 1.8 }); impact(s, 0, .85); choir(s, 0, [50, 57, 62, 69], 1.1, .08, { rise: .1, fall: 2 }); bell(s, .12, 86, .07, 1.6); }, { hall: true }],

  /**
   * The music of the opening film, cut to its shots. At sea a low hum, a high string and a clock that counts; among the
   * dancers the drums of the nati, the flute of the hills and running strings; at the lamp everything stops, its hum
   * dies and a piano starts the tune without finishing it; up over the hall it all rises at once, and the island lands
   * with the great blast.
   */
  overture: [18.5, .8, s => {
    const [dancers, lamp, rise] = CUTS;
    for (const note of [26, 38, 45]) tone(s, 0, { hz: pitch(note), peak: note === 26 ? .1 : .07, rise: 2.8, hold: lamp - 2.9, fall: .1 });
    strings(s, .3, 81, lamp - .6, .06, { rise: 2.2, fall: .15, vibrato: 6 });
    strings(s, .3, 74, lamp - .6, .05, { rise: 2.6, fall: .15 });
    [50, 57].forEach((note, i) => strings(s, .1, note, lamp - .4, .05, { rise: 1.8, fall: .12, pan: i ? .5 : -.5 }));
    taiko(s, .35, .45, { size: 1.7, echo: .9 }); tone(s, .35, { hz: 60, to: 30, slide: 1.2, peak: .3, rise: .003, fall: 1.6 });
    for (let i = 0; i * BEAT < lamp - .05; i++) tick(s, i * BEAT, .025 + i * BEAT * .01, i % 2 === 1, { pan: i % 2 ? .25 : -.25 });
    for (let i = 0; 1.25 + i * STEP < lamp - .1; i++) synth(s, 1.25 + i * STEP, i % 4 === 3 ? 69 : 62, STEP * 1.6, .02 + i * .0012, { open: 400 + i * 45, pan: i % 2 ? .45 : -.45 });

    taiko(s, dancers, .7);
    DRIVE.forEach((up, i) => spiccato(s, dancers + i * STEP, 50 + up, LEAN[i] ? .16 : .09, { pan: -.25 }));
    nati(s, dancers, .22);
    [50, 53, 57].forEach((note, i) => strings(s, dancers, note, 2.2, .05, { rise: .3, fall: .15, pan: i * .4 - .4 }));
    [[1, 69, .6, 0], [3, 76, .6, -2], [5, 74, .6, 2]].forEach(([eighth, note, length, from]) => bansuri(s, dancers + eighth * BEAT / 2, note, length, .16, { from, pan: .2 }));

    powerDown(s, lamp, 1.5, .13);
    piano(s, lamp + .8, 69, .2); piano(s, lamp + 1.45, 76, .17);
    choir(s, lamp + .8, [50, 57, 62], 1.5, .06, { vowel: 'u', rise: 1.1, fall: .3 });

    riser(s, rise, LAND - rise, .11);
    swellUp(s, LAND - 2, 2, .16);
    // B flat, C, then A major, which wants to go home to D.
    for (const [from, to, root, chord, loud] of [[rise, rise + BEAT * 2, 46, [50, 53, 58, 62], .6], [rise + BEAT * 2, rise + BEAT * 4, 48, [52, 55, 60, 64], .8], [rise + BEAT * 4, LAND, 45, [49, 52, 57, 61, 64], 1]]) {
      for (let t = from, i = 0; t < to - .02; t += STEP, i++) spiccato(s, t, root + DRIVE[i % 16], (LEAN[i % 16] ? .15 : .085) * (.6 + .4 * loud), { pan: -.25 });
      chord.forEach((note, i) => strings(s, from, note, to - from, .07 * loud, { rise: .25, fall: .12, pan: i * .35 - .6 }));
      if (loud > .7) chord.slice(1, 4).forEach(note => horns(s, from, note + 12, to - from, .09 * loud, { rise: .3, fall: .1 }));
    }
    for (let t = rise; t < LAND - .03; t += t < LAND - 1.5 ? BEAT / 2 : STEP) tick(s, t, .04 + (t - rise) * .012, false, { pan: .2 });
    for (const [at, peak] of [[rise, .5], [rise + BEAT * 2, .55], [LAND - 1.5, .5], [LAND - .9, .65], [LAND - .6, .55], [LAND - .3, .7]]) taiko(s, at, peak);
    roll(s, LAND - 1.5, 1.45, .2);

    braam(s, LAND, [26, 38, 45, 50], 1.6, .9, { fall: 2.4 });
    impact(s, LAND, .85);
    choir(s, LAND, [50, 57, 62, 69], 1.6, .1, { rise: .12, fall: 2.6 });
    for (const note of [74, 81]) strings(s, LAND, note, 1.8, .06, { rise: .1, fall: 2.6 });
    [86, 93, 98].forEach((note, i) => bell(s, LAND + .25 + i * .09, note, .05, 1.6));
  }, { hall: true }],

  /** The last spark reaches the lamp, and it burns again: the blast, the choir in a major key at last, and the tune finished. */
  ignite: [9, .8, s => {
    riser(s, 0, 1.2, .1, { base: 147 }); swellUp(s, .2, 1, .15);
    braam(s, 1.2, [26, 38, 45], 1.4, .6, { fall: 2 });
    impact(s, 1.2, .7);
    choir(s, 1.2, [50, 54, 57, 62, 66], 4.2, .09, { rise: .3, fall: 2.4 });
    organ(s, 1.2, [50, 57, 62, 66, 69], 4.2, .09, { stops: 'full', rise: .3, fall: 2 });
    sub(s, 1.2, 38, 4, .08);
    [[1.2, 69, .55], [1.8, 76, .55], [2.4, 74, .9], [3.35, 78, 1.8]].forEach(([at, note, length]) => { horns(s, at, note, length, .14); horns(s, at, note - 12, length, .11, { pan: -.2 }); strings(s, at, note + 12, length, .05, { rise: .1 }); });
    [86, 90, 93, 98, 102].forEach((note, i) => bell(s, 1.25 + i * .08, note, .06, 1.8, { pan: i * .3 - .6 }));
    taiko(s, 2.4, .5); taiko(s, 3.35, .6); cymbal(s, 3.35, .14, 3);
  }, { hall: true }],

  // ---- The sky and the ground ----
  // Night falls with the organ and the clock; the day rises on running strings and horns, with the birds.
  night: [3.4, .34, s => { organ(s, 0, [50, 57, 62, 65], 1.6, .12, { rise: .4, fall: 1.2 }); [86, 81, 77, 74, 69].forEach((note, i) => bell(s, .1 + i * .13, note, .12, 1.2)); tick(s, 1.3, .06); tick(s, 1.92, .06, true); }, { hall: true }],
  day: [3, .36, s => { [53, 57, 60, 65, 69, 72].forEach((note, i) => spiccato(s, i * .07, note, .1)); strings(s, .38, 77, 1, .08, { rise: .2 }); horns(s, .38, 65, 1, .1); horns(s, .38, 72, 1, .08); cymbal(s, .4, .05, 1.2); for (const [at, hz] of [[.7, 2600], [.82, 3000], [1.1, 2700], [1.19, 3200], [1.28, 2900]]) tone(s, at, { hz, to: hz * 1.25, slide: .05, peak: .07, rise: .01, fall: .07, echo: .4, pan: .4 }); }, { hall: true }],
  splash: [.8, .34, s => { hiss(s, 0, { from: 700, to: 2600, q: .7, peak: .5, rise: .01, fall: .34, echo: .15 }); [[.05, 520], [.13, 760], [.2, 620], [.29, 980]].forEach(([at, hz]) => tone(s, at, { hz, to: hz * 1.7, slide: .05, peak: .16, rise: .004, fall: .07 })); }],
  thud: [.35, .34, s => { drum(s, 0, 82, .6, .16); hiss(s, 0, { kind: 'lowpass', from: 900, to: 300, peak: .2, rise: .004, fall: .12 }); }],
  rustle: [.6, .26, s => { for (let i = 0; i < 7; i++) hiss(s, i * .055 + s.random() * .03, { from: 3000 + s.random() * 2500, q: .8, peak: .16, rise: .015, fall: .08, pan: s.random() - .5 }); }],

  // ---- Fireworks and results ----
  boom: [2.2, .5, s => { drum(s, 0, 52, .8, .7, { echo: .6 }); hiss(s, 0, { kind: 'lowpass', from: 2200, to: 200, peak: .4, rise: .002, fall: .5, echo: .5 }); for (let i = 0; i < 38; i++) hiss(s, .22 + s.random() ** 1.6 * 1.3, { from: 3500 + s.random() * 4500, q: 3, peak: .05 + s.random() * .06, rise: .001, fall: .018, pan: s.random() * 1.4 - .7 }); }],
  launch: [1, .26, s => { tone(s, 0, { hz: 700, to: 2300, slide: .75, peak: .12, rise: .05, hold: .4, fall: .35, echo: .3 }); hiss(s, 0, { from: 1500, to: 4200, q: 2, peak: .14, rise: .05, hold: .3, fall: .4, echo: .3 }); }],
  cheer: [3, .4, s => crowd(s, 0, 2.7, .2, 20)],
  fanfare: [5, .7, s => {
    // The call of the theme in D major on the horns, over the great drums, and the crowd goes up.
    for (const [at, peak, size] of [[0, .5, 1], [.31, .3, .8], [.62, .55, 1], [.94, .65, 1.2]]) taiko(s, at, peak, { size });
    [[0, 69, .28], [.31, 76, .28], [.62, 74, .28], [.94, 78, 1.7]].forEach(([at, note, length]) => { horns(s, at, note, length, .15); horns(s, at, note - 12, length, .12, { pan: -.25 }); });
    [62, 66, 69].forEach((note, i) => strings(s, .94, note, 1.7, .06, { rise: .1, pan: i * .4 - .4 }));
    cymbal(s, .94, .17, 2.4); [86, 90, 93, 98].forEach((note, i) => bell(s, 1.05 + i * .1, note, .08, 1.2)); crowd(s, 1, 2.6, .07, 12);
  }, { hall: true }],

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
