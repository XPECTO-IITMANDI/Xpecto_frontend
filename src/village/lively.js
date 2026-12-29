import * as THREE from 'three';
import { AIR, DONE } from './air';

/** A painted surface in the open air, for what flies, floats or turns: lit by the sun, the sky and, at night, by `glow` of its own. */
export function createLively(air, { glow = 0, side = THREE.DoubleSide, rough = .6 } = {}) {
  return new THREE.ShaderMaterial({
    side, vertexColors: true, uniforms: { ...air, glow: { value: glow } },
    vertexShader: `varying vec3 vAt; varying vec3 vNormal_; varying vec3 vInk; varying float vUp;
      void main() { vec4 at = vec4(position, 1.); vec3 n = normal; vUp = position.y;
        #ifdef USE_INSTANCING
        at = instanceMatrix * at; n = mat3(instanceMatrix) * n;
        #endif
        at = modelMatrix * at; vAt = at.xyz; vNormal_ = mat3(modelMatrix) * n; vInk = color; gl_Position = projectionMatrix * viewMatrix * at; }`,
    fragmentShader: `${AIR} uniform float glow; varying vec3 vAt; varying vec3 vNormal_; varying vec3 vInk; varying float vUp;
      void main() {
        vec3 normal = normalize(vNormal_), view = normalize(cameraPosition - vAt); if (dot(normal, view) < 0.) normal = -normal; float facing = max(dot(normal, sun), 0.), through = max(dot(-normal, sun), 0.) * .25;
        vec3 sky = mix(mix(vec3(.24, .22, .16), vec3(.42, .52, .7), normal.y * .5 + .5), mix(vec3(.02, .017, .014), vec3(.018, .025, .045), normal.y * .5 + .5), dark), light = sky + mix(SUNLIGHT, MOONLIGHT, dark) * (facing + through);
        vec3 color = vInk * light + gloss(vInk, normal, view, ${rough.toFixed(2)}, 0., vec3(1.)) * .5; color += vInk * vec3(1., .55, .22) * glow * dark; gl_FragColor = vec4(distant(color, vAt), 1.); ${DONE}
      }`,
  });
}
/** Gives a shape one colour, or one for each corner. */
export function inked(geometry, ink) {
  const at = geometry.attributes.position, colours = new Float32Array(at.count * 3), colour = new THREE.Color(), p = new THREE.Vector3();
  for (let i = 0; i < at.count; i++) colour.set(typeof ink === 'function' ? ink(p.fromBufferAttribute(at, i)) : ink).toArray(colours, i * 3);
  return geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
}
