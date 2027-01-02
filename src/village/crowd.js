import * as THREE from 'three';
import { AIR, DONE } from './air';

const RATE = 15, SQUARE = [0, 4.6];

/**
 * The people of the fest: bodies made in Blender that move as real people did in a studio (see tools/blender/motion.py).
 * `share` is how many of them come. Those close to the camera get their full detail once refine() has brought the fine bodies.
 * `slice` is from pace.js.
 */
export async function createCrowd(scene, people, sheet, { box: [x0, x1, z0, z1], day, night }, air, slice, { share = 1, shadows = 2048 } = {}) {
  const { cast, joints, legs, parents, clips, crowd } = people, turns = people.array('turns'), path = people.array('path'), bones = parents.length, half = bones * 4;
  const everyone = crowd.filter((person, i) => share >= 1 || person.ring !== undefined || (i * .618) % 1 < share).map(person => {
    const who = cast.indexOf(person.who), [begin, count, speed] = clips[person.clip], long = count / RATE, line = person.path; let lengths = null, whole = 0;
    if (line) lengths = line.map((p, i) => { const q = line[(i + 1) % line.length], d = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), from = whole; whole += d; return [from, d]; });
    return { ...person, who, begin, count, speed, long, lengths, whole, x: person.at?.[0], y: person.at?.[1], z: person.at?.[2], turn: person.turn, clip: person.clip, base: [begin, count, speed] };
  });
  const total = everyone.length, wide = bones * 2, data = new Float32Array(wide * total * 4), moves = new THREE.DataTexture(data, wide, total, THREE.RGBAFormat, THREE.FloatType); moves.needsUpdate = true;
  const css = text => new THREE.Color(text), uniforms = { ...air, sheet: { value: sheet }, moves: { value: moves }, dayLight: day, nightLight: night };
  const BODY = `uniform highp sampler2D moves; attribute vec4 joint; attribute vec4 weight; attribute vec4 place; attribute float own; attribute float size;
    vec3 turned(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
    void body(inout vec3 at, inout vec3 normal) {
      vec3 p = vec3(0.), n = vec3(0.); int row = int(own + .5);
      for (int i = 0; i < 4; i++) { float w = weight[i] / 63.; if (w < .01) continue; int b = int(joint[i] + .5) * 2; vec4 q = texelFetch(moves, ivec2(b, row), 0); vec3 shift = texelFetch(moves, ivec2(b + 1, row), 0).xyz; p += (turned(q, at) + shift) * w; n += turned(q, normal) * w; }
      float c = cos(place.w), s = sin(place.w); p *= size; at = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c) + place.xyz; normal = vec3(n.x * c + n.z * s, n.y, -n.x * s + n.z * c);
    }`;
  const material = new THREE.ShaderMaterial({
    uniforms, vertexShader: `${BODY} attribute float part; attribute vec3 top; attribute vec3 bottom; attribute float skin; attribute vec4 glow; varying vec4 vGlow; varying vec3 vAt; varying vec3 vNormal_; varying vec2 vUv_; varying vec3 vDye; varying float vFoot; 
      void main() { vec3 at = position, n = normal; body(at, n); vAt = at; vNormal_ = n; vUv_ = vec2(uv.x, .125 - uv.y) * 7.99987793; vFoot = at.y - place.y; vGlow = glow; vDye = part < .5 ? vec3(1.) : part < 1.5 ? top : part < 2.5 ? bottom : part < 3.5 ? vec3(skin) : vec3(1.); gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.); }`,
    fragmentShader: `${AIR} uniform sampler2D sheet; uniform sampler2D dayLight; uniform sampler2D nightLight; varying vec3 vAt; varying vec3 vNormal_; varying vec2 vUv_; varying vec3 vDye; varying float vFoot; varying vec4 vGlow;
      void main() {
        vec4 ink = texture2D(sheet, vUv_); if (ink.a < .4) discard; vec3 base = min(pow(ink.rgb, vec3(2.2)) * vDye, .72), normal = normalize(vNormal_), view = normalize(cameraPosition - vAt); if (!gl_FrontFacing) normal = -normal;
        // The ground's baked light says whether they stand in the sun, and what the lamps around them do.
        vec2 uv = (vAt.xz - vec2(${x0.toFixed(1)}, ${z0.toFixed(1)})) / vec2(${(x1 - x0).toFixed(1)}, ${(z1 - z0).toFixed(1)}); float sunny = vGlow.w < 0. ? smoothstep(.62, 1.1, grey(baked(dayLight, uv))) : vGlow.w;
        float facing = max(dot(normal, sun), 0.), wrap = pow(1. - max(dot(normal, view), 0.), 3.), low = smoothstep(0., .5, vFoot), own = shadowed(vAt + normal * .03 + sun * .05, normal);
        vec3 sky = mix(vec3(.2, .19, .14), vec3(.36, .46, .64), normal.y * .5 + .5) * mix(.5, 1., low), lit = SUNLIGHT * facing * sunny * (1. - own * .85) * (1. - clouded(vAt.xz) * .8);
        vec3 light = sky * mix(.7, 1., sunny) + lit + SUNLIGHT * wrap * max(dot(-view, sun) * .5 + .5, 0.) * sunny * .22;
        if (dark > 0.) { vec3 lamps = vGlow.w < 0. ? baked(nightLight, uv) * 1.3 : vGlow.rgb * 1.5; vec3 moon = vec3(.036, .05, .09) + MOONLIGHT * 1.5 * facing + hearth(vAt, normal) * .9; light = mix(light, lamps * (.75 + .45 * (1. - abs(normal.y))) * mix(1., .75, low) + moon, dark); }
        vec3 color = base * light; float nh = max(dot(normal, normalize(view + sun)), 0.); color += SUNLIGHT * (1. - dark) * pow(nh, 24.) * .05 * sunny * (1. - own);
        gl_FragColor = vec4(distant(color, vAt), 1.); ${DONE}
      }`,
  });
  // One geometry for each kind of person at each level of detail, drawn once for everybody of that kind.
  const make = (from, who, level) => {
    const key = `${who}/${level}`, geometry = new THREE.InstancedBufferGeometry(), people = from;
    geometry.setAttribute('position', new THREE.BufferAttribute(people.array(`${key}/at`), 3)); geometry.setAttribute('normal', new THREE.BufferAttribute(people.array(`${key}/normal`), 3, true)); geometry.setAttribute('uv', new THREE.BufferAttribute(people.array(`${key}/uv`), 2, true));
    geometry.setAttribute('joint', new THREE.BufferAttribute(people.array(`${key}/joint`), 4)); geometry.setAttribute('weight', new THREE.BufferAttribute(people.array(`${key}/weight`), 4)); geometry.setAttribute('part', new THREE.BufferAttribute(people.array(`${key}/part`), 1)); geometry.setIndex(new THREE.BufferAttribute(people.array(`${key}/index`), 1));
    const most = everyone.filter(p => p.who === who).length || 1, slot = (name, n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(most * n), n).setUsage(THREE.DynamicDrawUsage); geometry.setAttribute(name, a); return a; };
    const mesh = new THREE.Mesh(geometry, material), slots = { place: slot('place', 4), own: slot('own', 1), size: slot('size', 1), top: slot('top', 3), bottom: slot('bottom', 3), skin: slot('skin', 1), glow: slot('glow', 4) };
    mesh.frustumCulled = false; geometry.instanceCount = 0; scene.add(mesh); return { mesh, slots, geometry, n: 0 };
  };
  const plain = []; let full = null; for (const who of cast.keys()) { plain.push(make(people, who, 1)); await slice(); }
  for (const person of everyone) Object.assign(person, { dyes: [css(person.top), css(person.bottom)] });

  // Their shadows: the crowd alone, seen from the sun, over whatever part of the island the camera shows.
  const target = shadows ? new THREE.WebGLRenderTarget(shadows, shadows, { depthTexture: new THREE.DepthTexture(shadows, shadows, THREE.UnsignedIntType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }) : null, eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 160), only = new THREE.Scene();
  const flat = target && new THREE.ShaderMaterial({ uniforms: { moves: { value: moves } }, vertexShader: `${BODY} void main() { vec3 at = position, n = normal; body(at, n); gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.); }`, fragmentShader: 'void main() { gl_FragColor = vec4(1.); }', side: THREE.DoubleSide, colorWrite: false });
  const cast_ = bodies => { if (target) for (const { geometry } of bodies) { const mesh = new THREE.Mesh(geometry, flat); mesh.frustumCulled = false; only.add(mesh); } };
  if (target) air.shades.value = target.depthTexture;
  cast_(plain);

  const Q = new Float32Array(bones * 4), P = new Float32Array(bones * 3);
  /** Writes the bones of one person, `s` seconds into their clip. */
  function pose(person, row, s) {
    const f = ((s * RATE) % person.count + person.count) % person.count, i = Math.floor(f), w = f - i, a = (person.begin + i) * half, b = (person.begin + (i + 1) % person.count) * half, rest = joints[person.who], leg = legs[person.who], pa = (person.begin + i) * 3, pb = (person.begin + (i + 1) % person.count) * 3;
    for (let k = 0; k < bones; k++) {
      const o = k * 4; let dot = 0; for (let c = 0; c < 4; c++) dot += turns[a + o + c] * turns[b + o + c];
      const sign = dot < 0 ? -w : w; let x = turns[a + o] * (1 - w) + turns[b + o] * sign, y = turns[a + o + 1] * (1 - w) + turns[b + o + 1] * sign, z = turns[a + o + 2] * (1 - w) + turns[b + o + 2] * sign, q = turns[a + o + 3] * (1 - w) + turns[b + o + 3] * sign; const n = 1 / Math.hypot(x, y, z, q); x *= n; y *= n; z *= n; q *= n;
      Q[o] = x; Q[o + 1] = y; Q[o + 2] = z; Q[o + 3] = q;
      const p = parents[k], [rx, ry, rz] = rest[k];
      if (p < 0) for (let c = 0; c < 3; c++) P[c] = (path[pa + c] * (1 - w) + path[pb + c] * w) / 10000 * leg;
      else { const r = rest[p], u = p * 4; turn(Q[u], Q[u + 1], Q[u + 2], Q[u + 3], rx - r[0], ry - r[1], rz - r[2]); P[k * 3] = P[p * 3] + T[0]; P[k * 3 + 1] = P[p * 3 + 1] + T[1]; P[k * 3 + 2] = P[p * 3 + 2] + T[2]; }
      const to = (row * wide + k * 2) * 4; turn(x, y, z, q, rx, ry, rz);
      data[to] = x; data[to + 1] = y; data[to + 2] = z; data[to + 3] = q; data[to + 4] = P[k * 3] - T[0]; data[to + 5] = P[k * 3 + 1] - T[1]; data[to + 6] = P[k * 3 + 2] - T[2];
    }
  }
  const T = [0, 0, 0]; function turn(x, y, z, w, a, b, c) { const tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); T[0] = a + w * tx + y * tz - z * ty; T[1] = b + w * ty + z * tx - x * tz; T[2] = c + w * tz + x * ty - y * tx; }
  /** Moves someone on along their round, or round the fire. */
  function walk(person, t) {
    if (person.ring !== undefined) { const a = person.ring + t * .06; person.x = SQUARE[0] + Math.sin(a) * 3.7; person.z = SQUARE[1] + Math.cos(a) * 2.35; person.turn = Math.atan2(-Math.sin(a) * 3.7, -Math.cos(a) * 2.35); return; }
    if (!person.path) return;
    const line = person.path, n = line.length, s = (person.phase * person.whole * 7.3 + t * person.base[2] * person.size) % person.whole; let i = person.leg ?? 0; if (person.lengths[i][0] > s) i = 0; while (i < n - 1 && person.lengths[i + 1][0] <= s) i++; person.leg = i;
    const p = line[i], q = line[(i + 1) % n], r = line[(i + 2) % n], u = (s - person.lengths[i][0]) / Math.max(1e-6, person.lengths[i][1]);
    person.x = p[0] + (q[0] - p[0]) * u; person.y = p[1] + (q[1] - p[1]) * u; person.z = p[2] + (q[2] - p[2]) * u; person.turn = Math.atan2((q[0] - p[0]) * (1 - u) + (r[0] - q[0]) * u, (q[2] - p[2]) * (1 - u) + (r[2] - q[2]) * u);
  }
  let count = 0, party = null; const spot = new THREE.Vector3(), lens = new THREE.Matrix4(), around = new THREE.Frustum(), ball = new THREE.Sphere(new THREE.Vector3(), .9), middle = new THREE.Vector3();
  return {
    total,
    /** From now on, people near the camera are drawn with these bodies. */
    refine(bodies) { full = cast.map((_, who) => make(bodies, who, 0)); cast_(full); },
    /** What only draws their shadows, for a renderer that wants to get ready. */
    shadows: target && { scene: only, eye, target },
    /** People near this place wave and clap for a while. */
    cheer(x, z, t) { party = { x, z, until: t + 5 }; },
    tick(t, camera) {
      count++; lens.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); around.setFromProjectionMatrix(lens);
      for (const group of [...plain, ...(full ?? [])]) group.n = 0;
      const close = 26 / Math.max(.2, camera.fov / 40);
      everyone.forEach((person, row) => {
        walk(person, t); spot.set(person.x, person.y + .4, person.z); ball.center.copy(spot); if (!around.intersectsSphere(ball)) return;
        const far = spot.distanceTo(camera.position) * camera.fov / 40, happy = party && t < party.until && !person.path && person.ring === undefined && Math.hypot(person.x - party.x, person.z - party.z) < 11;
        if (happy !== !!person.happy) { const [begin, count_, speed] = happy ? clips[row % 3 ? 'cheer' : 'wave'] : person.base; Object.assign(person, { happy, begin, count: count_, speed }); }
        // Those far off move at half the pace of the picture, by turns.
        if (far < 30 || (count + row) % 2 === 0 || !person.posed) { pose(person, row, person.phase * person.long + t); person.posed = true; }
        const group = (full && far < close * .55 ? full : plain)[person.who], i = group.n++, { place, own, size, top, bottom, skin, glow } = group.slots;
        place.setXYZW(i, person.x, person.y, person.z, person.turn); own.setX(i, row); size.setX(i, person.size); top.setXYZ(i, ...person.dyes[0]); bottom.setXYZ(i, ...person.dyes[1]); skin.setX(i, person.skin); glow.setXYZW(i, ...(person.lamps ?? [0, 0, 0]), person.sun ?? -1);
      });
      moves.needsUpdate = true;
      for (const { mesh, geometry, slots, n } of [...plain, ...(full ?? [])]) { geometry.instanceCount = n; mesh.visible = n > 0; if (n) for (const a of Object.values(slots)) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } }
    },
    /** Draws the crowd's shadows for the part of the ground around `look` that is `reach` across. */
    shade(renderer, look, reach) {
      if (!target) return;
      const { value: sun } = air.sun, wide_ = Math.min(46, reach); middle.copy(look); eye.left = eye.bottom = -wide_; eye.right = eye.top = wide_;
      eye.position.copy(middle).addScaledVector(sun, 80); eye.up.set(0, 1, 0); eye.lookAt(middle); eye.updateMatrixWorld(); eye.updateProjectionMatrix();
      // Move in whole texels, or the edges of the shadows shimmer.
      const one = 2 * wide_ / shadows, local = middle.set(0, 0, 0).applyMatrix4(eye.matrixWorldInverse); eye.translateX(local.x % one * -1); eye.translateY(local.y % one * -1); eye.updateMatrixWorld();
      const before = renderer.getRenderTarget(); renderer.setRenderTarget(target); renderer.clear(); renderer.render(only, eye); renderer.setRenderTarget(before);
      air.castFrom.value.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse); air.casting.value = 1;
    },
    dispose() { target?.depthTexture.dispose(); target?.dispose(); moves.dispose(); flat?.dispose(); },
  };
}
