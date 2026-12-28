import * as THREE from 'three';

/**
 * The sky all the way round, for when the camera comes down far enough to see the horizon, with the moon and stars by
 * night. The clouds in it are in clouds.js. `haze` is the colour of the distance, which the sea and the fog share.
 */
export function createSky(scene, { dark, wind }, haze) {
  const dome = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthTest: false, depthWrite: false, fog: false, uniforms: { dark, time: wind, haze: { value: haze } },
    vertexShader: 'varying vec3 vWay; void main() { vWay = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `
      uniform float dark; uniform float time; uniform vec3 haze; varying vec3 vWay;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        vec3 way = normalize(vWay); float up = way.y, dusk = sin(3.14159 * dark);
        vec3 color = mix(haze, mix(vec3(.03, .25, .72), vec3(.004, .008, .055), dark), pow(smoothstep(0., .6, up), .75));
        color = mix(color, mix(vec3(1., .33, .07), vec3(.55, .1, .3), smoothstep(.02, .3, up)), dusk * .8 * smoothstep(.45, 0., up));
        if (dark > .01) {
          // Stars sit in the cells of a grid; most cells are empty.
          vec2 grid = vec2(atan(way.x, -way.z) * 38., up * 46.), cell = floor(grid), spot = fract(grid) - .5 - (vec2(hash(cell), hash(cell + 9.)) - .5) * .6;
          float star = step(.72, hash(cell + 4.)) * smoothstep(.1, .0, length(spot * vec2(sqrt(max(.05, 1. - up * up)), 1.))) * (.55 + .45 * sin(time * 2. + hash(cell) * 40.));
          color += star * dark * smoothstep(.02, .2, up) * vec3(.9, .95, 1.);
          vec3 moon = normalize(vec3(.5, .2, -.87)); float off = distance(way, moon);
          color += vec3(.16, .22, .42) * exp(-off * 5.5) * dark;
          float marks = smoothstep(.45, .62, noise(way.xy * 34.)) * .14, disc = smoothstep(.078, .074, off);
          color = mix(color, vec3(.95, .93, .82) - marks, disc * dark);
        }
        gl_FragColor = vec4(color, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  dome.renderOrder = -10; dome.frustumCulled = false; dome.visible = false;
  dome.onBeforeRender = (renderer, _, camera) => { dome.matrixWorld.setPosition(camera.position); dome.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse, dome.matrixWorld); };
  scene.add(dome);
  return dome;
}
