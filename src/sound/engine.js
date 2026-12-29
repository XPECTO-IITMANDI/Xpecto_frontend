import { AIR, EFFECTS } from './effects';
import { BAR, BARS, andDrums, byDay, byNight } from './music';
import { record, recordLoop } from './studio';

// [what to play, average loudness]
const MUSIC = { day: [byDay, .07], night: [byNight, .065], drums: [andDrums, .06] };
const MUSIC_LEVEL = .6;
// Made while the visitor looks around, so the first use of each is on time.
const FIRST = ['fly', 'press', 'tap', 'slam', 'pop', 'whoosh', 'part', 'open', 'close', 'hover'];
// These are made after the music, a little at a time.
const LATER = Object.keys(EFFECTS).filter(name => !FIRST.includes(name) && !['fanfare', 'cheer', 'launch'].includes(name));

// Recordings are kept for as long as the page is open. The loops are made one at a time, so a phone is never busy with all of them.
const made = new Map(), taped = new Map();
let making = Promise.resolve();
function effect(name, hurry = true) {
  if (!made.has(name)) {
    const [seconds, loud, perform] = EFFECTS[name];
    made.set(name, record(perform, { seconds, loud, rate: 32000, seed: name.length * 31 + name.charCodeAt(0), hurry }));
  }
  return made.get(name);
}
function tape(kind, name) {
  const key = `${kind} ${name}`;
  if (!taped.has(key)) {
    making = making.catch(() => { /* That one stays silent. */ }).then(() => {
      if (kind === 'air') { const [seconds, power, perform] = AIR[name]; return recordLoop(perform, { seconds, power }); }
      const [perform, power] = MUSIC[name];
      return recordLoop(perform, { parts: BARS, seconds: BAR, power });
    });
    taped.set(key, making);
  }
  return taped.get(key);
}
/** Makes what is heard first while the opening screen still waits for an answer: later the camera flies, and the page is busy. */
export async function rehearse(night) {
  for (const name of FIRST) await effect(name, false);
  const sky = night ? 'night' : 'day';
  await tape('air', sky); await tape('music', sky);
}

/**
 * Plays the site's sounds through `context`, which the caller must create on a click or key press: browsers keep
 * a page silent until then.
 */
export function createEngine(context) {
  const master = context.createGain(), limit = context.createDynamicsCompressor(), music = context.createGain(), air = context.createGain(), effects = context.createGain();
  master.gain.value = 0;
  Object.assign(limit.threshold, { value: -10 }); limit.ratio.value = 8; limit.release.value = .18;
  effects.gain.value = .9;
  for (const bus of [music, air, effects]) bus.connect(master);
  master.connect(limit).connect(context.destination);

  const loops = new Map();
  let mood = { night: false, live: false, music: 0, air: 0 }, ended = false, level_ = 1, playing_ = false;

  /** Fades one loop in or out. Each is made the first time it is wanted, and all keep the same beat. */
  function loop(kind, name, level) {
    const key = `${kind} ${name}`;
    let part = loops.get(key);
    if (!part) {
      if (!level) return;
      const gain = context.createGain(); gain.gain.value = 0; gain.connect(kind === 'air' ? air : music);
      part = { gain };
      loops.set(key, part);
      tape(kind, name).then(buffer => {
        if (ended) return;
        const source = context.createBufferSource();
        source.buffer = buffer; source.loop = true; source.connect(gain);
        // Join in where the music already is.
        const at = context.currentTime + .05;
        source.start(at, at % buffer.duration);
        gain.gain.setTargetAtTime(part.level, at, .5);
      });
    }
    part.level = level;
    part.gain.gain.setTargetAtTime(level, context.currentTime, .7);
  }

  return {
    context,
    /** Turns everything up or down without a click. */
    on(playing) {
      const { currentTime } = context;
      playing_ = playing;
      master.gain.cancelScheduledValues(currentTime);
      // Ears hear steps of loudness, not of power.
      master.gain.setTargetAtTime(playing ? .85 * level_ ** 1.8 : 0, currentTime, playing ? .25 : .08);
    },
    /** How loud everything is, from 0 to 1. */
    volume(level) { level_ = level; if (playing_) this.on(true); },
    /** Sets the scene: `night`, `live` for the extra drums, and how loud the `music` and the `air` are, from 0 to 1. */
    scene(next) {
      mood = { ...mood, ...next };
      const { night, live } = mood, { currentTime } = context;
      music.gain.setTargetAtTime(mood.music * MUSIC_LEVEL, currentTime, .6);
      air.gain.setTargetAtTime(mood.air * .8, currentTime, .6);
      // The sea comes first: it is ready long before the music is.
      loop('air', night ? 'night' : 'day', mood.air ? 1 : 0); loop('air', night ? 'day' : 'night', 0);
      loop('music', night ? 'night' : 'day', mood.music ? 1 : 0); loop('music', night ? 'day' : 'night', 0);
      loop('music', 'drums', live && mood.music ? .8 : 0);
    },
    /** Plays an effect. `pan` is from -1 (left) to 1 (right), and `duck` lowers the music for that many seconds. */
    play(name, { gain = 1, pan = 0, rate = 1, duck = 0, late = .4 } = {}) {
      const asked = context.currentTime;
      effect(name).then(buffer => {
        // A click that is answered late sounds like a mistake.
        if (ended || context.currentTime - asked > late) return;
        const source = context.createBufferSource(), level = context.createGain(), side = context.createStereoPanner();
        source.buffer = buffer; source.playbackRate.value = rate; level.gain.value = gain; side.pan.value = Math.max(-1, Math.min(1, pan));
        source.connect(level).connect(side).connect(effects); source.start();
        if (duck) { const { currentTime } = context; music.gain.setTargetAtTime(mood.music * MUSIC_LEVEL * .3, currentTime, .08); music.gain.setTargetAtTime(mood.music * MUSIC_LEVEL, currentTime + duck, .5); }
      });
    },
    /** Makes the effects ready to play: the most common ones now, the rest once the music is on. */
    async prepare() {
      const all = async (names, hurry) => { for (const name of names) { if (ended) return; await effect(name, hurry); } };
      await all(FIRST, true);
      setTimeout(() => { making = making.then(() => all(LATER, false)); }, 500);
    },
    close() { ended = true; context.close(); },
  };
}
