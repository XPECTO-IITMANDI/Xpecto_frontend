import { AIR, EFFECTS } from './effects';
import { BAR, BARS, RING, andDrums, byDay, byNight } from './music';
import { record, recordLoop } from './studio';

// [what to play, average loudness]. The score is played in the great hall.
const MUSIC = { day: [byDay, .055], night: [byNight, .052], drums: [andDrums, .045] };
const MUSIC_LEVEL = .6, HALL = .6;
// Made while the visitor looks around, so the first use of each is on time.
const FIRST = ['press', 'tap', 'slam', 'pop', 'whoosh', 'part', 'open', 'close', 'hover', 'fly'];
// These are made after the music, a little at a time. The opening film is made only when it is about to play.
const LATER = Object.keys(EFFECTS).filter(name => !FIRST.includes(name) && !['overture', 'cheer', 'launch'].includes(name));

// Recordings are kept for as long as the page is open. The loops are made one at a time, so a phone is never busy with all of them.
const made = new Map(), taped = new Map();
let making = Promise.resolve();
function effect(name, hurry = true) {
  if (!made.has(name)) {
    const [seconds, loud, perform, { hall = false } = {}] = EFFECTS[name];
    made.set(name, record(perform, { seconds, loud, rate: 32000, seed: name.length * 31 + name.charCodeAt(0), hurry, hall }));
  }
  return made.get(name);
}
function tape(kind, name) {
  const key = `${kind} ${name}`;
  if (!taped.has(key)) {
    making = making.catch(() => { /* That one stays silent. */ }).then(() => {
      if (kind === 'air') { const [seconds, power, perform] = AIR[name]; return recordLoop(perform, { seconds, power }); }
      const [perform, power] = MUSIC[name];
      return recordLoop(perform, { parts: BARS, seconds: BAR, power, hall: HALL, ring: RING });
    });
    taped.set(key, making);
  }
  return taped.get(key);
}
/**
 * Makes what is heard first while the opening screen still waits for an answer: later the camera flies, and the page
 * is busy. With `film`, the opening film's music comes first of all.
 */
export async function rehearse(night, film) {
  if (film) await effect('overture', false);
  for (const name of FIRST) await effect(name, false);
  const sky = night ? 'night' : 'day';
  await tape('air', sky); await tape('music', sky);
}
/** A recording of one effect or loop, for tools/score.html. */
export const recording = (kind, name) => kind === 'effect' ? effect(name) : tape(kind, name);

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
  // The last link listens to what comes out, so the page can move with the music. It passes the sound on unchanged,
  // and sits in the chain because some browsers don't run a node that leads nowhere.
  const ear = context.createAnalyser(), heard = new Float32Array(512);
  ear.fftSize = 512;
  master.connect(limit).connect(ear).connect(context.destination);

  const loops = new Map(), sounding = new Map();
  let mood = { night: false, live: false, music: 0, air: 0, film: false }, ended = false, level_ = 1, playing_ = false;
  // The moment the score's first bar began. Every loop keeps to it, so they stay in time with each other.
  let origin = 0;
  // While the opening film plays, the score waits for it to end.
  const loudness = () => mood.film ? 0 : mood.music * MUSIC_LEVEL;
  const where = (at, duration) => ((at - origin) % duration + duration) % duration;

  /** Starts a loop's recording at the right bar. */
  function run(part, at) {
    const source = context.createBufferSource();
    source.buffer = part.buffer; source.loop = true; source.connect(part.gain);
    source.start(at, where(at, part.buffer.duration));
    part.source = source;
  }
  /** Fades one loop in or out. Each is made the first time it is wanted. */
  function loop(kind, name, level) {
    const key = `${kind} ${name}`;
    let part = loops.get(key);
    if (!part) {
      if (!level) return;
      const gain = context.createGain(); gain.gain.value = 0; gain.connect(kind === 'air' ? air : music);
      part = { gain, kind };
      loops.set(key, part);
      tape(kind, name).then(buffer => {
        if (ended) return;
        part.buffer = buffer;
        // Join in where the music already is.
        const at = context.currentTime + .05;
        run(part, at);
        gain.gain.setTargetAtTime(part.level, at, .5);
      });
    }
    part.level = level;
    part.gain.gain.setTargetAtTime(level, context.currentTime, .7);
  }
  /** Starts the score from its first bar, as the opening film ends on the island. */
  function fromTheTop() {
    origin = context.currentTime + .03;
    for (const part of loops.values()) if (part.kind === 'music' && part.source) { part.source.stop(origin); run(part, origin); }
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
    /** How loud it is right now: the power of the last hundredth of a second or so. */
    level() { ear.getFloatTimeDomainData(heard); let power = 0; for (const v of heard) power += v * v; return Math.sqrt(power / heard.length); },
    /**
     * Sets the scene: `night`, `live` for the extra drums, how loud the `music` and the `air` are, from 0 to 1, and
     * `film` while the opening film plays its own music. When it ends, the score starts from the top.
     */
    scene(next) {
      const was = mood.film;
      mood = { ...mood, ...next };
      const { night, live } = mood, { currentTime } = context;
      if (was && !mood.film) fromTheTop();
      music.gain.cancelScheduledValues(currentTime);
      music.gain.setTargetAtTime(loudness(), currentTime, mood.film ? .08 : was ? .9 : .6);
      air.gain.setTargetAtTime(mood.air * .8, currentTime, .6);
      // The sea comes first: it is ready long before the music is.
      loop('air', night ? 'night' : 'day', mood.air ? 1 : 0); loop('air', night ? 'day' : 'night', 0);
      loop('music', night ? 'night' : 'day', mood.music ? 1 : 0); loop('music', night ? 'day' : 'night', 0);
      loop('music', 'drums', live && mood.music ? .8 : 0);
    },
    /**
     * Plays an effect. `pan` is from -1 (left) to 1 (right), and `duck` lowers the music for that many seconds. An
     * effect that is ready later than `late` seconds is left out, or with `catchUp` starts where it would be by now, to
     * stay in time with a picture. `cut` silences the effect of that name, and `unless` leaves this one out while that one plays.
     */
    play(name, { gain = 1, pan = 0, rate = 1, duck = 0, late = .4, catchUp = false, cut, unless } = {}) {
      const asked = context.currentTime;
      if (cut) for (const { source, level } of sounding.get(cut) || []) { level.gain.setTargetAtTime(0, asked, .12); source.stop(asked + .6); }
      if (unless && sounding.get(unless)?.size) return;
      effect(name).then(buffer => {
        const behind = context.currentTime - asked;
        // A click that is answered late sounds like a mistake.
        if (ended || behind > late || behind > buffer.duration - 1) return;
        const source = context.createBufferSource(), level = context.createGain(), side = context.createStereoPanner(), playing = { source, level };
        source.buffer = buffer; source.playbackRate.value = rate; level.gain.value = gain; side.pan.value = Math.max(-1, Math.min(1, pan));
        source.connect(level).connect(side).connect(effects); source.start(0, catchUp ? behind : 0);
        if (!sounding.has(name)) sounding.set(name, new Set());
        sounding.get(name).add(playing);
        source.onended = () => sounding.get(name).delete(playing);
        if (duck) { const { currentTime } = context; music.gain.setTargetAtTime(loudness() * .3, currentTime, .08); music.gain.setTargetAtTime(loudness(), currentTime + duck, .5); }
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
