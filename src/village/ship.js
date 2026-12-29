import * as THREE from 'three';
import { AIR, DONE } from './air';

/** The ship at anchor off the pier, and another further out. */
export function createShips(scene, boat, sheet, air, sea) {
  const packed = boat.array('at'), at = new Float32Array(packed.length), geometry = new THREE.BufferGeometry(); for (let i = 0; i < at.length; i++) at[i] = packed[i] / 1000;
  geometry.setAttribute('position', new THREE.BufferAttribute(at, 3)); geometry.setAttribute('normal', new THREE.BufferAttribute(boat.array('normal'), 3, true)); geometry.setAttribute('uv', new THREE.BufferAttribute(boat.array('uv'), 2, true)); geometry.setIndex(new THREE.BufferAttribute(boat.array('index'), 1));
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { ...air, sheet: { value: sheet } }, vertexShader: 'varying vec3 vAt; varying vec3 vNormal_; varying vec2 vUv_; void main() { vUv_ = uv; vNormal_ = mat3(modelMatrix) * normal; vec4 at = modelMatrix * vec4(position, 1.); vAt = at.xyz; gl_Position = projectionMatrix * viewMatrix * at; }',
    fragmentShader: `${AIR} uniform sampler2D sheet; varying vec3 vAt; varying vec3 vNormal_; varying vec2 vUv_;
      void main() {
        vec4 ink = texture2D(sheet, vUv_); if (ink.a < .4) discard; vec3 base = pow(ink.rgb, vec3(2.2)), normal = normalize(vNormal_), view = normalize(cameraPosition - vAt); if (dot(normal, view) < 0.) normal = -normal;
        // Sunlight comes through the sails.
        float cloth = step(.667, vUv_.x) * step(.5, vUv_.y), facing = max(dot(normal, sun), 0.) + cloth * .45 * max(dot(-normal, sun), 0.), low = smoothstep(${sea.toFixed(2)}, ${(sea + 2).toFixed(2)}, vAt.y);
        vec3 sky = mix(vec3(.12, .2, .22), vec3(.42, .52, .7), normal.y * .5 + .5) * mix(.6, 1., low), light = mix(sky * 1.35, vec3(.02, .026, .044), dark) + mix(SUNLIGHT, MOONLIGHT * 1.4, dark) * facing;
        vec3 color = base * light + gloss(base, normal, view, .62, 0., vec3(1.)) * .3; color += base * vec3(1., .5, .2) * dark * .5 * smoothstep(3.4, .6, abs(vAt.y - ${(sea + 1.8).toFixed(2)}));
        gl_FragColor = vec4(distant(color, vAt), 1.); ${DONE}
      }`,
  });
  // [x, z, size, turn, how far it drifts]
  const ships = [[9.6, 33.5, .4, 2.62, 0], [-46, 12, .34, -.5, 1.6]].map(([x, z, size, turn, roam]) => { const mesh = new THREE.Mesh(geometry, material); mesh.scale.setScalar(size); mesh.position.set(x, sea, z); scene.add(mesh); return { mesh, x, z, turn, roam }; });
  return t => ships.forEach(({ mesh, x, z, turn, roam }, i) => { mesh.position.set(x + Math.sin(t * .05) * roam, sea - .02 + Math.sin(t * .8 + i * 2) * .06, z + Math.cos(t * .05) * roam * 3); mesh.rotation.set(Math.sin(t * .62 + i) * .028, turn + Math.sin(t * .11) * .04, Math.sin(t * .8 + 1 + i) * .022, 'YXZ'); });
}
