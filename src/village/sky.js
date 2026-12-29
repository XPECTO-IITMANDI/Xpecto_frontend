import * as THREE from 'three';
import { AIR, DONE } from './air';

/** A photographed sky all the way round, with stars and a drift of the Milky Way after dark. */
export function createSky(scene, air) {
  const dome = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthTest: false, depthWrite: false, uniforms: { ...air },
    vertexShader: 'varying vec3 vWay; void main() { vWay = position; gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.); }',
    fragmentShader: `${AIR} varying vec3 vWay;
      void main() {
        vec3 way = normalize(vWay); float up = way.y, dusk = sin(3.14159 * dark); vec3 color = skyward(way, 0.) * mix(1.15, .5, dark);
        // The hills stand in haze, and so does the foot of the sky.
        color = mix(color, mist, .75 * smoothstep(.16, -.02, up)); color = mix(color, mix(vec3(1.5, .5, .12), vec3(.42, .12, .3), smoothstep(.02, .32, up)), dusk * .75 * smoothstep(.5, 0., up));
        if (dark > .01) {
          vec2 grid = vec2(atan(way.x, -way.z) * 52., up * 62.), cell = floor(grid), spot = fract(grid) - .5 - (vec2(hash(cell), hash(cell + 9.)) - .5) * .7; float much = hash(cell + 4.);
          color += step(.62, much) * smoothstep(.075, 0., length(spot * vec2(sqrt(max(.05, 1. - up * up)), 1.))) * (.5 + .5 * sin(time * 1.7 + much * 90.)) * pow(much, 9.) * 3. * dark * smoothstep(.03, .22, up) * mix(vec3(1., .85, .7), vec3(.75, .87, 1.), hash(cell + 2.));
          float band = way.x * .62 + way.y * .55 + way.z * .3, milk = puffs(way.xy * 7.) * .6 + puffs(way.xy * 19. + 3.) * .4; color += vec3(.05, .06, .1) * exp(-band * band * 26.) * milk * milk * 2.2 * dark * smoothstep(.05, .3, up);
        }
        gl_FragColor = vec4(color, 1.); ${DONE}
      }`,
  }));
  dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);
  return dome;
}
