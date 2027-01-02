import * as THREE from 'three';

/**
 * Gets the graphics card ready before anyone looks: pictures go over one at a time, all shaders are built side by side,
 * and every part is drawn once, very small. Without this, all of that would happen in the first picture and freeze the page.
 * `target` is what the world will be drawn to, or null for the canvas. `extras` are more scenes, as { scene, eye, target }.
 */
export async function warm(renderer, scene, camera, { target, extras = [], slice }) {
  const pictures = new Set();
  scene.traverse(({ material }) => { for (const { uniforms = {}, map } of material ? [material].flat() : []) for (const value of [map, ...Object.values(uniforms).map(uniform => uniform?.value)]) if (value?.isTexture && value.version && !value.isRenderTargetTexture && !value.isDepthTexture) pictures.add(value); });
  for (const picture of pictures) { renderer.initTexture(picture); await slice(); }

  const all = [{ scene, eye: camera, target }, ...extras];
  // Most browsers can build shaders side by side, away from the page. In the others the drawing below builds them, one by one.
  if (renderer.extensions.has('KHR_parallel_shader_compile')) {
    // What a shader looks like depends on where it draws to.
    const built = all.map(one => { renderer.setRenderTarget(one.target); return renderer.compileAsync(one.scene, one.eye); });
    renderer.setRenderTarget(null);
    await Promise.race([Promise.all(built), new Promise(done => setTimeout(done, 6000))]);
  }
  await slice();

  const { x, y, z, w } = renderer.getViewport(new THREE.Vector4());
  for (const one of all) {
    const parts = []; one.scene.traverse(object => { if (object.isMesh || object.isPoints || object.isSprite || object.isLine) parts.push([object, object.layers.mask, object.frustumCulled, object.visible]); });
    // Layers hide a part without hiding what hangs on it.
    for (const [part] of parts) part.layers.mask = 0;
    const small = one.target && new THREE.WebGLRenderTarget(16, 16, { type: one.target.texture.type, format: one.target.texture.format, samples: one.target.samples });
    for (const [part, , , visible] of parts) {
      part.layers.mask = 1; part.frustumCulled = false; part.visible = true;
      renderer.setRenderTarget(small); if (!small) renderer.setViewport(0, 0, 16, 16);
      renderer.render(one.scene, one.eye);
      part.layers.mask = 0; part.visible = visible;
      await slice();
    }
    for (const [part, mask, culled, visible] of parts) { part.layers.mask = mask; part.frustumCulled = culled; part.visible = visible; }
    small?.dispose();
  }
  renderer.setRenderTarget(null); renderer.setViewport(x, y, z, w);
}
