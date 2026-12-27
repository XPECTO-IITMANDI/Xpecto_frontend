import * as THREE from 'three';
import { HEARTH } from './night';
import { seeded, TAU } from './random';
import { GUST, SHADE, createFloats } from './weather';

/** Hand-painted surfaces. Each is a small tile of light and dark that is multiplied over a model's colour. */
export const SKINS = ['plain', 'stone', 'plank', 'shingle', 'leaf', 'rock', 'plaster', 'metal', 'cloth', 'thatch'];
/** How many ground units one tile covers. */
export const TILE = { plain: 4, stone: 2.5, plank: 1.7, shingle: 2.2, leaf: 1.9, rock: 3, plaster: 3, metal: 2, cloth: 2, thatch: 1.6 };

const SIZE = 256;
const grey = v => `rgb(${v},${v},${v})`;

const painters = {
  plain(c) { c.fillStyle = grey(200); c.fillRect(0, 0, SIZE, SIZE); },
  stone(c, random) {
    c.fillStyle = grey(112); c.fillRect(0, 0, SIZE, SIZE);
    for (let row = 0; row < 4; row++) {
      const widths = [[90, 74, 92], [76, 100, 80], [98, 70, 88], [72, 96, 88]][row];
      let x = row % 2 ? -38 : 0;
      for (const w of widths) {
        const tone = 176 + random() * 44;
        for (const at of [x, x + SIZE]) {
          const block = new Path2D(); block.roundRect(at + 3, row * 64 + 3, w - 6, 58, 9);
          c.fillStyle = grey(tone); c.fill(block);
          c.save(); c.clip(block);
          c.fillStyle = 'rgba(255,255,255,.38)'; c.fillRect(at, row * 64, w, 9); c.fillRect(at, row * 64, 8, 64);
          c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(at, row * 64 + 50, w, 14); c.fillRect(at + w - 10, row * 64, 10, 64);
          c.restore();
        }
        for (let i = 0; i < 5; i++) { c.fillStyle = `rgba(0,0,0,${.05 + random() * .09})`; c.beginPath(); c.ellipse(((x + random() * w) % SIZE + SIZE) % SIZE, row * 64 + 12 + random() * 36, 3 + random() * 8, 2 + random() * 4, random() * 3, 0, TAU); c.fill(); }
        x += w;
      }
    }
  },
  plank(c, random) {
    for (let i = 0; i < 4; i++) {
      const x = i * 64;
      c.fillStyle = grey(172 + [18, -6, 30, 6][i]); c.fillRect(x, 0, 64, SIZE);
      for (let g = 0; g < 9; g++) {
        const gx = x + 8 + random() * 48, bend = (random() - .5) * 9;
        c.strokeStyle = `rgba(0,0,0,${.07 + random() * .13})`; c.lineWidth = 1.5 + random() * 3;
        c.beginPath(); c.moveTo(gx, 0); c.bezierCurveTo(gx + bend, 85, gx - bend, 170, gx, SIZE); c.stroke();
      }
      c.strokeStyle = 'rgba(0,0,0,.22)'; c.lineWidth = 3;
      const ky = 40 + random() * 170; c.beginPath(); c.ellipse(x + 32, ky, 6, 11, 0, 0, TAU); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.34)'; c.fillRect(x + 4, 0, 6, SIZE);
      c.fillStyle = 'rgba(0,0,0,.24)'; c.fillRect(x + 54, 0, 8, SIZE);
      c.fillStyle = grey(66); c.fillRect(x - 3, 0, 6, SIZE); c.fillRect(x + 61, 0, 6, SIZE);
      const end = [30, 150, 88, 214][i];
      c.fillRect(x, end, 64, 5); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(x + 4, end + 5, 56, 4);
      c.fillStyle = grey(74); for (const [nx, ny] of [[16, -9], [46, -9], [16, 16], [46, 16]]) { c.beginPath(); c.arc(x + nx, end + ny, 3.4, 0, TAU); c.fill(); }
    }
  },
  shingle(c, random) {
    c.fillStyle = grey(96); c.fillRect(0, 0, SIZE, SIZE);
    // Lower rows first, so each row overlaps the one beneath it.
    for (let row = 4; row >= -1; row--) for (let i = -1; i < 5; i++) {
      const x = i * 64 + (row & 1 ? 32 : 0), y = row * 64 - 18, tone = 168 + ((i + 4) % 4 * 37 + (row + 4) % 4 * 53) % 44;
      const tile = new Path2D(); tile.roundRect(x + 2, y, 60, 82, [0, 0, 24, 24]);
      const shade = c.createLinearGradient(0, y + 14, 0, y + 82);
      shade.addColorStop(0, grey(tone * .62)); shade.addColorStop(.4, grey(tone)); shade.addColorStop(1, grey(Math.min(255, tone * 1.2)));
      c.fillStyle = 'rgba(0,0,0,.34)'; c.save(); c.translate(0, 7); c.fill(tile); c.restore();
      c.fillStyle = shade; c.fill(tile);
      c.save(); c.clip(tile); c.strokeStyle = 'rgba(255,255,255,.42)'; c.lineWidth = 7; c.stroke(tile); c.restore();
      c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 2.5; c.stroke(tile);
    }
  },
  leaf(c, random) {
    c.fillStyle = grey(128); c.fillRect(0, 0, SIZE, SIZE);
    for (let i = 0; i < 250; i++) {
      const x = random() * SIZE, y = random() * SIZE, turn = random() * TAU, long = 15 + random() * 13, tone = 118 + i / 250 * 100 + random() * 34;
      for (const dx of [-SIZE, 0, SIZE]) for (const dy of [-SIZE, 0, SIZE]) {
        if (x + dx < -30 || x + dx > SIZE + 30 || y + dy < -30 || y + dy > SIZE + 30) continue;
        c.save(); c.translate(x + dx, y + dy); c.rotate(turn);
        c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(2, 5, long, long * .46, 0, 0, TAU); c.fill();
        c.fillStyle = grey(tone); c.beginPath(); c.ellipse(0, 0, long, long * .44, 0, 0, TAU); c.fill();
        c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-long * .8, 0); c.lineTo(long * .8, 0); c.stroke();
        c.restore();
      }
    }
  },
  rock(c, random) {
    c.fillStyle = grey(192); c.fillRect(0, 0, SIZE, SIZE);
    for (let i = 0; i < 26; i++) {
      const x = random() * SIZE, y = random() * SIZE, r = 26 + random() * 46, points = Array.from({ length: 6 }, (_, k) => [Math.cos(k * TAU / 6 + random()) * r, Math.sin(k * TAU / 6 + random()) * r * .7]);
      c.fillStyle = random() < .5 ? `rgba(255,255,255,${.1 + random() * .2})` : `rgba(0,0,0,${.06 + random() * .14})`;
      for (const dx of [-SIZE, 0, SIZE]) for (const dy of [-SIZE, 0, SIZE]) { c.beginPath(); points.forEach(([px, py]) => c.lineTo(x + dx + px, y + dy + py)); c.fill(); }
    }
    c.strokeStyle = 'rgba(0,0,0,.24)'; c.lineWidth = 3;
    for (let i = 0; i < 6; i++) { let x = 20 + random() * 200, y = 20 + random() * 150; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 4; k++) c.lineTo(x += (random() - .5) * 40, y += 10 + random() * 12); c.stroke(); }
  },
  plaster(c, random) {
    c.fillStyle = grey(208); c.fillRect(0, 0, SIZE, SIZE);
    for (let i = 0; i < 60; i++) {
      const x = 30 + random() * 196, y = 30 + random() * 196;
      c.fillStyle = random() < .5 ? 'rgba(255,255,255,.12)' : 'rgba(90,50,0,.07)'; c.beginPath(); c.ellipse(x, y, 10 + random() * 22, 5 + random() * 12, random() * 3, 0, TAU); c.fill();
    }
    // Bricks showing where the plaster has worn away.
    for (const [x, y] of [[40, 60], [66, 82], [170, 190], [196, 168], [150, 40]]) { c.fillStyle = grey(150); c.beginPath(); c.roundRect(x, y, 34, 15, 4); c.fill(); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(x + 3, y + 2, 28, 3); }
  },
  metal(c, random) {
    const sheen = c.createLinearGradient(0, 0, 0, SIZE);
    for (const [at, v] of [[0, 178], [.3, 232], [.45, 200], [.75, 168], [1, 178]]) sheen.addColorStop(at, grey(v));
    c.fillStyle = sheen; c.fillRect(0, 0, SIZE, SIZE);
    for (let i = 0; i < 26; i++) { c.strokeStyle = `rgba(255,255,255,${.1 + random() * .16})`; c.lineWidth = 1.5; const x = random() * 220, y = random() * 240; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 14 + random() * 26, y + 5); c.stroke(); }
  },
  cloth(c) {
    for (let x = 0; x < SIZE; x++) { c.fillStyle = grey(196 + Math.sin(x / SIZE * TAU * 4) * 24); c.fillRect(x, 0, 1, SIZE); }
    c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = 1.4;
    for (let y = 4; y < SIZE; y += 8) { c.beginPath(); c.moveTo(0, y); c.lineTo(SIZE, y); c.stroke(); }
  },
  thatch(c, random) {
    c.fillStyle = grey(150); c.fillRect(0, 0, SIZE, SIZE);
    for (let row = 4; row >= 0; row--) {
      for (let i = 0; i < 90; i++) {
        const x = i / 90 * SIZE + random() * 3, y = row * 64 - 24, tone = 140 + random() * 96;
        c.strokeStyle = grey(tone); c.lineWidth = 4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (random() - .5) * 8, y + 72 + random() * 16); c.stroke();
      }
      c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(0, row * 64 - 24, SIZE, 12);
    }
  },
};

/** One skin on its own canvas, for pictures and page textures. */
export function tiles(name) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  painters[name](canvas.getContext('2d'), seeded(31 + SKINS.indexOf(name) * 7));
  return canvas;
}

/** All skins as the layers of one texture. A canvas row 0 is the bottom of the tile, so paint upside down. */
function skinTexture() {
  const pixels = new Uint8Array(SIZE * SIZE * SKINS.length * 4);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const c = canvas.getContext('2d', { willReadFrequently: true });
  c.translate(0, SIZE); c.scale(1, -1);
  SKINS.forEach((name, i) => {
    painters[name](c, seeded(31 + i * 7));
    pixels.set(c.getImageData(0, 0, SIZE, SIZE).data, i * SIZE * SIZE * 4);
  });
  const texture = new THREE.DataArrayTexture(pixels, SIZE, SIZE, SKINS.length);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

/**
 * The materials every model shares: vertex colours times a painted skin, with a sky-lit rim and shiny metal.
 * `sway` is the same for leaves, which move in the wind. Advance `wind.value` in seconds.
 * `dark.value` runs from 0 (day) to 1 (night), when windows light up and the village glows from within.
 */
export function createPaint() {
  const skins = { value: skinTexture() }, wind = { value: 0 }, dark = { value: 0 }, floats = createFloats();
  const make = (sway, options) => {
    const material = new THREE.MeshLambertMaterial({ vertexColors: true, ...options });
    material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, { skins, wind, dark, floats });
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec3 skin; varying vec3 vSkin; varying vec3 vPlace; varying float vShade; uniform float wind;' + SHADE + GUST)
        .replace('#include <project_vertex>', `#include <project_vertex>
          vec4 spot = vec4(transformed, 1.);
          #ifdef USE_INSTANCING
            spot = instanceMatrix * spot;
          #endif
          vPlace = (modelMatrix * spot).xyz;
          // Follow the sunlight down to the ground, where shadows are worked out. Balloons fly above their own.
          vec2 below = vPlace.xz + vPlace.y * vec2(.75, -.4);
          vShade = vPlace.y > 7.4 ? clouded(below, wind) : shade(below, wind);`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vSkin = skin;
          ${sway ? `#ifdef USE_INSTANCING
            mat4 rooted = modelMatrix * instanceMatrix;
          #else
            mat4 rooted = modelMatrix;
          #endif
          // Every plant leans downwind as a gust passes, springs back, and rustles.
          vec3 lee = normalize(vec3(1., 0., .3) * mat3(rooted)), root = rooted[3].xyz;
          float phase = root.x * .35 + root.z * .5, blow = gust(root.xz, wind), bend = max(0., position.y - .5);
          transformed += lee * bend * (blow * .1 + sin(wind * 1.7 + phase) * .02 + sin(wind * 5.2 + phase * 2.) * .022 * blow);
          transformed += normal * sin(wind * 5.5 + position.x * 3. + position.z * 4. + phase) * .028 * (.35 + blow) * min(1., bend);` : ''}`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vSkin; varying vec3 vPlace; varying float vShade; uniform float dark; uniform highp sampler2DArray skins; ${HEARTH} ${SHADE}`)
        .replace('#include <color_fragment>', '#include <color_fragment>\nfloat worn = texture(skins, vSkin).r * 1.275; diffuseColor.rgb *= mix(1., worn, .92);')
        .replace('#include <opaque_fragment>', `
          vec3 eye = normalize(vViewPosition), sky = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);
          float facing = saturate(dot(normal, eye)), lift = saturate(dot(normal, sky) * .6 + .5);
          outgoingLight += diffuseColor.rgb * pow(1. - facing, 2.5) * lift * mix(vec3(.55, .62, .72), vec3(.16, .26, .6), dark);
          if (vSkin.z > 6.5 && vSkin.z < 7.5) {
            vec3 bounce = reflect(-eye, normal);
            vec3 sun = normalize((viewMatrix * vec4(-.55, .8, .28, 0.)).xyz);
            outgoingLight += diffuseColor.rgb * smoothstep(-.1, .9, dot(bounce, sky)) * mix(.38, .16, dark) + vec3(1., .94, .74) * pow(max(dot(bounce, sun), 0.), 22.) * mix(.75, .3, dark);
          }
          outgoingLight = shaded(outgoingLight, vShade, dark);
          outgoingLight += diffuseColor.rgb * vec3(1., .47, .14) * hearth(vPlace) * dark * .85;
          outgoingLight = max(vec3(0.), mix(vec3(dot(outgoingLight, vec3(.3, .59, .11))), outgoingLight, 1.05));
          // Kit marks window panes by adding .3 to their skin's number, and cloth lit from inside by adding .15.
          if (abs(fract(vSkin.z) - .15) < .07) outgoingLight += diffuseColor.rgb * vec3(1., .62, .3) * dark * .95;
          if (abs(fract(vSkin.z) - .3) < .1) outgoingLight = mix(outgoingLight, vec3(1., .68, .22), dark);
          #include <opaque_fragment>`);
    };
    material.customProgramCacheKey = () => `village-${sway}`;
    return material;
  };
  return {
    solid: make(false), leafy: make(true, { side: THREE.DoubleSide }), wind, dark, floats,
    fire: new THREE.MeshBasicMaterial({ vertexColors: true }),
    puff: new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#c9d6e8', emissiveIntensity: .5, transparent: true, opacity: .62, depthWrite: false }),
    dispose() { skins.value.dispose(); },
  };
}
