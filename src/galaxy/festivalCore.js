import { AnimationMixer, Group } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import modelURL from './assets/festival-core.glb.gz?url';

async function readModel(signal) {
  const response = await fetch(modelURL, { signal });
  if (!response.ok) throw new Error(`Festival gateway request failed (${response.status})`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  // Some hosts transparently expand gzip assets during delivery.
  if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return bytes.buffer;
  if (typeof DecompressionStream === 'function') {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Response(stream).arrayBuffer();
  }
  const { gunzipSync } = await import('three/addons/libs/fflate.module.js');
  return gunzipSync(bytes).buffer;
}

/** The original 83.35-second animation drives every ring and the central sphere. */
export async function loadFestivalCore({ signal } = {}) {
  const bytes = await readModel(signal);
  if (signal?.aborted) throw signal.reason || new DOMException('Load cancelled', 'AbortError');
  const { scene, animations } = await new GLTFLoader().parseAsync(bytes, '');
  const group = new Group();
  group.name = 'Festival gateway';
  // The authored origin is the disc axis, and the outer disc spans 4.539 original units.
  scene.scale.setScalar(12 / 4.539);
  group.add(scene);
  let core;
  scene.traverse(object => {
    if (object.material?.name === 'center') {
      core = object;
      object.material.emissive.setHex(0xff3610);
      object.material.emissiveIntensity = 4.5;
    }
    if (object.material?.name === 'hide') object.visible = false;
  });
  const mixer = new AnimationMixer(scene);
  mixer.clipAction(animations[0]).play();
  mixer.update(0);
  group.updateMatrixWorld(true);

  core.geometry.computeBoundingSphere();
  const scale = core.matrixWorld.getMaxScaleOnAxis();
  const coreDiameter = 2 * core.geometry.boundingSphere.radius * scale;

  return {
    group,
    core,
    coreDiameter,
    update(_timeSeconds, deltaSeconds) {
      mixer.update(deltaSeconds);
      core.rotateY(deltaSeconds * Math.PI / 8);
    },
    dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(scene);
    },
  };
}
