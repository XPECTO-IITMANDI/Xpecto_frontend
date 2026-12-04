export function disposeScene(root) {
  if (!root) return;
  const geometry = new Set(), materials = new Set(), textures = new Set();
  root.traverse(object => {
    if (object.isInstancedMesh) object.dispose();
    if (object.geometry) geometry.add(object.geometry);
    for (const material of [].concat(object.material || [])) materials.add(material);
    if (object.isSkinnedMesh) object.skeleton?.dispose();
  });
  for (const material of materials) {
    for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
    material.dispose();
  }
  for (const texture of textures) { texture.dispose(); texture.source?.data?.close?.(); }
  for (const item of geometry) item.dispose();
}
