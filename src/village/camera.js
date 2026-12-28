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

// The opening flight: [second, eye, look, lens]. In over the sea towards the snow peaks, past the ship, above the gate
// and the bonfire, round the campus hall, and up until the whole island is in view.
const FLIGHT = [
  [0, [-12, 2.2, 58], [2, 7.4, 10], 36],
  [2.2, [-6, 2.3, 40], [2.6, 6, 8], 37],
  [4, [-1.2, 6.6, 24.5], [.6, 4.6, 2], 40],
  [5.6, [1.8, 9.4, 12.5], [-.4, 5.4, -4], 42],
  [7.2, [10.5, 11.5, 7], [-3, 5, -6], 40],
  [8.6, [12, 21, 20], [-2, 3, -4], 34],
  [10, [8, 38, 40], [0, 2, -2], 27],
].map(([at, eye, look, fov]) => ({ at, row: [...eye, ...look, fov] }));
export const FLIGHT_LENGTH = 10, LANDING = 3;

/** Writes the pose of the opening flight at `t` seconds into `out`: a smooth curve through every key. */
export function fly(t, aspect, out) {
  const last = FLIGHT.length - 2, i = Math.min(last, Math.max(0, FLIGHT.findIndex(key => key.at > t) - 1 + (t >= FLIGHT_LENGTH ? FLIGHT.length : 0)));
  const a = FLIGHT[i], b = FLIGHT[i + 1], span = b.at - a.at, u = THREE.MathUtils.clamp((t - a.at) / span, 0, 1);
  const slope = (n, k) => { const p = FLIGHT[Math.max(0, n - 1)], q = FLIGHT[Math.min(FLIGHT.length - 1, n + 1)]; return (q.row[k] - p.row[k]) / (q.at - p.at) * span; };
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
