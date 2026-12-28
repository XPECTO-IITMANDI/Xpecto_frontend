/**
 * Draws the clouds in public/village/clouds: light is followed through a heap of soft puffs, so that they get bright
 * tops, blue undersides and creases between the billows. Used by art.html.
 */
import { seeded } from '/src/village/random.js';

// [x, y, z, radius] of the puffs, and the height of the flat underside.
const SHAPES = {
  // A broad heap.
  1: { flat: -.66, seed: 3, puffs: [[-1.5, -.3, 0, .5], [-.95, .12, -.1, .6], [-.12, .5, -.15, .76], [.78, .22, -.05, .62], [1.42, -.2, 0, .52], [2.02, -.46, .05, .32], [-2.05, -.48, .05, .3], [.35, -.22, .5, .6], [-.62, -.3, .5, .56]] },
  // A tower leaning to one side.
  2: { flat: -.86, seed: 11, puffs: [[-.62, .72, -.05, .56], [.1, .3, 0, .66], [-1.12, .02, 0, .58], [.86, -.16, .05, .62], [1.52, -.52, 0, .42], [-1.58, -.44, .05, .48], [.22, -.42, .5, .62], [-.62, -.42, .5, .58], [-.12, 1.06, -.1, .4]] },
  // A long low bank.
  3: { flat: -.44, seed: 29, puffs: [[-1.72, -.12, 0, .42], [-1.08, .14, -.05, .5], [-.4, -.04, .15, .5], [.32, .2, -.05, .6], [1.05, -.02, .1, .5], [1.68, -.16, 0, .4], [2.18, -.28, 0, .24], [-2.22, -.28, 0, .24], [0, -.16, .45, .42]] },
  // A round one, billowing on every side.
  4: { flat: -1.4, seed: 37, puffs: [[0, .12, 0, .84], [-1.02, .16, 0, .6], [1.06, .06, .05, .62], [-.55, -.55, .25, .6], [.56, -.52, .25, .62], [.5, .68, -.05, .52], [-.52, .7, -.05, .5], [1.66, -.24, 0, .38], [-1.64, -.16, 0, .36]] },
};
export const CLOUDS = Object.keys(SHAPES);

const VERTEX = '#version 300 es\nvoid main() { gl_Position = vec4(vec2(gl_VertexID % 2, gl_VertexID / 2) * 4. - 1., 0., 1.); }';
const FRAGMENT = `#version 300 es
precision highp float;
uniform vec4 puffs[9]; uniform float flatness, seed; uniform vec2 size;
out vec4 ink;
const vec3 SUN = normalize(vec3(-.72, .74, .26));
vec3 hash(vec3 p) { p = fract(p * vec3(.1031, .103, .0973) + seed * .137); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
/** Rounded bumps with creases between them. */
float billow(vec3 p) {
  vec3 cell = floor(p), at = fract(p); float near = 9.;
  for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) for (int z = -1; z < 2; z++) { vec3 o = vec3(x, y, z), d = o + hash(cell + o) * .8 + .1 - at; near = min(near, dot(d, d)); }
  return 1. - min(near, 1.);
}
const mat3 TURN = mat3(.8, .36, -.48, -.6, .48, -.64, 0., .8, .6);
/** How far p is from the cloud; less than 0 inside. */
float cloud(vec3 p, int detail) {
  float sum = 0.;
  for (int i = 0; i < 9; i++) sum += exp(-13. * (length(p - puffs[i].xyz) - puffs[i].w));
  float d = -log(sum) / 13.;
  if (d > .5) return d - .2;
  float under = flatness - p.y;
  d = mix(d, max(d, under), .82);
  // Each size of billow has its grid turned another way, so that no straight lines show.
  p = TURN * p; d -= (billow(p * 1.55 + 4.) - .55) * .4;
  if (detail > 0) { p = TURN * p; d -= (billow(p * 3.3) - .55) * .13; }
  if (detail > 1) { p = TURN * p; d -= (billow(p * 7.6 + 9.) - .55) * .03; }
  return d;
}
void main() {
  vec2 at = (gl_FragCoord.xy / size - .5) * vec2(5.6, 5.6 * size.y / size.x);
  // Seen a little from above.
  vec3 eye = vec3(at.x, at.y + .16, 2.4), way = normalize(vec3(at.x * .035, -.06 + at.y * .035, -1.));
  float through = 1., lit = 0., sky = 0., t = 0.;
  for (int i = 0; i < 150 && t < 5. && through > .01; i++) {
    vec3 p = eye + way * t; float d = cloud(p, 2);
    if (d > .06) { t += max(d * .55, .03); continue; }
    float thick = smoothstep(.055, -.1, d), stride = .028;
    if (thick > .002) {
      float shade = 0., far = .05;
      for (int k = 0; k < 7; k++) { shade += smoothstep(.05, -.1, cloud(p + SUN * far, k < 3 ? 1 : 0)) * (.07 + float(k) * .05); far += .06 + float(k) * .04; }
      float sun = exp(-shade * 2.6), open = smoothstep(-.02, .36, cloud(p + vec3(0., .34, .22), 0)) * .6 + smoothstep(-.1, .16, cloud(p + vec3(-.06, .1, .12), 1)) * .4;
      float take = 1. - exp(-thick * stride * 34.);
      lit += through * take * sun; sky += through * take * (open * .62 + .38 * smoothstep(-1., 1., p.y));
      through *= 1. - take;
    }
    t += stride;
  }
  float cover = 1. - through;
  ink = vec4(cover > 0. ? vec2(lit, sky) / cover : vec2(0.), 0., cover);
}`;

const parse = color => [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
// Colours from the deepest shade to full light.
const LOOKS = {
  day: ['#4f83d6', '#7fb0f0', '#b9d8fb', '#eaf4ff', '#fffef8'].map(parse),
  night: ['#141d5c', '#24327f', '#4358b0', '#8499e6', '#d3deff'].map(parse),
};
function shade(look, amount) {
  const at = Math.min(.9999, Math.max(0, amount)) * (look.length - 1), i = Math.floor(at), rest = at - i;
  return look[i].map((v, c) => v + (look[i + 1][c] - v) * rest);
}

/** The part of the picture that holds the cloud. */
function trimmed(alpha, width, height) {
  let left = width, right = 0, top = height, bottom = 0;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (alpha(x, y) > 2) { left = Math.min(left, x); right = Math.max(right, x + 1); top = Math.min(top, y); bottom = Math.max(bottom, y + 1); }
  return [left, top, right - left, bottom - top];
}

/** Resolves to { day, night }: the cloud on a clear background, as canvases without empty borders. */
export async function drawCloud(name, width, height) {
  const shape = SHAPES[name], canvas = Object.assign(document.createElement('canvas'), { width, height }), gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: false, antialias: false });
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source); gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program); gl.useProgram(program);
  const place = key => gl.getUniformLocation(program, key), random = seeded(shape.seed);
  gl.uniform4fv(place('puffs'), shape.puffs.flatMap(([x, y, z, r]) => [x + (random() - .5) * .08, y, z, r]));
  gl.uniform1f(place('flatness'), shape.flat); gl.uniform1f(place('seed'), shape.seed); gl.uniform2f(place('size'), width, height);
  const target = gl.createFramebuffer(), texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, width, height);
  gl.bindFramebuffer(gl.FRAMEBUFFER, target); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  gl.viewport(0, 0, width, height); gl.enable(gl.SCISSOR_TEST);
  // Small pieces, so that a slow graphics card isn't stopped half way.
  for (let y = 0; y < height; y += 64) for (let x = 0; x < width; x += 128) {
    gl.scissor(x, y, 128, 64); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish();
    if (!x) await new Promise(resolve => setTimeout(resolve));
  }
  const raw = new Uint8Array(width * height * 4);
  gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, raw);
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return Object.fromEntries(Object.entries(LOOKS).map(([sky, look]) => {
    const picture = Object.assign(document.createElement('canvas'), { width, height }), c = picture.getContext('2d'), data = c.createImageData(width, height);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const from = ((height - 1 - y) * width + x) * 4, to = (y * width + x) * 4, lit = raw[from] / 255, open = raw[from + 1] / 255;
      const amount = sky === 'day' ? open * .48 + lit ** 1.4 * .51 : open * .42 + lit ** 1.6 * .62;
      data.data.set(shade(look, amount), to); // Whole inside and in few steps at the edge, which makes the files much smaller.
      data.data[to + 3] = Math.min(255, Math.round(raw[from + 3] * 1.03 / 12) * 12);
    }
    c.putImageData(data, 0, 0);
    const [left, top, wide, high] = trimmed((x, y) => raw[((height - 1 - y) * width + x) * 4 + 3], width, height), cut = Object.assign(document.createElement('canvas'), { width: wide, height: high });
    cut.getContext('2d').drawImage(picture, -left, -top);
    return [sky, cut];
  }));
}
