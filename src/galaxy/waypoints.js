import { Vector3, MathUtils } from 'three';

// Keep waypoint tags on-screen and give the selected destination first choice of space.
export function createWaypointOverlay(labels) {
  const projected = new Vector3();
  const placed = [];
  let width = 1, height = 1;

  function position(body, camera, ship) {
    const label = labels.get(body.destination.id);
    if (!label) return;
    projected.copy(body.center).applyMatrix4(camera.matrixWorldInverse);
    const depth = -projected.z;
    projected.applyMatrix4(camera.projectionMatrix);
    if (depth <= camera.near || projected.z > 1 || Math.abs(projected.x) > 1 || Math.abs(projected.y) > 1) {
      label.hidden = true;
      return;
    }

    const x = (1 + projected.x) * width / 2;
    const y = (1 - projected.y) * height / 2;
    const radius = height * camera.projectionMatrix.elements[5] * body.radius / (2 * depth);
    const tagWidth = Math.min(width - 20, Math.max(117, body.destination.section.length * 9 + 44));
    const tagHeight = 47;
    const left = MathUtils.clamp(x - tagWidth / 2, 10, width - tagWidth - 10);
    const offset = MathUtils.clamp(radius * .65, 20, height * .19);
    const topLimit = Math.min(70, height * .16);
    // Prefer the upper limb, leaving the surface and central targeting reticle visible.
    for (const above of [true, false]) {
      const top = MathUtils.clamp(above ? y - offset - tagHeight : y + offset,
        topLimit, Math.max(topLimit, height - tagHeight - 12));
      if (placed.some(box => left < box.right + 5 && left + tagWidth + 5 > box.left &&
        top < box.bottom + 7 && top + tagHeight + 7 > box.top)) continue;
      placed.push({ left, top, right:left + tagWidth, bottom:top + tagHeight, id:body.destination.id });
      label.hidden = false;
      label.dataset.side = above ? 'above' : 'below';
      label.style.width = tagWidth + 'px';
      label.style.transform = 'translate3d(' + Math.round(left) + 'px,' + Math.round(top) + 'px,0)';
      label.style.setProperty('--pin', MathUtils.clamp(x - left, 9, tagWidth - 9) + 'px');
      const distance = Math.max(0, Math.round(ship.position.distanceTo(body.center) - body.radius));
      const readout = label.lastElementChild.firstElementChild;
      const range = distance + ' u';
      if (readout.textContent !== range) readout.textContent = range;
      return;
    }
    label.hidden = true;
  }

  return {
    resize(w, h) { width = w; height = h; },
    update(bodies, target, camera, ship) {
      placed.length = 0;
      position(target, camera, ship);
      for (const body of bodies) if (body !== target) position(body, camera, ship);
    },
    at(x, y) {
      return placed.find(box => x >= box.left && x <= box.right && y >= box.top && y <= box.bottom)?.id;
    },
  };
}
