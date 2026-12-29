import * as THREE from 'three';

/** Towards the sun, and towards the moon at night. tools/blender/scene.py bakes the light with the same one. */
const SUN = new THREE.Vector3(-.8, .62, .36).normalize();
/** How bright the strongest value in a baked picture is; they hold square roots. */
const RANGE = 2.4;

/** What every surface of the island shares: the time, the hour, the sky, the haze and the shadows of people. */
export function createAir() {
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true;
  const far = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); far.needsUpdate = true;
  return {
    time: { value: 0 }, dark: { value: 0 }, haze: { value: new THREE.Vector2(84, 210) }, mist: { value: new THREE.Color() }, sun: { value: SUN },
    daySky: { value: blank }, nightSky: { value: blank }, shades: { value: far }, castFrom: { value: new THREE.Matrix4() }, casting: { value: 0 },
    floats: { value: [new THREE.Vector3(0, 0, .001), new THREE.Vector3(0, 0, .001)] },
  };
}
export const MIST = [new THREE.Color(.46, .6, .78), new THREE.Color(.012, .022, .05)];

/** GLSL for all of them. */
export const AIR = `
  uniform float time; uniform float dark; uniform vec2 haze; uniform vec3 mist; uniform vec3 sun; uniform sampler2D daySky; uniform sampler2D nightSky;
  uniform sampler2D shades; uniform mat4 castFrom; uniform float casting; uniform vec3 floats[2];
  const vec3 SUNLIGHT = vec3(1.78, 1.5, 1.1), MOONLIGHT = vec3(.075, .094, .134);
  float grey(vec3 c) { return dot(c, vec3(.3, .59, .11)); }
  float hash(vec2 p) { vec3 q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float puffs(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
  /** Light from a baked picture. */
  vec3 baked(sampler2D light, vec2 at) { vec3 v = texture2D(light, at).rgb; return v * v * ${RANGE.toFixed(2)}; }
  /** The sky in some direction, blurred for rough surfaces; the ground's colour below the horizon. */
  vec3 skyward(vec3 way, float blur) {
    float up = asin(clamp(way.y, -1., 1.)) * .31831; vec2 at = vec2(atan(way.z, way.x) * .159155 + .5, 1. - (up + .03125) / .53125);
    vec3 day = textureLod(daySky, at, blur).rgb, night = textureLod(nightSky, at, blur).rgb;
    vec3 color = mix(day * day * 2.85, night * night * .5, dark);
    return mix(mix(vec3(.2, .22, .13), vec3(.006, .009, .016), dark), color, smoothstep(-.12, .04, way.y));
  }
  /** The night's light from a baked picture, its darkest parts lifted and cool as in a film, so that the moonlit island can be seen. */
  vec3 nightly(vec3 v) { float g = grey(v); return v * (1.2 + 2.2 / (1. + g * 14.)) * mix(vec3(.62, .9, 1.55), vec3(1.), smoothstep(.02, .22, g)) + vec3(.006, .011, .024); }
  /** What the flickering bonfire in the square throws on everything around it. */
  vec3 hearth(vec3 at, vec3 normal) {
    vec3 to = vec3(0., 1.3, 4.6) - at; float far = dot(to, to), flicker = .82 + .1 * sin(time * 11.) * sin(time * 6.3) + .08 * sin(time * 17. + 1.);
    return vec3(1., .4, .1) * dark * flicker * 8.5 / (4. + far + far * far * .012) * (.3 + .7 * max(dot(normal, to) / sqrt(far + .01), 0.));
  }
  /** The shade of drifting clouds and of the balloons, from 0 to 1. */
  float clouded(vec2 at) { vec2 p = at * .045 - vec2(.1, .03) * time; float s = smoothstep(.52, .72, puffs(p) * .7 + puffs(p * 2.3 + 5.) * .3) * .7;
    for (int i = 0; i < 2; i++) s = max(s, smoothstep(floats[i].z, floats[i].z * .7, distance(at, floats[i].xy)));
    return s; }
  /** 1 where a person keeps the sun off this spot. */
  float shadowed(vec3 at, vec3 normal) {
    if (casting < .5) return 0.;
    vec3 p = (castFrom * vec4(at + normal * .02, 1.)).xyz * .5 + .5; if (p.x < .001 || p.x > .999 || p.y < .001 || p.y > .999) return 0.;
    vec2 one = 1. / vec2(textureSize(shades, 0)); float s = 0.; p.z -= .0009;
    for (int i = 0; i < 4; i++) { vec2 o = vec2(i % 2, i / 2) - .5; s += step(texture2D(shades, p.xy + o * one * 1.3).r, p.z); }
    return s * .25;
  }
  /** Baked light with the shadows that move taken out of its sunny part. */
  vec3 passing(vec3 light, vec3 at, vec3 normal) {
    float lit = smoothstep(mix(.5, .03, dark), mix(1.05, .09, dark), grey(light)), shade = max(shadowed(at, normal), clouded(at.xz - at.y * vec2(-1.3, .58)) * (1. - dark)); return light * mix(vec3(1.), mix(vec3(.24, .3, .44), vec3(.5), dark), shade * lit * .92);
  }
  /** What shines back from a smooth or a metal surface: the sun's glint and the sky. */
  vec3 gloss(vec3 base, vec3 normal, vec3 view, float rough, float metal, vec3 light) {
    vec3 half_ = normalize(view + sun); float nh = max(dot(normal, half_), 0.), nv = max(dot(normal, view), .001), a = rough * rough, a2 = a * a, d = nh * nh * (a2 - 1.) + 1.;
    vec3 front = mix(vec3(.04), base, metal), edge = front + (max(vec3(1. - rough), front) - front) * pow(1. - nv, 5.); float open = clamp(grey(light) * mix(1.1, 6., dark), .06, 1.), lit = smoothstep(.7, 1.15, grey(light));
    vec3 glint = SUNLIGHT * (1. - dark) * lit * a2 / (d * d) * .25 * max(dot(normal, sun), 0.) * edge / max(.1, a);
    return min(glint, 6.) + skyward(reflect(-view, normal), rough * 7.) * edge * open * (1. - rough * .55);
  }
  vec3 distant(vec3 color, vec3 at) { return mix(color, mist, .62 * clamp((distance(at, cameraPosition) - haze.x) / haze.y, 0., 1.)); }
  /** The same surface, bent by the bumps of a photograph: \`bump\` runs from -1 to 1 along \`uv\`. */
  vec3 bumpy(vec3 normal, vec3 at, vec2 uv, vec2 bump) {
    vec3 dp1 = dFdx(at), dp2 = dFdy(at), a = cross(dp2, normal), b = cross(normal, dp1); vec2 du1 = dFdx(uv), du2 = dFdy(uv);
    vec3 t = a * du1.x + b * du2.x, s = a * du1.y + b * du2.y; float size = inversesqrt(max(dot(t, t), dot(s, s)) + 1e-14); return normalize(t * size * bump.x + s * size * bump.y + normal);
  }`;
/** Ends a fragment shader that worked in linear light. */
export const DONE = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>`;
