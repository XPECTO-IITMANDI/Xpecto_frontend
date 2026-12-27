import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TAU } from './random';
import { SKINS, TILE } from './skins';

/** Building colours, with the surface each is painted on. `{ skin }` in a shape's options overrides it. */
export const STONE = '#cdd3df', STONE_DARK = '#949fb5', SANDSTONE = '#ecd3a0', WOOD = '#bd7839', WOOD_DARK = '#824d27', PLASTER = '#fdeccb',
  GOLD = '#ffc01c', IRON = '#76819c', NAVY = '#2a3566', GLOW = '#ffe680', CREAM = '#fff1d2';
const COATS = { [STONE]: 'stone', [STONE_DARK]: 'stone', [SANDSTONE]: 'stone', [WOOD]: 'plank', [WOOD_DARK]: 'plank', [PLASTER]: 'plaster', [GOLD]: 'metal', [IRON]: 'metal', [CREAM]: 'cloth' };

const UP = new THREE.Vector3(0, 1, 0);

/**
 * Collects simple shapes and merges them into one geometry, so a whole building is one draw call.
 * Shapes sit on `y` (their base), unlike three.js primitives, which are centred.
 * `color` is a CSS colour, or a function of a triangle's centre for stripes and snow caps.
 * `lit` cloth glows from inside after dark.
 */
export class Kit {
  parts = [];

  add(geometry, color, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, shade = .22, skin, wrap = false, scale = 1, lit = false } = {}) {
    const part = geometry.index ? geometry.toNonIndexed() : geometry;
    part.deleteAttribute('uv');
    const position = part.attributes.position, normals = part.attributes.normal;
    part.computeBoundingBox();
    const { min, max } = part.boundingBox, height = max.y - min.y || 1, size = max.clone().sub(min);
    const colors = new Float32Array(position.count * 3), skins = new Float32Array(position.count * 3);
    const tone = new THREE.Color(), centre = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const face = new THREE.Vector3(), across = new THREE.Vector3(), along = new THREE.Vector3(), smooth = new THREE.Vector3();
    const radius = Math.max(size.x, size.z) / 2;
    for (let i = 0; i < position.count; i += 3) {
      const corners = [a.fromBufferAttribute(position, i), b.fromBufferAttribute(position, i + 1), c.fromBufferAttribute(position, i + 2)];
      centre.copy(a).add(b).add(c).divideScalar(3);
      const css = typeof color === 'function' ? color(centre) : color;
      const coat = skin ?? COATS[css] ?? 'plain', tile = TILE[coat] * scale, layer = SKINS.indexOf(coat) + (css === GLOW ? .3 : lit ? .15 : 0);
      tone.set(css);
      face.copy(b).sub(a).cross(across.copy(c).sub(a)).normalize();
      smooth.fromBufferAttribute(normals, i);
      const flat = Math.abs(face.y) > .92, round = wrap && !flat;
      if (flat) { across.set(1, 0, 0); along.set(0, 0, 1); }
      else { across.crossVectors(UP, face).normalize(); along.crossVectors(face, across); }
      // Planks run along the longer side of whatever they cover.
      const reach = v => Math.abs(v.x) * size.x + Math.abs(v.y) * size.y + Math.abs(v.z) * size.z;
      const turned = coat === 'plank' && !round && reach(across) > reach(along) * 1.15;
      const steep = 1 / Math.max(.4, Math.sqrt(1 - Math.min(.99, face.y * face.y))), laps = Math.max(2, Math.round(TAU * radius / tile));
      const middle = Math.atan2(centre.x, centre.z);
      corners.forEach((p, k) => {
        const light = 1 - shade * (1 - (p.y - min.y) / height);
        colors.set([tone.r * light, tone.g * light, tone.b * light], (i + k) * 3);
        let u, v;
        if (round) {
          let turn = Math.hypot(p.x, p.z) < .001 ? middle : Math.atan2(p.x, p.z);
          if (turn - middle > Math.PI) turn -= TAU; else if (turn - middle < -Math.PI) turn += TAU;
          u = turn / TAU * laps; v = (p.y - min.y) * steep / tile;
        } else { u = p.dot(across) / tile; v = p.dot(along) / tile; }
        skins.set(turned ? [v, u, layer] : [u, v, layer], (i + k) * 3);
      });
    }
    part.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    part.setAttribute('skin', new THREE.BufferAttribute(skins, 3));
    part.rotateX(rx).rotateZ(rz).rotateY(ry).translate(x, y, z);
    this.parts.push(part);
    return this;
  }

  box(w, h, d, color, x, y, z, options = {}) {
    const radius = Math.min(options.round ?? .1, w / 2.01, h / 2.01, d / 2.01);
    // Rounding costs nine times the triangles, so only shapes big enough to show it get it.
    const shape = options.fine || Math.min(w, h, d) > .4 ? new RoundedBoxGeometry(w, h, d, options.fine ?? 1, radius) : new THREE.BoxGeometry(w, h, d);
    return this.add(shape.translate(0, h / 2, 0), color, x, y, z, options);
  }
  cyl(top, bottom, h, color, x, y, z, options = {}) {
    return this.add(new THREE.CylinderGeometry(top, bottom, h, options.sides ?? 18).translate(0, h / 2, 0), color, x, y, z, { wrap: true, ...options });
  }
  cone(r, h, color, x, y, z, options = {}) {
    return this.add(new THREE.ConeGeometry(r, h, options.sides ?? 18, options.rows ?? 1).translate(0, h / 2, 0), color, x, y, z, { wrap: true, ...options });
  }
  ball(r, color, x, y, z, options = {}) {
    const { sx = 1, sy = 1, sz = 1, sides = 16 } = options;
    return this.add(new THREE.SphereGeometry(r, sides, Math.ceil(sides * .65)).scale(sx, sy, sz), color, x, y, z, { wrap: true, ...options });
  }
  ring(r, tube, color, x, y, z, options = {}) {
    return this.add(new THREE.TorusGeometry(r, tube, 8, options.sides ?? 26), color, x, y, z, options);
  }
  gem(r, color, x, y, z, options = {}) {
    return this.add(new THREE.OctahedronGeometry(r).scale(1, 1.35, 1), color, x, y, z, { skin: 'metal', ...options });
  }
  /** A turned shape: `profile` is [radius, height] pairs from the bottom up. Few `sides` give flat faces. */
  turned(profile, color, x, y, z, { sides = 18, ...options } = {}) {
    let geometry = new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), sides);
    if (sides < 10) { geometry = geometry.rotateY(Math.PI / sides).toNonIndexed(); geometry.computeVertexNormals(); }
    return this.add(geometry, color, x, y, z, { wrap: sides >= 10, ...options });
  }
  /** A thick stick from `p` to `q`, for braces, roof ridges and rope. */
  beam(p, q, thick, color, { deep = thick, ...options } = {}) {
    const from = new THREE.Vector3(...p), way = new THREE.Vector3(...q).sub(from), long = way.length();
    const start = this.parts.length;
    this.box(thick, long, deep, color, 0, 0, 0, { round: thick * .25, ...options });
    const turn = new THREE.Quaternion().setFromUnitVectors(UP, way.normalize());
    this.parts[start].applyQuaternion(turn).translate(...p);
    return this;
  }
  /** A four-sided roof over a square of side `w`, with flared eaves and a trim along each ridge. */
  roof(w, h, color, x, y, z, { trim = WOOD_DARK, top = 0, ...options } = {}) {
    const r = w / Math.SQRT2, bend = [[.9, -.26], [1.03, -.12], [1, .02], [.8, .17], [.55, .42], [.3, .72], [top, 1]].map(([a, b]) => [a * r, b < 0 ? b : b * h]);
    this.turned(bend, color, x, y, z, { sides: 4, skin: 'shingle', shade: .26, ...options });
    if (trim) for (let side = 0; side < 4; side++) {
      const turn = Math.PI / 4 + side * Math.PI / 2, at = ([a, b]) => [x + Math.sin(turn) * a, y + b + .05, z + Math.cos(turn) * a];
      for (let i = 2; i < bend.length - 1; i++) this.beam(at(bend[i]), at(bend[i + 1]), .2, trim, { shade: 0 });
      this.ball(.19, GOLD, ...at(bend[2]), { sides: 8 });
    }
    return this;
  }
  /** A round roof with a flared rim and a gold tip. */
  spire(r, h, color, x, y, z, options = {}) {
    return this.turned([[r * .86, -.22], [r * 1.04, -.1], [r, .04], [r * .74, h * .22], [r * .45, h * .52], [r * .18, h * .85], [0, h]], color, x, y, z, { skin: 'shingle', shade: .26, ...options })
      .ball(r * .15 + .06, GOLD, x, y + h + .04, z, { sides: 10 });
  }
  /** A ridged roof: a triangle `w` wide and `h` high, running `d` deep, over a `wall` coloured gable. */
  gable(w, h, d, color, x, y, z, { wall = PLASTER, trim = WOOD_DARK } = {}) {
    const start = this.parts.length, slope = Math.atan2(h, w / 2), long = Math.hypot(h, w / 2) + .45;
    this.slab([[-w / 2 + .35, 0], [w / 2 - .35, 0], [0, h - .3]], d - .9, wall, 0, 0, 0);
    for (const side of [-1, 1]) {
      this.box(.34, long, d, color, 0, 0, 0, { skin: 'shingle', shade: .22 });
      this.parts.at(-1).translate(0, -.45, 0).rotateZ(side * (Math.PI / 2 - slope)).translate(side * w / 2, 0, 0);
      for (const end of [-1, 1]) this.beam([side * (w / 2 + .32), -.34, end * d / 2], [0, h + .1, end * d / 2], .28, trim);
    }
    this.beam([0, h + .1, -d / 2 - .15], [0, h + .1, d / 2 + .15], .36, trim);
    for (const end of [-1, 1]) this.ball(.26, GOLD, 0, h + .12, end * (d / 2 + .2), { sides: 10 });
    for (const part of this.parts.slice(start)) part.translate(x, y, z);
    return this;
  }
  /** A flat outline, `d` thick, standing up and facing z. */
  slab(points, d, color, x, y, z, options = {}) {
    const shape = new THREE.Shape(points.map(([px, py]) => new THREE.Vector2(px, py)));
    return this.add(new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 1 })
      .translate(0, 0, -d / 2), color, x, y, z, options);
  }
  /** The notched top of a castle wall around a square of side `w`. */
  battlement(w, color, x, y, z, count = 4) {
    const size = w / (count * 2 - 1);
    for (let i = 0; i < count; i++) {
      const at = -w / 2 + size / 2 + i * size * 2;
      for (const side of [-1, 1]) {
        this.box(size, .5, size, color, x + at, y, z + side * (w - size) / 2, { round: .07 });
        if (i && i < count - 1) this.box(size, .5, size, color, x + side * (w - size) / 2, y, z + at, { round: .07 });
      }
    }
    return this;
  }
  pole(h, x, y, z) {
    return this.cyl(.07, .09, h, WOOD_DARK, x, y, z, { sides: 6 }).ball(.17, GOLD, x, y + h, z, { sides: 8 });
  }
  /** Everything `draw` adds, turned about the vertical and moved to a spot. */
  put(x, y, z, ry, draw) {
    const start = this.parts.length;
    draw(this);
    for (const part of this.parts.slice(start)) part.rotateY(ry).translate(x, y, z);
    return this;
  }

  geometry() {
    const merged = mergeGeometries(this.parts);
    for (const part of this.parts) part.dispose();
    this.parts = [];
    return merged;
  }
}

/** Points of a star with `n` tips. */
export const star = (n, outer, inner) => Array.from({ length: n * 2 }, (_, i) => {
  const angle = Math.PI / 2 + i * Math.PI / n, r = i % 2 ? inner : outer;
  return [Math.cos(angle) * r, Math.sin(angle) * r];
});
