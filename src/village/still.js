import * as THREE from 'three';
import { AIR, DONE } from './air';

/** The buildings and all that stands still: photographed surfaces under light that Blender has baked. `slice` is from pace.js. */
export async function createStill(shapes, { layers: kinds }, { stuff, relief, day, night, prints }, air, slice) {
  const number = name => kinds.findIndex(kind => kind.name === name), count = kinds.length;
  const surface = (defines = {}) => new THREE.ShaderMaterial({
    side: THREE.DoubleSide, defines, uniforms: { ...air, prints: { value: prints }, stuff: { value: stuff }, relief: { value: relief }, dayLight: day, nightLight: night, kinds: { value: kinds.map(({ gain, metal }) => new THREE.Vector2(gain, metal)) } },
    vertexShader: `uniform float time; attribute vec2 tile; attribute vec2 spot; attribute vec4 tint; varying vec3 vAt; varying vec3 vNormal_; varying vec2 vTile; varying vec2 vSpot; varying vec3 vTint; flat varying int vLayer;
      void main() {
        vLayer = int(tint.a * 255. + .5); vTint = pow(tint.rgb, vec3(2.2)); vTile = tile * 127.99609; vSpot = vec2(spot.x, .25 - spot.y) * 3.99993896; vNormal_ = mat3(modelMatrix) * normal;
        vec4 at = modelMatrix * vec4(position, 1.);
        // Banners stir in the wind.
        if (vLayer == ${number('weave')}) at.xz += vec2(.5, 1.) * sin(time * 2.1 + at.x * 1.7 + at.y * 3.) * .022;
        vAt = at.xyz; gl_Position = projectionMatrix * viewMatrix * at;
      }`,
    fragmentShader: `precision highp sampler2DArray; ${AIR}
      uniform sampler2DArray stuff; uniform sampler2DArray relief; uniform sampler2D dayLight; uniform sampler2D nightLight; uniform vec2 kinds[${count}]; uniform sampler2D prints;
      varying vec3 vAt; varying vec3 vNormal_; varying vec2 vTile; varying vec2 vSpot; varying vec3 vTint; flat varying int vLayer;
      const vec3 WARM = vec3(1., .62, .26);
      void main() {
        vec3 view = normalize(cameraPosition - vAt), normal = normalize(vNormal_); if (dot(normal, view) < 0.) normal = -normal;
        vec2 uv = vec2(vTile.x, -vTile.y); vec3 base = texture(stuff, vec3(uv, vLayer)).rgb * kinds[vLayer].x, bump = texture(relief, vec3(uv, vLayer)).rgb; float rough = clamp(bump.z, .06, 1.), metal = kinds[vLayer].y;
        bool own = vLayer == ${number('gold')} || vLayer == ${number('glass')} || vLayer == ${number('pane')}; if (!own) base *= vTint;
        vec3 bent = bumpy(normal, vAt, vTile, (bump.xy * 2. - 1.) * .9);
        vec3 light = baked(dayLight, vSpot); if (dark > 0.) light = mix(light, nightly(baked(nightLight, vSpot)), dark) + hearth(vAt, normal);
        float lit = smoothstep(.55, 1.2, grey(light)) * (1. - dark); light *= max(.25, 1. + lit * (dot(bent, sun) - dot(normal, sun)) * .85 + (1. - lit) * (bent.y - normal.y) * .35);
        light = passing(light, vAt, normal);
        vec3 color = base * (1. - metal) * light + gloss(base, bent, view, rough, metal, light);
        if (vLayer == ${number('glow')}) color += vTint * WARM * dark * 5.;
        // Behind most panes somebody is in; each flickers on at its own hour of dusk.
        else if (vLayer == ${number('pane')}) { float who = hash(floor(vAt.xz * 1.9) + floor(vAt.y * 1.35)); color += WARM * (1.1 + who * 1.7) * smoothstep(who * .5, who * .5 + .3, dark) * step(.14, who); }
        else if (vLayer == ${number('screen')}) {
          // The stage's screens play along with the music.
          vec2 p = vTile; float bars = 0.; if (vTint.b > vTint.g * 1.5) {
            float x = p.x * 24., bar = floor(x), high = .16 + .5 * abs(sin(time * (1.3 + hash(vec2(bar, 1.)) * 2.6) + bar)) * (.6 + .4 * sin(time * 4.)), edge = smoothstep(.12, .2, fract(x)) * smoothstep(.95, .87, fract(x));
            bars = step(abs(p.y - .5), high * .5) * edge; vec3 one = mix(vec3(.95, .12, .5), vec3(.12, .5, 1.), p.x + .3 * sin(time * .6)), wash = mix(vec3(.1, .02, .28), vec3(.02, .06, .32), p.y + .2 * sin(time * .4 + p.x * 5.)); color = mix(wash, one * 1.6, bars) * mix(.75, 2.3, dark);
          } else color = vTint * mix(.75, 1.2, dark);
          #ifdef PRINTS
          color = pow(texture2D(prints, vec2(p.x, 1. - p.y)).rgb, vec3(2.2)) * mix(clamp(grey(light) * 1.2, .45, 1.6), 1.15, dark);
          #endif
        }
        gl_FragColor = vec4(distant(color, vAt), 1.); ${DONE}
      }`,
  });
  const material = surface(), framed = surface({ PRINTS: 1 }), groups = new Map(); // The photographs in the gallery's frames.
  for (const [name, { at, turn, size, box, parent }] of Object.entries(shapes.objects)) {
    await slice();
    const geometry = new THREE.BufferGeometry();
    // Its size is known, so nobody has to look at every corner again.
    geometry.boundingBox = new THREE.Box3(...box.map(side => new THREE.Vector3(...side))); geometry.boundingSphere = geometry.boundingBox.getBoundingSphere(new THREE.Sphere());
    geometry.setAttribute('position', new THREE.BufferAttribute(shapes.array(`${name}/at`), 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(shapes.array(`${name}/normal`), 3, true));
    geometry.setAttribute('tile', new THREE.BufferAttribute(shapes.array(`${name}/tile`), 2, true));
    geometry.setAttribute('spot', new THREE.BufferAttribute(shapes.array(`${name}/light`), 2, true));
    geometry.setAttribute('tint', new THREE.BufferAttribute(shapes.array(`${name}/tint`), 4, true));
    geometry.setIndex(new THREE.BufferAttribute(shapes.array(`${name}/index`), 1));
    const mesh = new THREE.Mesh(geometry, name === 'gallery-prints' ? framed : material); mesh.name = name;
    if (parent) { mesh.position.set(...at); mesh.rotation.y = turn; groups.get(parent).add(mesh); continue; }
    const group = new THREE.Group(); group.position.set(...at); group.rotation.y = turn; group.scale.setScalar(size); group.add(mesh); groups.set(name, group);
  }
  return { groups, part: name => { for (const group of groups.values()) { const found = group.getObjectByName(name); if (found) return found; } return null; } };
}
