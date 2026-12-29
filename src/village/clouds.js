import * as THREE from 'three';

// The pictures in public/village/clouds, put together on one sheet of two by two. tools/art.html makes them.
const WIDE = 704, HIGH = 376, PICTURES = [1, 2, 3, 4];

// [picture, x, y, z, width, speed, mirrored]. Those with a speed cross the whole view; the rest hang about at its edges.
const ISLAND = [
  [3, -34, 9, -31, 13, .7], [4, 8, 9.5, -32, 9, .55], [1, 41, 10, -33, 12, .85], [2, -12, 10, -34, 9, .45, true],
  [1, -45, 8, -12, 15, 0], [2, 45, 9, -12, 13, 0, true], [4, -42, 7, 9, 16, 0, true], [1, 43, 7, 5, 15, 0],
  [1, -56, 9, -22, 21, 0, true], [2, 58, 10, -18, 20, 0], [3, -50, 6, 27, 20, 0], [4, 54, 6, 28, 19, 0, true],
];
// [picture, direction in degrees, height in degrees, width, mirrored]. They stand along the horizon all the way round.
const HORIZON = [
  [1, 4, 8, 92], [3, 31, 4.5, 84, true], [2, 52, 9, 82], [3, 78, 13, 70], [1, 101, 7, 96, true], [4, 128, 8, 76], [3, 152, 5, 90], [2, 178, 9, 84, true],
  [1, 205, 8, 94], [3, 232, 13, 72, true], [4, 254, 7, 78], [1, 281, 9, 100, true], [3, 305, 5, 88], [2, 326, 10, 86], [3, 346, 15, 62, true],
];
// [picture, across and up from -1 to 1, width]. They hang in front of the camera, and part.
const VEIL = [[1, -.62, .55, 1.5], [2, .66, .5, 1.45], [4, 0, .1, 1.35], [3, -.5, -.05, 1.5], [3, .55, -.1, 1.5], [1, -.72, -.62, 1.6], [4, .7, -.66, 1.5], [1, .05, -.8, 1.7], [3, .1, .85, 1.6]];

const HEAD = `
  attribute vec3 place; attribute vec4 look; attribute float own;
  uniform float time; uniform float open; varying vec2 vAt; varying float vSeen; varying float vFar;
  void main() {
    float cell = look.y; vAt = vec2(look.z > 0. ? uv.x : 1. - uv.x, uv.y);
    vAt = (vAt + vec2(mod(cell, 2.), 1. - floor(cell / 2.))) * .5; vSeen = 1.; vFar = 0.;
    vec2 corner = position.xy * vec2(1., ${(HIGH / WIDE).toFixed(4)}) * look.x * (1. + .018 * sin(time * .35 + own));`;
const BODIES = {
  island: `
    vec3 at = place; at.x = look.w > 0. ? mod(place.x + time * look.w + 62., 124.) - 62. : place.x + sin(time * .07 + own) * 2.6;
    at.y += sin(time * .21 + own) * .35; vSeen = smoothstep(62., 53., abs(at.x) * step(.001, look.w));
    vec4 seen = modelViewMatrix * vec4(at, 1.); seen.xy += corner; gl_Position = projectionMatrix * seen;
    // Counts as a little nearer than it is, so that the mountains don't cut straight through it.
    vec4 nearer = projectionMatrix * (seen + vec4(0., 0., 5., 0.)); gl_Position.z = nearer.z / nearer.w * gl_Position.w; }`,
  horizon: `
    float turn = place.x + time * .0022; vec3 way = vec3(sin(turn) * cos(place.y), sin(place.y), -cos(turn) * cos(place.y));
    vec4 seen = viewMatrix * vec4(cameraPosition + way * 260., 1.); seen.xy += corner; vFar = .3; vSeen = open; gl_Position = projectionMatrix * seen; }`,
  veil: `
    float shape = projectionMatrix[1][1] / projectionMatrix[0][0], late = clamp(open * 1.5 - length(place.xy) * .16, 0., 1.), gone = pow(late, 1.4);
    vec2 middle = place.xy + (place.xy + vec2(sign(place.x + .01) * .5, 0.)) * gone * 1.7;
    corner *= (1. + gone * .9) * vec2(max(1., 1. / shape), max(1., shape)); vSeen = 1. - smoothstep(.55, 1., late); gl_Position = vec4(middle + corner, 0., 1.); }`,
};
const INK = `
  uniform sampler2D sheet; uniform float dark; uniform float here; uniform vec3 haze; varying vec2 vAt; varying float vSeen; varying float vFar;
  void main() {
    vec4 ink = texture2D(sheet, vAt); float cover = ink.a * vSeen * here;
    if (cover < .004) discard;
    vec3 day = pow(ink.rgb / ink.a, vec3(2.2)); float light = clamp((ink.r / ink.a - .3) / .7, 0., 1.), dusk = sin(3.14159 * dark);
    vec3 color = mix(day, mix(vec3(.008, .014, .09), vec3(.27, .36, .82), pow(light, 3.4)), dark);
    color = mix(color, mix(vec3(.2, .08, .36), vec3(1., .56, .34), light), dusk * .7);
    gl_FragColor = vec4(mix(color, haze, vFar * (1. - light * .6)), 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor *= cover;
  }`;

function bank(kind, clouds, uniforms, order) {
  const plane = new THREE.PlaneGeometry(1, 1), geometry = new THREE.InstancedBufferGeometry();
  geometry.index = plane.index; geometry.attributes = { ...plane.attributes }; geometry.instanceCount = clouds.length;
  const set = (name, width, values) => geometry.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(values.flat()), width));
  set('place', 3, clouds.map(cloud => cloud.place));
  set('look', 4, clouds.map(({ picture, width, mirrored, speed = 0 }) => [width, PICTURES.indexOf(picture), mirrored ? -1 : 1, speed]));
  set('own', 1, clouds.map((_, i) => [i * 2.4]));
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: kind !== 'veil', premultipliedAlpha: true, uniforms, vertexShader: HEAD + BODIES[kind], fragmentShader: INK }));
  mesh.frustumCulled = false; mesh.renderOrder = order; mesh.visible = false;
  return mesh;
}

/** All the pictures on one sheet, at `size` times their own size. */
async function sheet(size) {
  const canvas = document.createElement('canvas'), images = await Promise.all(PICTURES.map(async name => {
    const image = new Image();
    image.src = `/village/clouds/${name}-day.webp`;
    await image.decode();
    return image;
  }));
  canvas.width = WIDE * 2 * size; canvas.height = HIGH * 2 * size;
  const c = canvas.getContext('2d');
  c.imageSmoothingQuality = 'high'; c.scale(size, size);
  images.forEach((image, i) => c.drawImage(image, (i % 2 + .5) * WIDE - image.width / 2, (Math.floor(i / 2) + .5) * HIGH - image.height / 2));
  const texture = new THREE.CanvasTexture(canvas);
  texture.premultiplyAlpha = true; texture.anisotropy = 2;
  return texture;
}

/** Clouds round the island, along the horizon, and in front of the camera. `ready` resolves once their pictures are here. */
export function createClouds(scene, { dark, wind: time }, haze, detail) {
  const picture = { value: null }, here = { value: 0 }, shared = { dark, time, here, sheet: picture, haze: { value: haze } }, low = { value: 0 }, parting = { value: 1 }, turn = Math.PI / 180;
  const island = bank('island', ISLAND.map(([picture, x, y, z, width, speed, mirrored]) => ({ picture, place: [x, y, z], width, speed, mirrored })), { ...shared, open: low }, 2);
  // Before the sea, which hides their feet.
  const horizon = bank('horizon', HORIZON.map(([picture, way, up, width, mirrored]) => ({ picture, place: [way * turn, up * turn, 0], width, mirrored })), { ...shared, open: low }, -1);
  const veil = bank('veil', VEIL.map(([picture, x, y, width], i) => ({ picture, place: [x, y, 0], width, mirrored: i % 2 > 0 })), { ...shared, open: parting }, 9);
  scene.add(island, horizon, veil);
  // `since` is when the pictures came; the clouds fade in from then on, unless `atOnce`.
  let since = null, atOnce = false;
  const ready = sheet(detail < 1 ? .7 : 1).then(texture => { picture.value = texture; island.visible = true; since = time.value; here.value = +atOnce; }).catch(() => { /* The sky stays clear. */ });
  return {
    ready,
    /** `near` as in world.horizon(); `open` goes from 0, where the bank in front of the camera is closed, to 1. */
    look(near, open) { low.value = near; parting.value = open; horizon.visible = since !== null && near > 0; veil.visible = since !== null && open < 1; },
    tick(t) { if (since !== null && !atOnce) here.value = Math.min(1, Math.max(0, t - since) / .8); },
    show() { atOnce = true; here.value = 1; },
  };
}
