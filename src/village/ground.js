import * as THREE from 'three';
import { HEARTH } from './night';
import { TAU, seeded } from './random';
import { riverbed } from './river';
import { SHADE } from './weather';

/** The lawn is a rounded rectangle this far from the centre in each direction; the beach runs on past it. */
export const LAND = { x: 32, z: 20 };
const BEACH = 6.4, SEA = -1.3;
const SPAN = { x: LAND.x + BEACH + 1.5, z: LAND.z + BEACH + 1.5 };

/** The coastline: where the lawn ends in a direction, pushed out by `out` units. */
export function edge(angle, out = 0) {
  const c = Math.cos(angle), s = Math.sin(angle);
  const reach = (Math.abs(c) ** 2.9 + Math.abs(s) ** 2.9) ** (-1 / 2.9);
  const wobble = 1 + Math.sin(angle * 3 + .6) * .022 + Math.sin(angle * 5) * .02 + Math.sin(angle * 9 + 1) * .013;
  const x = c * reach * LAND.x * wobble, z = s * reach * LAND.z * wobble;
  if (!out) return [x, z];
  const nx = x / LAND.x ** 2, nz = z / LAND.z ** 2, n = Math.hypot(nx, nz);
  return [x + nx / n * out, z + nz / n * out];
}
/** How each building is turned: towards the middle of the village. */
export const facing = ([x]) => x === 0 ? 0 : x < 0 ? .52 : -.52;
/** The middle of the paved square, where every path starts. */
export const SQUARE = [0, 4.6];
const doorstep = ([x, z]) => { const turn = facing([x]); return [x + Math.sin(turn) * 4.4, z + Math.cos(turn) * 4.4]; };
const bend = ([x, z]) => [x * .55, SQUARE[1] + (z - SQUARE[1]) * .22];
/** A point on the path from the square (t = 0) to the door of the building at `at` (t = 1). */
export function lane(at, t) {
  const door = doorstep(at), mid = bend(door), u = 1 - t;
  return [0, 1].map(i => u * u * SQUARE[i] + 2 * u * t * mid[i] + t * t * door[i]);
}

const coast = (c, out, wave = 0, random = null) => {
  c.beginPath();
  for (let i = 0; i <= 240; i++) c.lineTo(...edge(i / 240 * TAU, out + (random ? (random() - .5) * wave : Math.sin(i * .9) * wave)));
  c.closePath();
};

/** Sand, lawn, paths and yards, painted once on a canvas. */
function paintGround(places, detail) {
  const canvas = document.createElement('canvas');
  canvas.width = SPAN.x * 2 * detail; canvas.height = SPAN.z * 2 * detail;
  const c = canvas.getContext('2d'), random = seeded(91);
  c.scale(detail, detail); c.translate(SPAN.x, SPAN.z);
  const anywhere = () => [(random() - .5) * SPAN.x * 2, (random() - .5) * SPAN.z * 2];
  const blot = (x, z, r, color, squash = .7) => {
    const fade = c.createRadialGradient(0, 0, 0, 0, 0, r);
    fade.addColorStop(0, color); fade.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'));
    c.save(); c.translate(x, z); c.scale(1, squash); c.fillStyle = fade; c.fillRect(-r, -r, r * 2, r * 2); c.restore();
  };

  // Beach.
  c.fillStyle = '#f7dc9c'; c.fillRect(-SPAN.x, -SPAN.z, SPAN.x * 2, SPAN.z * 2);
  for (let i = 0; i < 420; i++) blot(...anywhere(), 1 + random() * 2.6, random() < .5 ? 'rgba(255,240,196,.5)' : 'rgba(222,176,104,.32)');
  c.lineWidth = 2.6; c.strokeStyle = 'rgba(196,146,82,.5)'; coast(c, 4.5, .12); c.stroke();
  c.lineWidth = 3.4; c.strokeStyle = 'rgba(176,132,80,.42)'; coast(c, 6.2, .1); c.stroke();
  c.lineWidth = .1; c.strokeStyle = 'rgba(190,140,74,.35)'; for (const out of [1.5, 2.2, 2.9]) { coast(c, out, .16); c.stroke(); }
  for (let i = 0; i < 1500; i++) { const [x, z] = anywhere(); c.fillStyle = ['rgba(255,250,226,.9)', 'rgba(184,132,68,.55)', 'rgba(255,170,150,.8)'][i % 9 ? i % 2 : 2]; c.beginPath(); c.ellipse(x, z, .05 + random() * .07, .05, random() * 3, 0, TAU); c.fill(); }

  // Earth bank, then the lawn with a ragged fringe.
  c.fillStyle = 'rgba(140,92,42,.35)'; coast(c, .95, .1); c.fill();
  c.fillStyle = '#96602f'; coast(c, .42, .06); c.fill();
  const rough = seeded(12);
  c.fillStyle = '#5a9c22'; coast(c, .16, .34, rough); c.fill();
  c.save(); coast(c, -.08, .1); c.clip();
  c.fillStyle = '#79b636'; c.fillRect(-SPAN.x, -SPAN.z, SPAN.x * 2, SPAN.z * 2);
  c.save(); c.rotate(Math.PI / 4); c.fillStyle = 'rgba(168,214,84,.28)';
  for (let x = -20; x < 20; x++) for (let y = -20; y < 20; y++) if ((x + y) % 2) c.fillRect(x * 2.1, y * 2.1, 2.1, 2.1);
  c.restore();
  for (let i = 0; i < 210; i++) blot(...anywhere(), 1.6 + random() * 4, random() < .55 ? 'rgba(70,146,24,.26)' : 'rgba(190,220,96,.24)');
  c.lineWidth = 3.4; c.strokeStyle = 'rgba(52,112,20,.32)'; coast(c, -.6); c.stroke();
  // Blades of grass.
  c.lineCap = 'round';
  for (let i = 0; i < 9000; i++) {
    const [x, z] = anywhere(), tall = .12 + random() * .24;
    c.strokeStyle = ['rgba(56,122,18,.36)', 'rgba(190,226,104,.36)', 'rgba(104,178,34,.5)'][i % 3]; c.lineWidth = .05 + random() * .04;
    c.beginPath(); c.moveTo(x, z); c.lineTo(x + (random() - .5) * .16, z - tall); c.stroke();
  }

  // Paths from the square to every door.
  const square = SQUARE, paths = grow => {
    for (const { at } of places) {
      const door = doorstep(at);
      c.beginPath(); c.moveTo(...square); c.quadraticCurveTo(...bend(door), ...door); c.stroke();
    }
    c.beginPath(); c.moveTo(...square); c.lineTo(0, LAND.z + 1); c.stroke();
    c.beginPath(); c.ellipse(...square, 5 + grow, 2.9 + grow, 0, 0, TAU); c.fill();
  };
  for (const [color, wide, grow] of [['rgba(48,104,18,.4)', 2.75, .55], ['#a9763a', 2.3, .3], ['#dcb06a', 1.95, .1], ['#ecc987', 1.35, -.25]]) { c.strokeStyle = c.fillStyle = color; c.lineWidth = wide; paths(grow); }
  // Paving stones in rings round the square.
  for (let ring = 0; ring < 6; ring++) {
    const n = 7 + ring * 7, r = .12 + ring * .165;
    for (let i = 0; i < n; i++) {
      const a = (i + ring * .37) / n * TAU, x = square[0] + Math.cos(a) * r * 4.7, z = square[1] + Math.sin(a) * r * 2.75, turn = Math.atan2(Math.sin(a) * 2.75, Math.cos(a) * 4.7);
      for (const [dx, dz, color] of [[.04, .08, 'rgba(96,66,34,.55)'], [0, 0, ['#c5bda9', '#b3aa95', '#d4ccb9', '#bcb4a4'][(i * 3 + ring) % 4]]]) {
        c.save(); c.translate(x + dx, z + dz); c.rotate(turn); c.fillStyle = color; c.beginPath(); c.roundRect(-.3, -.27, .6, .54, .14); c.fill(); c.restore();
      }
    }
  }
  for (let i = 0; i < 900; i++) { const [x, z] = lane(places[i % places.length].at, random()); c.fillStyle = ['rgba(150,104,52,.6)', 'rgba(255,238,190,.75)'][i % 2]; c.beginPath(); c.ellipse(x + (random() - .5) * 1.7, z + (random() - .5) * 1.7, .06 + random() * .09, .05 + random() * .04, 0, 0, TAU); c.fill(); }

  // The river's banks: worn turf, wet earth, then pebbles.
  for (const [out, color] of [[1.15, 'rgba(48,96,18,.28)'], [.75, '#8a6a3a'], [.5, '#b99c68'], [.3, '#cbb58a']]) { c.fillStyle = color; riverbed(c, out); c.fill(); }

  // Each building stands on a mown plot with a stone kerb, and darkens the ground it touches.
  for (const { at } of places) {
    c.save(); c.translate(...at); c.rotate(-facing(at));
    const plot = (half, color) => { c.fillStyle = color; c.beginPath(); c.roundRect(-half, -half, half * 2, half * 2, .7); c.fill(); };
    plot(4.45, 'rgba(48,96,18,.3)'); plot(4.2, '#a57a43'); plot(4.08, '#ecca8d'); plot(3.84, '#cfa668'); plot(3.74, '#e2bf83');
    for (let i = 0; i < 130; i++) { c.fillStyle = ['rgba(142,98,46,.35)', 'rgba(255,236,186,.5)'][i % 2]; c.beginPath(); c.ellipse((random() - .5) * 7.2, (random() - .5) * 7.2, .08 + random() * .16, .06 + random() * .08, random() * 3, 0, TAU); c.fill(); }
    c.filter = `blur(${detail * .42}px)`; plot(3.5, 'rgba(74,42,10,.5)'); c.filter = 'none';
    c.restore();
  }
  // Flowers.
  for (let i = 0; i < 260; i++) {
    const [x, z] = anywhere();
    if (places.some(({ at }) => Math.hypot(x - at[0], z - at[1]) < 6.8) || Math.hypot(x, z - 4.6) < 6) continue;
    const tint = ['#ffffff', '#ffe14d', '#ff8fc0', '#ffffff'][i % 4];
    for (let k = 0; k < 5; k++) { c.fillStyle = tint; c.beginPath(); c.arc(x + Math.cos(k * TAU / 5) * .11, z + Math.sin(k * TAU / 5) * .09, .075, 0, TAU); c.fill(); }
    c.fillStyle = '#ffb400'; c.beginPath(); c.arc(x, z, .06, 0, TAU); c.fill();
  }
  c.restore();
  // Cut the river out of the ground; its bed lies underneath.
  c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; riverbed(c, .06); c.fill(); c.globalCompositeOperation = 'source-over';
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** The island: a flat lawn, a low bank, then sand sloping under the water. */
export function createGround(places, detail, { dark, wind, floats }) {
  const rings = [[-12, 0], [-1.2, 0], [-.05, 0], [.12, -.1], [.4, -.62], [.8, -.74], [2.6, -.95], [4.4, -1.24], [6.4, -1.75]], around = 160;
  const at = [0, 0, 0], index = [];
  for (const [out, y] of rings) for (let i = 0; i < around; i++) { const [x, z] = edge(i / around * TAU, out); at.push(x, y, z); }
  for (let i = 0; i < around; i++) index.push(0, 1 + (i + 1) % around, 1 + i);
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < around; i++) {
    const a = 1 + r * around + i, b = 1 + r * around + (i + 1) % around, c = a + around, d = b + around;
    index.push(a, b, c, b, d, c);
  }
  const uv = [];
  for (let i = 0; i < at.length; i += 3) uv.push(at[i] / SPAN.x / 2 + .5, .5 - at[i + 2] / SPAN.z / 2);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index); geometry.computeVertexNormals();
  const material = new THREE.MeshLambertMaterial({ map: paintGround(places, detail), alphaTest: .5 });
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { dark, wind, floats });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPlace;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlace = position;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vPlace; uniform float dark; uniform float wind; ${HEARTH} ${SHADE}`)
      .replace('#include <opaque_fragment>', 'outgoingLight = shaded(outgoingLight, shade(vPlace.xz, wind), dark);\noutgoingLight += diffuseColor.rgb * vec3(1., .47, .14) * hearth(vPlace) * dark * .75;\n#include <opaque_fragment>');
  };
  const ground = new THREE.Mesh(geometry, material);
  ground.receiveShadow = true;
  return ground;
}

/** Water that runs from clear turquoise over the sand to deep blue, with moving ripples and surf. */
export function createSea({ dark, wind: time, floats }, haze, low) {
  const outs = [3, 4, 5, 6, 7.5, 9.5, 12, 16, 22, 32, 50, 130], around = 160, at = [], shore = [], index = [];
  for (const out of outs) for (let i = 0; i < around; i++) { const [x, z] = edge(i / around * TAU, out); at.push(x, SEA, z); shore.push(out - 4.7); }
  for (let r = 0; r < outs.length - 1; r++) for (let i = 0; i < around; i++) {
    const a = r * around + i, b = r * around + (i + 1) % around, c = a + around, d = b + around;
    index.push(a, b, c, b, d, c);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  geometry.setAttribute('shore', new THREE.Float32BufferAttribute(shore, 1));
  geometry.setIndex(index);
  const material = new THREE.ShaderMaterial({
    transparent: true, uniforms: { time, dark, floats, low, haze: { value: haze } },
    vertexShader: 'attribute float shore; varying float vShore; varying float vFar; varying vec2 vAt; void main() { vShore = shore; vAt = position.xz; vec4 seen = modelViewMatrix * vec4(position, 1.); vFar = -seen.z; gl_Position = projectionMatrix * seen; }',
    fragmentShader: `
      uniform float time; uniform float dark; uniform float low; uniform vec3 haze; varying float vShore; varying float vFar; varying vec2 vAt; ${SHADE}
      vec2 hash(vec2 p) { p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(hash(i).x, hash(i + vec2(1, 0)).x, f.x), mix(hash(i + vec2(0, 1)).x, hash(i + vec2(1, 1)).x, f.x), f.y); }
      // Distance to the edges of drifting cells, which reads as light on shallow water.
      float cells(vec2 p) { vec2 i = floor(p), f = fract(p); float a = 8., b = 8.;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), o = .5 + .42 * sin(time * .9 + 6.28 * hash(i + g)); float d = length(g + o - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
        return b - a; }
      void main() {
        float wander = (noise(vAt * .32 + time * .05) - .5) * 1.5, away = vShore + wander;
        vec3 shallow = vec3(.12, .78, .74), mid = vec3(.015, .47, .69), deep = vec3(.008, .2, .47);
        vec3 color = mix(mix(shallow, mid, smoothstep(.2, 7., away)), deep, smoothstep(6., 34., away));
        float net = cells(vAt * .46 + noise(vAt * .3 + time * .04) * 1.3), light = pow(1. - smoothstep(0., .34, net), 2.6) * smoothstep(.2, .75, noise(vAt * .2 + 7. - time * .05));
        color += light * mix(.34, .07, smoothstep(0., 14., away)) * vec3(.7, 1., .95);
        color *= .95 + .1 * noise(vAt * .16 - time * .06);
        // Two lines of surf roll in; a third always hugs the sand.
        float surf = smoothstep(.42, .05, abs(away - .12 + sin(time * .8 + vAt.x * .22) * .16));
        for (int i = 0; i < 2; i++) { float run = fract(time * .085 + float(i) * .5), line = mix(5.6, .1, run);
          surf = max(surf, smoothstep(.3, .04, abs(away - line)) * smoothstep(0., .22, run) * (1. - smoothstep(.86, 1., run)) * step(.34, noise(vAt * .75 + float(i) * 9. + time * .1)) * .85); }
        color = mix(color, vec3(.93, 1., 1.), surf);
        color = shaded(color, shade(vAt, time) * .8, dark);
        // At night: ink-blue water, a trail of moonlight, and the village's lights along the shore.
        float moon = smoothstep(15., 2., abs(vAt.x + 25. + vAt.y * .22)) * (.14 + light * 1.1) + light * .08;
        vec3 late = color * vec3(.03, .06, .19) + vec3(.004, .014, .065) + moon * vec3(.2, .3, .52) + surf * vec3(.05, .09, .2) + vec3(1., .42, .1) * smoothstep(6., 0., away) * (.05 + .2 * light);
        color = mix(color, late, dark);
        color = mix(color, haze, low * smoothstep(38., 128., vFar));
        gl_FragColor = vec4(color, max(surf, smoothstep(-.75, 1.7, away) * .93 + smoothstep(3., 9., away) * .07));
        #include <colorspace_fragment>
      }`,
  });
  return new THREE.Mesh(geometry, material);
}
