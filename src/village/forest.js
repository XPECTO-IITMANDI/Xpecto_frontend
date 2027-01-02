import * as THREE from 'three';
import { AIR, DONE } from './air';

/**
 * Every tree, bush, flower bed, tuft and boulder: photographs taken in Blender from fifteen sides, on cards that turn to
 * the viewer. `share` is how many of the small plants to draw, and `lamps` the near ground's light at night.
 */
export function createForest(scene, plants, sheet, { box: [x0, x1, z0, z1], night }, air, share = 1) {
  const { size: [wide, high], turns, tilts, kinds } = plants, names = Object.keys(kinds), views = turns.length * tilts.length, all = names.flatMap(name => kinds[name]);
  // One row for each plant: a texel for where each picture lies on the sheet, and one for how it is framed.
  const table = new Float32Array((views + 2) * all.length * 4), first = new Map(); let n = 0;
  for (const name of names) { first.set(name, n); n += kinds[name].length; }
  all.forEach(({ size: [w, h], frame, at }, row) => {
    at.forEach(([x, y], i) => table.set([x / wide, 1 - (y + h) / high, w / wide, h / high], (row * (views + 2) + i) * 4));
    table.set([...frame, 0], (row * (views + 2) + views) * 4);
  });
  const facts = new THREE.DataTexture(table, views + 2, all.length, THREE.RGBAFormat, THREE.FloatType); facts.needsUpdate = true;
  const grown = plants.array('grown'), places = [], looks = [], random = (i => () => (i = (i * 16807) % 2147483647) / 2147483647)(77);
  for (let i = 0; i < grown.length; i += 5) {
    const name = names[grown[i + 4] >> 4], small = name === 'grass' || name === 'flowers';
    if (small && random() > share) continue;
    const leaf = name === 'rock' ? 0 : name === 'grass' ? .2 : small ? .35 : 1;
    places.push(grown[i] / 200 - 160, grown[i + 1] / 1000 - 5, grown[i + 2] / 200 - 160, grown[i + 3] / 5000); looks.push(first.get(name) + (grown[i + 4] & 15), random(), leaf);
  }
  const card = new THREE.PlaneGeometry(1, 1), geometry = new THREE.InstancedBufferGeometry(); geometry.index = card.index; geometry.setAttribute('position', card.attributes.position);
  geometry.setAttribute('place', new THREE.InstancedBufferAttribute(new Float32Array(places), 4)); geometry.setAttribute('look', new THREE.InstancedBufferAttribute(new Float32Array(looks), 3)); geometry.instanceCount = looks.length / 3;
  const material = new THREE.ShaderMaterial({
    // The soft edge of a leaf is for the samples of a pixel only: the canvas itself stays opaque.
    alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { ...air, sheet: { value: sheet }, facts: { value: facts }, nightLight: night },
    vertexShader: `uniform float time; uniform sampler2D facts; uniform sampler2D nightLight; uniform float dark; attribute vec4 place; attribute vec3 look;
      varying vec2 vOne; varying vec2 vTwo; varying vec2 vThree; varying float vTurn; varying float vTilt; varying vec3 vAt; varying float vUp; varying vec2 vOwn; varying vec3 vLamp;
      vec2 spot(int turn, int tilt, vec2 corner) { vec4 f = texelFetch(facts, ivec2(turn * ${tilts.length} + tilt, int(look.x + .5)), 0); return f.xy + vec2(corner.x, 1. - corner.y) * f.zw; }
      void main() {
        vec3 to = cameraPosition - place.xyz; float around = degrees(atan(to.x, to.z)), up = degrees(atan(to.y - place.w * .5, length(to.xz)));
        vec4 frame = texelFetch(facts, ivec2(${views}, int(look.x + .5)), 0); vec2 corner = position.xy + .5;
        // The two nearest of the pictures' directions, and the nearest height with its neighbour.
        float a = clamp((around - ${turns[0]}.) / ${turns[1] - turns[0]}., 0., ${turns.length - 1}.); int one = min(int(a), ${turns.length - 2}); vTurn = smoothstep(.3, .7, a - float(one));
        float b = up < ${tilts[1]}. ? clamp((up - ${tilts[0]}.) / ${tilts[1] - tilts[0]}., 0., 1.) : 1. + clamp((up - ${tilts[1]}.) / ${tilts[2] - tilts[1]}., 0., 1.); int low = min(int(b), 1); vTilt = smoothstep(.3, .7, b - float(low));
        int near_ = vTurn < .5 ? one : one + 1; vOne = spot(one, low, corner); vTwo = spot(one + 1, low, corner); vThree = spot(near_, low + 1, corner);
        float tilt = radians(clamp(up, 4., 46.)), turn = radians(around); vec3 right = vec3(cos(turn), 0., -sin(turn)), back = vec3(sin(turn) * cos(tilt), sin(tilt), cos(turn) * cos(tilt)), rise = cross(back, right);
        float v = mix(frame.y, frame.z, corner.y), sway = look.z * max(0., v) * max(0., v) * .018 * (sin(time * 1.1 + place.x * .4 + look.y * 6.) + .5 * sin(time * 2.7 + place.z * .7 + look.y * 9.));
        vec3 at = place.xyz + ((position.x * frame.x + sway) * right + v * rise) * place.w * mix(.92, 1.08, look.y); vAt = at; vUp = corner.y; vOwn = look.yz;
        gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.);
        // The card leans back, so its foot would sink into the ground: count it as nearer than it is.
        float nearer = place.w * (min(.42, max(0., -v) / max(.12, tan(tilt))) + .06); vec4 shifted = projectionMatrix * viewMatrix * vec4(at + back * nearer, 1.); gl_Position.z = shifted.z / shifted.w * gl_Position.w;
        vec2 uv = (place.xz + to.xz / max(1., length(to.xz)) * .5 - vec2(${x0.toFixed(1)}, ${z0.toFixed(1)})) / vec2(${(x1 - x0).toFixed(1)}, ${(z1 - z0).toFixed(1)}); vLamp = vec3(0.);
        if (dark > 0. && uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.) { vec3 l = textureLod(nightLight, uv, 3.).rgb; vLamp = l * l * 2.4; }
      }`,
    fragmentShader: `${AIR} uniform sampler2D sheet; varying vec2 vOne; varying vec2 vTwo; varying vec2 vThree; varying float vTurn; varying float vTilt; varying vec3 vAt; varying float vUp; varying vec2 vOwn; varying vec3 vLamp;
      void main() {
        vec4 ink = mix(mix(texture2D(sheet, vOne), texture2D(sheet, vTwo), vTurn), texture2D(sheet, vThree), vTilt);
        // Far away the leaves would thin out to nothing: keep them as dense as they are up close.
        vec2 px = dFdx(vOne) * vec2(${wide}., ${high}.); float level = max(0., log2(max(length(px), 1e-4))); ink.a *= 1. + level * .28; float solid = clamp((ink.a - .42) / max(fwidth(ink.a), .08) + .5, 0., 1.); if (solid < .05) discard;
        vec3 color = pow(ink.rgb, vec3(2.2)) * mix(vec3(.82, .86, .8), vec3(1.14, 1.08, 1.02), vOwn.x);
        // Tufts were photographed in their own shade; on the lawn they are as bright as the turf.
        if (abs(vOwn.y - .2) < .05) color *= vec3(4.6, 4., 3.2);
        color *= mix(1., .62, clouded(vAt.xz) * (1. - dark)) * mix(1., .72 + .4 * vUp, vOwn.y);
        color = mix(color, color * (vec3(.05, .072, .125) * (.6 + .7 * vUp) + nightly(vLamp) * (1.2 - vUp * .6) + hearth(vAt, vec3(0., 1., 0.)) * .8), dark);
        gl_FragColor = vec4(distant(color, vAt), solid); ${DONE}
      }`,
  });
  const mesh = new THREE.Mesh(geometry, material); mesh.frustumCulled = false; scene.add(mesh);
  return { mesh, facts };
}
