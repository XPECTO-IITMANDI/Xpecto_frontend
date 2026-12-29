import * as THREE from 'three';
import { AIR, DONE } from './air';

/** GLSL: moving water. `slopes` gives its ripples and `wet` its colour seen from above or from the side. */
const WATER = `
  uniform sampler2D waves;
  vec3 ripple(vec2 p, vec2 way) { return texture2D(waves, p + way * time).rgb * 2. - 1.; }
  vec3 wet(vec3 body, vec3 normal, vec3 view, float open) {
    float edge = .02 + .98 * pow(1. - max(dot(normal, view), 0.), 5.); vec3 half_ = normalize(view + sun); float nh = max(dot(normal, half_), 0.);
    vec3 glint = mix(SUNLIGHT * 5., vec3(1.1, 1.3, 1.7) * .8, dark) * pow(nh, mix(420., 160., dark)) * open; vec3 way = reflect(-view, normal); way.y = abs(way.y) + .02;
    return mix(body, skyward(way, 3.2) * mix(.8, 1., dark), clamp(edge * .85, 0., 1.)) + glint;
  }`;

const blend = { transparent: true, depthWrite: false };
const HEAD = 'varying vec3 vAt; varying vec3 vNormal_; varying vec2 vUv_;';

function sheet({ box: [x0, x1, z0, z1], size: [nx, nz], low, span }, packed, skip) {
  const at = new Float32Array(nx * nz * 3), normal = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2), index = [], dx = (x1 - x0) / (nx - 1), dz = (z1 - z0) / (nz - 1), high = i => low + packed[i] / 65535 * span, n = new THREE.Vector3();
  for (let r = 0, i = 0; r < nz; r++) for (let c = 0; c < nx; c++, i++) {
    const x = x0 + c * dx, z = z0 + r * dz;
    at.set([x, high(i), z], i * 3); uv.set([c / (nx - 1), r / (nz - 1)], i * 2);
    n.set((high(c ? i - 1 : i) - high(c < nx - 1 ? i + 1 : i)) / dx / (c && c < nx - 1 ? 2 : 1), 1, (high(r ? i - nx : i) - high(r < nz - 1 ? i + nx : i)) / dz / (r && r < nz - 1 ? 2 : 1)).normalize().toArray(normal, i * 3);
    if (c < nx - 1 && r < nz - 1 && !skip?.(x, z, x + dx, z + dz)) index.push(i, i + nx, i + 1, i + 1, i + nx, i + nx + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(at, 3)); geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3)); geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geometry.setIndex(index);
  return geometry;
}

/**
 * The island's ground, the hills behind it, the river, the pond and the sea. Returns `height(x, z)` too, the ground
 * as people and trees stand on it.
 */
export function createLand(scene, land, { layers: kinds }, { stuff, relief, masksOne, masksTwo, waves, near, far }, air, fine) {
  const { grids, pond, sea } = land, packed = { near: land.array('near'), far: land.array('far') }, number = name => kinds.findIndex(kind => kind.name === name), shared = { ...air, waves: { value: waves } };
  const height = (x, z) => {
    const inside = x >= grids.near.box[0] && x < grids.near.box[1] && z >= grids.near.box[2] && z < grids.near.box[3], { box: [x0, x1, z0, z1], size: [nx, nz], low, span } = grids[inside ? 'near' : 'far'], from = packed[inside ? 'near' : 'far'];
    const u = THREE.MathUtils.clamp((x - x0) / (x1 - x0) * (nx - 1), 0, nx - 1.001), v = THREE.MathUtils.clamp((z - z0) / (z1 - z0) * (nz - 1), 0, nz - 1.001), c = Math.floor(u), r = Math.floor(v), i = r * nx + c, a = u - c, b = v - r;
    return low + ((from[i] * (1 - a) + from[i + 1] * a) * (1 - b) + (from[i + nx] * (1 - a) + from[i + nx + 1] * a) * b) / 65535 * span;
  };
  const vertexShader = `${HEAD} void main() { vAt = position; vNormal_ = normal; vUv_ = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;

  // Photographs of turf, gravel, sand and stone, laid where the masks say, under baked light.
  const layer = (name, scale = 1) => { const { tile, gain } = kinds[number(name)]; return `vec4(${number(name)}., ${(1 / (tile * scale)).toFixed(4)}, ${gain.toFixed(3)}, 0.)`; };
  const [x0, x1, z0, z1] = grids.near.box, ground = new THREE.Mesh(sheet(grids.near, packed.near, (a, b, c, d) => a < x0 + 1.2 || c > x1 - 1.6 || b < z0 + 1.2 || d > z1 - 1.6), new THREE.ShaderMaterial({
    uniforms: { ...shared, stuff: { value: stuff }, relief: { value: relief }, masksOne: { value: masksOne }, masksTwo: { value: masksTwo }, dayLight: near.day, nightLight: near.night }, vertexShader,
    fragmentShader: `precision highp sampler2DArray; ${AIR} ${HEAD}
      uniform sampler2DArray stuff; uniform sampler2DArray relief; uniform sampler2D masksOne; uniform sampler2D masksTwo; uniform sampler2D dayLight; uniform sampler2D nightLight; uniform sampler2D waves;
      vec2 gx, gy; vec3 bumps = vec3(0.);
      vec3 photo(vec4 kind, vec2 p) { return textureGrad(stuff, vec3(p * kind.y, kind.x), gx * kind.y, gy * kind.y).rgb * kind.z; }
      /** Twice at different sizes and turns, so that the eye finds no repeats. */
      vec3 wide(vec4 kind, vec2 p, float where) { return mix(photo(kind, p), photo(kind * vec4(1., .43, 1., 1.), vec2(p.y, -p.x) + 3.7), where); }
      void add(inout vec3 color, vec3 other, vec4 kind, vec2 p, float much) { color = mix(color, other, much); ${fine ? 'vec3 b = textureGrad(relief, vec3(p * kind.y, kind.x), gx * kind.y, gy * kind.y).rgb; bumps = mix(bumps, vec3(b.xy * 2. - 1., b.z), much);' : ''} }
      void main() {
        vec2 p = vAt.xz; gx = dFdx(p); gy = dFdy(p); vec3 one = texture2D(masksOne, vUv_).rgb, two = texture2D(masksTwo, vUv_).rgb, normal = normalize(vNormal_), view = normalize(cameraPosition - vAt);
        float broad = puffs(p * .23) * .65 + puffs(p * .9 + 4.) * .35, patchy = smoothstep(.3, .7, puffs(p * .55 + 9.)), rough = broad * .6 + puffs(p * 3.1) * .4 - .5;
        vec3 color = vec3(0.); vec4 kind = ${layer('grass')};
        add(color, wide(kind, p, patchy) * vec3(.98, 1.04, .82) * mix(vec3(.84, .9, .92), vec3(1.2, 1.04, .8), smoothstep(.34, .72, broad)), kind, p, 1.);
        float worn = smoothstep(.12, .75, two.g + rough * .5); if (worn > .01) { kind = ${layer('dry')}; add(color, wide(kind, p, patchy), kind, p, worn * .8); }
        float path = smoothstep(.3, .62, one.r + rough * .32); if (path > .01) { kind = ${layer('path')}; add(color, wide(kind, p, patchy * .6), kind, p, path); }
        float paved = smoothstep(.4, .56, one.g); if (paved > .01) { kind = ${layer('paving')}; add(color, photo(kind, p) * vec3(1.05, 1.02, .98), kind, p, paved); }
        float sand = smoothstep(.3, .68, one.b + rough * .3); if (sand > .01) { kind = ${layer('sand')}; add(color, wide(kind, p, patchy), kind, p, sand); }
        float rocky = smoothstep(.35, .6, two.b + rough * .4); if (rocky > .01) { kind = ${layer('rock')}; vec2 side = abs(normal.y) > .62 ? p : abs(normal.x) > abs(normal.z) ? vAt.zy : vAt.xy; add(color, photo(kind, side), kind, side, rocky); }
        float pebbly = smoothstep(.35, .65, two.r + rough * .3); if (pebbly > .01) { kind = ${layer('pebbles')}; add(color, photo(kind, p), kind, p, pebbly); }
        float wet_ = smoothstep(-.96, -1.24, vAt.y - .05 * sin(time * .8 + vAt.x * .3)); color *= mix(vec3(1.), vec3(.5, .48, .45), wet_ * .8);
        color *= .9 + .2 * puffs(p * 6.);
        vec3 bent = ${fine ? 'normalize(normal + vec3(bumps.x, 0., -bumps.y) * .75)' : 'normal'}, light = baked(dayLight, vUv_); if (dark > 0.) light = mix(light, nightly(baked(nightLight, vUv_)), dark) + hearth(vAt, bent);
        float lit = smoothstep(.55, 1.2, grey(light)) * (1. - dark); light *= max(.3, 1. + lit * (dot(bent, sun) - dot(normal, sun)) * 1.1);
        light = passing(light, vAt, normal); color *= light;
        if (vAt.y < ${(sea).toFixed(2)}) {
          // Sunlight, bent by the waves, plays on the sand below.
          vec2 q = p * .16; float net = 1. - abs(texture2D(waves, q + time * .012).b - texture2D(waves, q * 1.13 - time * .014 + .4).b) * 5.; color *= 1. + pow(max(net, 0.), 3.) * (1. - dark) * .9 * smoothstep(${sea.toFixed(2)}, ${(sea - .5).toFixed(2)}, vAt.y);
        } else color += gloss(vec3(.3), bent, view, mix(.9, .22, wet_), 0., light) * wet_ * .5;
        gl_FragColor = vec4(distant(color, vAt), 1.); ${DONE}
      }`,
  }));
  // The hills reach a little way in under the island's own ground, so that no gap shows.
  const hills = new THREE.Mesh(sheet(grids.far, packed.far, (a, b, c, d) => a > x0 + 3 && c < x1 - 3 && b > z0 + 3 && d < z1 - 3), new THREE.ShaderMaterial({
    uniforms: { ...shared, stuff: { value: stuff }, dayLight: far.day, nightLight: far.night }, vertexShader: vertexShader.replace('vAt = position;', `vAt = position; vec2 within = min(position.xz - vec2(${(x0 + 1.2).toFixed(1)}, ${(z0 + 1.2).toFixed(1)}), vec2(${(x1 - 1.6).toFixed(1)}, ${(z1 - 1.6).toFixed(1)}) - position.xz); vAt.y -= .05 + clamp(min(within.x, within.y), 0., 3.) * .5;`).replace('vec4(position, 1.)', 'vec4(vAt, 1.)'),
    fragmentShader: `precision highp sampler2DArray; ${AIR} ${HEAD} uniform sampler2DArray stuff; uniform sampler2D dayLight; uniform sampler2D nightLight;
      void main() {
        vec3 color = baked(dayLight, vUv_); if (dark > 0.) color = mix(color, nightly(baked(nightLight, vUv_) * 4.) * .25, dark); vec3 n = normalize(vNormal_);
        // The picture is coarse; a photograph of rock lends it grain up close.
        vec2 side = abs(n.y) > .62 ? vAt.xz : abs(n.x) > abs(n.z) ? vAt.zy : vAt.xy; float grain = grey(texture(stuff, vec3(side / 5., ${number('rock')}.)).rgb) / ${(kinds[number('rock')].mean.reduce((a, b) => a + b) / 3 / kinds[number('rock')].gain * 1.05).toFixed(3)};
        color *= mix(1., clamp(grain, .4, 1.7), .55 - .3 * smoothstep(.4, .9, grey(color)));
        gl_FragColor = vec4(distant(color * mix(1., .72, clouded(vAt.xz) * (1. - dark)), vAt), 1.); ${DONE}
      }`,
  }));

  // The sea lies over the sand, clear at its edge and deep blue further out.
  const { size: [nx, nz], low, span } = grids.near, depths = new Uint16Array(nx * nz); for (let i = 0; i < depths.length; i++) depths[i] = THREE.DataUtils.toHalfFloat(low + packed.near[i] / 65535 * span);
  const bed = new THREE.DataTexture(depths, nx, nz, THREE.RedFormat, THREE.HalfFloatType); bed.minFilter = bed.magFilter = THREE.LinearFilter; bed.needsUpdate = true;
  const water = new THREE.Mesh(new THREE.PlaneGeometry(700, 460, 1, 1).rotateX(-Math.PI / 2).translate(0, sea, 190), new THREE.ShaderMaterial({
    ...blend, uniforms: { ...shared, bed: { value: bed }, dayLight: near.day, nightLight: near.night }, vertexShader: `${HEAD} void main() { vAt = position; vNormal_ = vec3(0., 1., 0.); vUv_ = (position.xz - vec2(${x0.toFixed(1)}, ${z0.toFixed(1)})) / vec2(${(x1 - x0).toFixed(1)}, ${(z1 - z0).toFixed(1)}); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
    fragmentShader: `${AIR} ${WATER} ${HEAD} uniform sampler2D bed; uniform sampler2D nightLight;
      void main() {
        vec2 p = vAt.xz; float away = distance(vAt, cameraPosition), rim = max(max(-vUv_.x, vUv_.x - 1.), max(-vUv_.y, vUv_.y - 1.)) * 60.; vec2 inside = clamp(vUv_, .004, .996);
        float deep = max(0., ${sea.toFixed(3)} - texture2D(bed, inside).r) + max(0., rim) * .25;
        vec3 a = ripple(p * .031, vec2(.0042, .0031)), b = ripple(p.yx * .083, vec2(-.0071, .0052)), c = ripple(p * .27, vec2(.013, -.017)); float calm = clamp(away / 160., 0., .75);
        vec2 slope = (a.xy * .5 + b.xy * .6 + c.xy * .5 * (1. - calm)) * .3; vec3 normal = normalize(vec3(slope.x, 1., slope.y)), view = normalize(cameraPosition - vAt);
        float swell = a.z * .5 + b.z * .3;
        vec3 body = mix(mix(vec3(.05, .34, .33), vec3(.012, .13, .2), smoothstep(.1, 1.6, deep)), vec3(.006, .05, .105), smoothstep(1.2, 5., deep)) * (1. + swell * .25);
        body = mix(body, mix(vec3(.009, .022, .045), vec3(.012, .036, .05), smoothstep(2., 0., deep)), dark); float shade = clouded(p) * (1. - dark); body *= 1. - shade * .45;
        vec3 color = wet(body, normal, view, 1. - shade * .9);
        // Surf: a lace that hugs the sand, and lines that roll in.
        float edge = deep + swell * .05, wash = .5 + .5 * sin(time * .7 + p.x * .13 + swell * 2.), lace = texture2D(waves, p * .19 + slope * .6 + vec2(0., time * .01)).b, fine_ = texture2D(waves, p * .71 - time * .02).b, foam = smoothstep(.17 + wash * .09, .0, edge) * smoothstep(.28, .62, lace * .6 + fine_ * .6);
        for (int i = 0; i < 2; i++) { float run = fract(time * .06 + float(i) * .5 + .07 * sin(p.x * .06)), line = mix(.95, .04, run); foam = max(foam, smoothstep(.13 * (1.2 - run), 0., abs(edge - line)) * smoothstep(0., .3, run) * smoothstep(1., .85, run) * smoothstep(.42, .72, lace * .55 + fine_ * .55)); }
        vec3 white = mix(vec3(.95, .97, 1.) * (1.35 - shade * .7), vec3(.05, .07, .11) + baked(nightLight, inside) * .4, dark); foam *= .85 * step(rim, 0.); color = mix(color, white, foam);
        float seen = max(1. - exp(-deep * 2.6), pow(1. - max(dot(normal, view), 0.), 4.)); seen = max(seen, foam) * smoothstep(0., .03, deep);
        gl_FragColor = vec4(mix(color, mist * mix(1., .8, dark), .85 * smoothstep(110., 330., away)), clamp(seen, 0., 1.)); ${DONE}
      }`,
  }));
  water.renderOrder = 1;

  // The river comes down from the hills, white where it is steep.
  const course = land.array('river'), many = land.rows('river'), at = [], uv = [], steep = [], index = [];
  const spot = i => { const k = THREE.MathUtils.clamp(i, 0, many - 1) * 4; return [course[k] / 200 - 100, course[k + 1] / 200 - 120, course[k + 2] / 2000 - 5, course[k + 3] / 10000]; };
  for (let i = 0, run = 0; i < many; i++) {
    const [x, z, y, w] = spot(i), [ax, az, ay] = spot(i - 1), [bx, bz, by] = spot(i + 1), long = Math.hypot(bx - ax, bz - az) || 1, nx_ = -(bz - az) / long, nz_ = (bx - ax) / long; run += i ? Math.hypot(x - ax, y - ay, z - az) : 0;
    for (const s of [-1, -.5, 0, .5, 1]) { at.push(x + nx_ * s * w * 1.35, y, z + nz_ * s * w * 1.35); uv.push(s, run); steep.push(Math.abs(ay - by) / long); }
    if (i) for (let q = 0; q < 4; q++) { const a = (i - 1) * 5 + q, b = a + 5; index.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  const ribbon = new THREE.BufferGeometry(); ribbon.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); ribbon.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); ribbon.setAttribute('steep', new THREE.Float32BufferAttribute(steep, 1)); ribbon.setIndex(index);
  const river = new THREE.Mesh(ribbon, new THREE.ShaderMaterial({
    ...blend, side: THREE.DoubleSide, uniforms: { ...shared, dayLight: near.day, nightLight: near.night }, vertexShader: `${HEAD} attribute float steep; varying float vSteep; void main() { vAt = position; vSteep = steep; vUv_ = uv; vNormal_ = vec3(0., 1., 0.); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
    fragmentShader: `${AIR} ${WATER} ${HEAD} varying float vSteep; uniform sampler2D nightLight;
      void main() {
        float fast = smoothstep(.12, .9, vSteep), bank = vUv_.x + .12 * sin(vUv_.y * .7); vec2 p = vec2(bank * .3, vUv_.y * .085); vec3 a = ripple(p, vec2(.008, -.07)), b = ripple(p * 2.7 + .3, vec2(-.012, -.2)), c = ripple(vec2(p.x * 6., p.y * 2.2), vec2(.0, -.34 - fast * .3)), d = ripple(vec2(p.x * 11., p.y * 3.1) + .6, vec2(.01, -.55 - fast * .5));
        vec3 normal = normalize(vec3(a.x + b.x + c.x * .6, 6. - fast * 2.5, a.y + b.y + c.y * .6)), view = normalize(cameraPosition - vAt); float side = 1. - abs(vUv_.x);
        vec3 body = mix(vec3(.05, .2, .2), vec3(.02, .13, .16), smoothstep(.1, .7, side)); body = mix(body, vec3(.012, .034, .055), dark); vec3 color = wet(body, normal, view, .5);
        float churn = .5 + b.z * .2 + c.z * .24 + d.z * .2, rim = 1. - smoothstep(.02, .3 + .1 * a.z, side), foam = smoothstep(.72 - fast * .62, 1.02 - fast * .34, churn + rim * .34); vec3 white = mix(vec3(.8, .88, .95) * (.62 + .75 * churn), vec3(.05, .07, .115) * (.6 + churn), dark);
        color = mix(color, white, foam * .92); gl_FragColor = vec4(distant(color, vAt), smoothstep(0., .16, side) * mix(.78, .97, max(foam, fast))); ${DONE}
      }`,
  }));
  river.renderOrder = 2;
  const lake = new THREE.Mesh(new THREE.CircleGeometry(pond[3] * 1.06, 48).rotateX(-Math.PI / 2).translate(pond[0], pond[1], pond[2]), new THREE.ShaderMaterial({
    ...blend, uniforms: { ...shared }, vertexShader: `${HEAD} void main() { vAt = position; vUv_ = uv; vNormal_ = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
    fragmentShader: `${AIR} ${WATER} ${HEAD} void main() { vec2 p = vAt.xz; vec3 a = ripple(p * .11, vec2(.006, .004)), b = ripple(p.yx * .33, vec2(-.008, .006)); vec3 normal = normalize(vec3(a.x + b.x, 14., a.y + b.y)), view = normalize(cameraPosition - vAt); float r = length(vUv_ - .5) * 2.;
      vec3 body = mix(mix(vec3(.05, .16, .13), vec3(.012, .07, .08), smoothstep(1., .6, r)), vec3(.01, .028, .046), dark); gl_FragColor = vec4(distant(wet(body, normal, view, .8), vAt), smoothstep(1., .9, r) * .94); ${DONE} }`,
  }));
  lake.renderOrder = 2;
  for (const mesh of [ground, hills, water, river, lake]) { mesh.frustumCulled = false; scene.add(mesh); }
  return { height, sea };
}
