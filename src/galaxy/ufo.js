import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { disposeScene } from './disposeScene';

const modelPath = `${import.meta.env.BASE_URL}models/ufo/`;
const modelUrl = `${modelPath}scene.gltf`;

// A narrow luminous horizon gives the silver panels a reflection in open space.
function studioReflection() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  for (const [stop, color] of [[0,'#515355'],[.32,'#b9bbbd'],[.44,'#ffffff'],[.51,'#57595b'],[.56,'#191a1b'],[.8,'#919395'],[1,'#262728']]) {
    gradient.addColorStop(stop,color);
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,canvas.width,canvas.height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export async function loadUfo({ signal } = {}) {
  const response = await fetch(modelUrl, {signal});
  if (!response.ok) throw new Error('Unable to load UFO model.');
  const {scene:model} = await new GLTFLoader().parseAsync(await response.text(), modelPath);
  if (signal?.aborted) { disposeScene(model); signal.throwIfAborted(); }
  const reflection = studioReflection();
  model.traverse(part => {
    if (!part.isMesh) return;
    const material = part.material;
    material.envMap = reflection;
    material.envMapIntensity = 1.25;
    material.metalness = .94;
    material.roughness = .35;
    material.emissiveIntensity = .55;
    // Keep the engraved panel details and illuminated markings in the original maps.
    material.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <map_fragment>', `
          #include <map_fragment>
          float panelTone = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
          diffuseColor.rgb = vec3(mix(0.20, 0.90, sqrt(panelTone)));
        `)
        .replace('#include <opaque_fragment>', `
          outgoingLight = vec3(dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722)));
          #include <opaque_fragment>
        `);
    };
  });
  const bounds = new THREE.Box3().setFromObject(model, true);
  const size = bounds.getSize(new THREE.Vector3());
  const scale = 4.7 / Math.max(size.x,size.z);
  const holder = new THREE.Group();
  holder.name = 'UFO';
  holder.add(model);
  model.position.sub(bounds.getCenter(new THREE.Vector3()));
  holder.scale.setScalar(scale);
  return holder;
}
