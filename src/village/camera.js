import * as THREE from 'three';

/** Where the camera stands, what it looks at, and how wide it sees (degrees, top to bottom). */
export const pose = () => ({ eye: new THREE.Vector3(), look: new THREE.Vector3(), fov: 22 });
export const ease = t => { t = THREE.MathUtils.clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };
export function mix(out, a, b, t) { out.eye.lerpVectors(a.eye, b.eye, t); out.look.lerpVectors(a.look, b.look, t); out.fov = a.fov + (b.fov - a.fov) * t; return out; }
/**
 * The usual view, from high above with a long lens, as strategy games use: how far away the camera stands, how steeply
 * it looks down, and how far back from the middle it aims. Wide screens show the whole island; narrow ones fill the height and pan sideways.
 */
export const LENS = 22, DEEP = 78;
export function overlook(aspect) {
  const fit = THREE.MathUtils.clamp(39.5 / (Math.tan(THREE.MathUtils.degToRad(LENS / 2)) * aspect), DEEP, 125);
  return { fit, pitch: .72, rest: aspect < 1 ? -4.2 : -2.5 };
}
/** Upright screens see a narrow slice, so give them a wider lens. */
const widen = (fov, aspect) => aspect >= 1 ? fov : THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(fov / 2)) * Math.min(1.5, 1 + (1 - aspect) * .75)));

// The opening film, shot by shot: [second, eye, look, lens]. Low over the sea past the ship; among the dancers round the
// bonfire; up the great lamp that has gone out; then over the campus hall and up until the whole island is in view.
const shots = film => film.map(shot => shot.map(([at, eye, look, fov]) => ({ at, row: [...eye, ...look, fov] })));
const FILM = shots([
  [[0, [-5.5, 1.5, 52], [6, 3.4, 26], 34], [3.6, [1.2, 2.1, 43.5], [6.4, 4.6, 14], 34]],
  [[3.6, [-3.9, 1.15, 8.8], [.3, 1.2, 4.3], 32], [6.1, [-1.3, .95, 9.5], [.1, 1.2, 4.4], 31]],
  [[6.1, [1.6, 2.9, -9], [-.4, 4.4, -18.4], 40], [8.7, [-.9, 6.6, -9.6], [-.5, 6.2, -18.4], 34]],
  [[8.7, [12.4, 6.4, 11.4], [-1.6, 3.2, -3], 40], [10.2, [12.6, 13, 17], [-2, 3, -4], 36], [11.6, [9.6, 28, 32], [-.6, 2.4, -3], 29], [13, [6, 42, 46], [0, 2, -2], 25]],
]);
// An upright screen would cut off the ship and the dancers, so there the first two shots stand further back.
const UPRIGHT = [...shots([
  [[0, [.6, 2.4, 62], [8.4, 4.4, 30], 36], [3.6, [4.8, 2.9, 55], [9., 4.6, 30], 34]],
  [[3.6, [-3.4, 1.5, 12.6], [.2, 1.9, 4.4], 34], [6.1, [-1.2, 1.3, 13.2], [.1, 1.9, 4.4], 32]],
]), ...FILM.slice(2)];
export const FLIGHT_LENGTH = 13, LANDING = 3;

/** How bright the opening film is at `t` seconds: it dips to black at every cut. */
export const cut = t => FILM.slice(1).reduce((least, [{ at }]) => Math.min(least, THREE.MathUtils.smoothstep(Math.abs(t - at), .03, .26)), THREE.MathUtils.smoothstep(t, 0, .7));

/** Writes the pose of the opening film at `t` seconds into `out`: a smooth curve through every key of the shot. */
export function fly(t, aspect, out) {
  const film = aspect < 1 ? UPRIGHT : FILM, keys = film.findLast(shot => t >= shot[0].at) ?? film[0], last = keys.length - 2, i = Math.min(last, Math.max(0, keys.findLastIndex(key => key.at <= t)));
  const a = keys[i], b = keys[i + 1], span = b.at - a.at, u = THREE.MathUtils.clamp((t - a.at) / span, 0, 1);
  const slope = (n, k) => { const p = keys[Math.max(0, n - 1)], q = keys[Math.min(keys.length - 1, n + 1)]; return (q.row[k] - p.row[k]) / (q.at - p.at) * span; };
  const v = a.row.map((from, k) => {
    const to = b.row[k], u2 = u * u, u3 = u2 * u;
    return from * (2 * u3 - 3 * u2 + 1) + slope(i, k) * (u3 - 2 * u2 + u) + to * (3 * u2 - 2 * u3) + slope(i + 1, k) * (u3 - u2);
  });
  out.eye.set(v[0], v[1], v[2]); out.look.set(v[3], v[4], v[5]); out.fov = widen(v[6], aspect);
  return out;
}

// Where to stand to see each building without another one in the way: [turn to the right, height], both in radians.
const STAND = {
  home: [0, .4], events: [.1, .58], workshops: [-.4, .52], pronites: [.45, .46], qrs: [0, .4], accommodations: [-.3, .46], sponsors: [-.4, .4], team: [.4, .46],
  ambassadors: [.3, .46], account: [.1, .4], gallery: [.4, .4], merchandise: [-.15, .4], mess: [.3, .58], map: [.15, .4], admin: [-.5, .4], lamp: [.02, .44],
};

/** Writes a view of one building from close by into `out`. The camera drifts round it as `t` runs. `aside` leaves room for a caption. */
export function closeUp({ id, top, height }, t, aspect, aside, out) {
  const fov = widen(30, aspect), half = Math.tan(THREE.MathUtils.degToRad(fov / 2)), narrow = aspect < 1;
  const away = Math.max((height * .5 + 1.6) / half, 5.4 / (half * aspect)) * (aside && !narrow ? 1.2 : 1.05);
  const [stand, pitch] = STAND[id], turn = stand + Math.sin(t * .16) * .22;
  out.eye.set(top.x + Math.sin(turn) * Math.cos(pitch) * away, height * .45 + Math.sin(pitch) * away, top.z + Math.cos(turn) * Math.cos(pitch) * away);
  out.look.set(top.x, height * .45, top.z);
  // The caption sits at the bottom of a phone, and at the left of a wide screen.
  if (aside && narrow) out.look.y -= away * half * .42;
  else if (aside) { const shift = away * half * aspect * .26; out.look.x -= Math.cos(turn) * shift; out.look.z += Math.sin(turn) * shift; }
  out.fov = fov;
  return out;
}
