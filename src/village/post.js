import * as THREE from 'three';

/** GLSL: how film sees light. The same for a picture drawn straight to the screen and for one that is finished here. */
const FILM = `vec3 filmed(vec3 c) {
  c *= 1.6; c = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777) * c; c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .432951) + .238081);
  c = clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * c, 0., 1.); float g = dot(c, vec3(.3, .59, .11)); return clamp(mix(vec3(g), c, 1.06), 0., 1.); }`;
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `${FILM} vec3 CustomToneMapping( vec3 color ) { return filmed(color); }`);

const LEVELS = 6;
/**
 * Finishes the picture as a film camera would: a glow round bright lights, with the long streaks that a widescreen lens
 * draws across them; soft focus behind a close subject; colours that part a little towards the corners; darker corners;
 * and a little grain. Close to the ground, as in the opening film, the look is stronger.
 */
export function createFinish(renderer) {
  // Eleven bits for each colour take half the room of sixteen, which matters most for the graphics built into laptops. The grain at the end hides the coarser steps.
  const lean = renderer.extensions.has('EXT_color_buffer_float') ? { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat } : { type: THREE.HalfFloatType };
  const half = { ...lean, depthBuffer: false }, scene = new THREE.Scene(), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), size = new THREE.Vector2();
  const main = new THREE.WebGLRenderTarget(4, 4, { ...lean, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }), down = Array.from({ length: LEVELS }, () => new THREE.WebGLRenderTarget(4, 4, half)), up = Array.from({ length: LEVELS - 1 }, () => new THREE.WebGLRenderTarget(4, 4, half));
  const quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))); quad.frustumCulled = false; scene.add(quad);
  const pass = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms, vertexShader: 'varying vec2 at; void main() { at = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `varying vec2 at; ${fragmentShader}` });
  const shrink = pass({ from: { value: null }, one: { value: new THREE.Vector2() }, first: { value: 0 } }, `uniform sampler2D from; uniform vec2 one; uniform float first;
    vec3 get(float x, float y) { vec3 c = min(texture2D(from, at + vec2(x, y) * one).rgb, 24.); return c; }
    vec3 tame(vec3 c) { return first > .5 ? c / (1. + max(c.r, max(c.g, c.b)) * .25) : c; }
    void main() { vec3 c = tame(get(0., 0.)) * .25 + (tame(get(-1., -1.)) + tame(get(1., -1.)) + tame(get(-1., 1.)) + tame(get(1., 1.))) * .125 + (tame(get(-2., 0.)) + tame(get(2., 0.)) + tame(get(0., -2.)) + tame(get(0., 2.))) * .0625; gl_FragColor = vec4(c, 1.); }`);
  const grow = pass({ from: { value: null }, own: { value: null }, one: { value: new THREE.Vector2() } }, `uniform sampler2D from; uniform sampler2D own; uniform vec2 one;
    void main() { vec3 c = texture2D(from, at).rgb * .25; for (int i = 0; i < 4; i++) { vec2 s = vec2(i % 2, i / 2) * 2. - 1.; c += texture2D(from, at + s * one).rgb * .125 + texture2D(from, at + (i < 2 ? vec2(s.x, 0.) : vec2(0., s.x)) * one * 1.4).rgb * .0625; } gl_FragColor = vec4(mix(texture2D(own, at).rgb, c, .62), 1.); }`);
  const last = pass({ from: { value: main.texture }, glow: { value: up[0].texture }, soft: { value: down[1].texture }, softer: { value: down[2].texture }, depth: { value: main.depthTexture }, near: { value: 1 }, far: { value: 100 }, focus: { value: 50 }, blur: { value: 0 }, time: { value: 0 }, much: { value: .06 }, shape: { value: 1 }, dark: { value: 0 }, film: { value: 0 } }, `
    uniform sampler2D from; uniform sampler2D glow; uniform sampler2D soft; uniform sampler2D softer; uniform sampler2D depth; uniform float near; uniform float far; uniform float focus; uniform float blur; uniform float time; uniform float much; uniform float shape; uniform float dark; uniform float film; ${FILM}
    float away(vec2 p) { float z = texture2D(depth, p).r * 2. - 1.; return 2. * near * far / (far + near - z * (far - near)); }
    void main() {
      vec3 c = texture2D(from, at).rgb;
      // Towards the corners a lens bends red and blue a little apart.
      vec2 d = at - .5, fringe = d * dot(d, d) * (.006 + film * .006);
      c.r = texture2D(from, at + fringe).r; c.b = texture2D(from, at - fringe).b;
      if (blur > .01) { float d = away(at), off = clamp((abs(1. / focus - 1. / d) * focus - .16) * 1.5, 0., 1.) * blur; vec3 s = mix(texture2D(soft, at).rgb, texture2D(softer, at).rgb, smoothstep(.45, 1., off)); c = mix(c, s / max(vec3(.2), 1. - max(s.r, max(s.g, s.b)) * .25), smoothstep(0., .45, off)); }
      vec3 g = texture2D(glow, at).rgb; g = g / max(.2, 1. - max(g.r, max(g.g, g.b)) * .25); c = mix(c, max(c, g), much * .5) + max(g - .6, 0.) * much * 2.6;
      // Only the brightest lights, lanterns and fireworks, draw a streak: cool and long, fading away from the light.
      vec3 streak = vec3(0.); for (int i = 1; i < 7; i++) { float o = float(i * i) * .0042, w = exp(-float(i) * .5); streak += (max(texture2D(softer, at + vec2(o, 0.)).rgb - 1.6, 0.) + max(texture2D(softer, at - vec2(o, 0.)).rgb - 1.6, 0.)) * w; }
      c += dot(streak, vec3(.3, .5, .2)) * vec3(.35, .55, 1.) * (.05 + dark * .22 + film * .06);
      vec2 v = (at - .5) * vec2(min(shape, 1.6), 1.); c *= (1. - (.34 + film * .14) * smoothstep(.32 - film * .06, 1.05, length(v))) * (1. + dark * .7); c = filmed(c);
      // Shadows lean to the blue of the sky and highlights to the warmth of the sun.
      float l = dot(c, vec3(.3, .59, .11)); c = mix(c, c * mix(vec3(.92, .99, 1.1), vec3(1.06, 1.0, .92), smoothstep(.05, .7, l)), .6 + film * .25); c = mix(c, c * c * (3. - 2. * c), .3); l = dot(c, vec3(.3, .59, .11)); c = max(mix(vec3(l), c, 1.1), 0.);
      c += (fract(sin(dot(gl_FragCoord.xy + fract(time) * 61., vec2(12.9898, 78.233))) * 43758.5453) - .5) * (.005 + .012 * sqrt(l));
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }`);
  /** The same as a scene for each step, so that their shaders can be built beforehand. */
  const alone = (material, target) => { const one = new THREE.Scene(), mesh = new THREE.Mesh(quad.geometry, material); mesh.frustumCulled = false; one.add(mesh); return { scene: one, eye, target }; };
  const draw = (material, to) => { quad.material = material; renderer.setRenderTarget(to); renderer.render(scene, eye); };
  return {
    target: main, scenes: [alone(shrink, down[0]), alone(grow, up[0]), alone(last, null)],
    size() {
      renderer.getDrawingBufferSize(size); let { x, y } = size; main.setSize(x, y);
      for (let i = 0; i < LEVELS; i++) { x = Math.max(2, x >> 1); y = Math.max(2, y >> 1); down[i].setSize(x, y); up[i]?.setSize(x, y); }
    },
    /** `focus` is how far away the sharp part of the picture is, and `blur` from 0 to 1 how soft the rest gets. */
    render(world, camera, { focus, blur, time, night, film = 0 }) {
      // How far away things are only matters for what is out of focus.
      main.resolveDepthBuffer = blur > .01;
      renderer.setRenderTarget(main); renderer.render(world, camera);
      let from = main; down.forEach((to, i) => { shrink.uniforms.from.value = from.texture; shrink.uniforms.one.value.set(1 / from.width, 1 / from.height); shrink.uniforms.first.value = i ? 0 : 1; draw(shrink, to); from = to; });
      for (let i = LEVELS - 2; i >= 0; i--) { grow.uniforms.from.value = from.texture; grow.uniforms.own.value = down[i].texture; grow.uniforms.one.value.set(1 / from.width, 1 / from.height); draw(grow, up[i]); from = up[i]; }
      const { uniforms } = last; Object.assign(uniforms.near, { value: camera.near }); uniforms.far.value = camera.far; uniforms.focus.value = focus; uniforms.blur.value = blur; uniforms.time.value = time; uniforms.much.value = .05 + night * .09; uniforms.dark.value = night; uniforms.film.value = film; uniforms.shape.value = main.width / main.height;
      draw(last, null);
    },
    dispose() { for (const target of [main, ...down, ...up]) { target.depthTexture?.dispose(); target.dispose(); } for (const material of [shrink, grow, last]) material.dispose(); quad.geometry.dispose(); },
  };
}
