import * as THREE from 'three';

const smooth = THREE.MathUtils.smoothstep;
const localRight = new THREE.Vector3(1, 0, 0);

// Lay the receiving platform tangent to the side of the destination the pilot reaches.
export function createLanding(scene, ship, camera, target, hullClearance, reducedMotion) {
  const normal = ship.position.clone().sub(target.center).normalize();
  const right = localRight.clone().applyQuaternion(ship.quaternion).projectOnPlane(normal);
  if (right.lengthSq() < .0001) {
    right.set(0, Math.abs(normal.y) < .9 ? 1 : 0, Math.abs(normal.y) < .9 ? 0 : 1).cross(normal);
  }
  right.normalize();
  const back = new THREE.Vector3().crossVectors(right, normal);
  const pad = new THREE.Group();
  pad.name = 'Arrival deck';
  pad.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, normal, back));
  pad.position.copy(target.center).addScaledVector(normal, target.radius + 1.25);
  scene.add(pad);

  const deck = new THREE.Mesh(new THREE.CylinderGeometry(3.65, 3.1, .55, 12),
    new THREE.MeshStandardMaterial({color:0x3b4c60, roughness:.66, metalness:.28}));
  deck.position.y = -.275;
  pad.add(deck);
  const guide = new THREE.MeshBasicMaterial({color:target.destination.color});
  function ring(inner, outer, material) {
    const mesh = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 72), material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = .018;
    pad.add(mesh);
    return mesh;
  }
  ring(3.2, 3.28, guide);
  ring(2.65, 2.68, guide);
  const lamps = new THREE.InstancedMesh(new THREE.BoxGeometry(.13, .045, .35), guide, 12);
  const mark = new THREE.Object3D();
  for (let i = 0; i < lamps.count; i++) {
    const angle = i * Math.PI / 6;
    mark.position.set(3.42 * Math.sin(angle), .025, 3.42 * Math.cos(angle));
    mark.rotation.y = angle;
    mark.updateMatrix();
    lamps.setMatrixAt(i, mark.matrix);
  }
  pad.add(lamps);
  const contact = new THREE.Mesh(new THREE.CircleGeometry(1, 40),
    new THREE.MeshBasicMaterial({color:0x070a12, transparent:true, opacity:0, depthWrite:false}));
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = .012;
  pad.add(contact);

  const start = ship.position.clone(), startAttitude = ship.quaternion.clone();
  const touchdown = pad.position.clone().addScaledVector(normal, hullClearance);
  const startCamera = camera.position.clone(), startView = camera.quaternion.clone();
  const shot = new THREE.PerspectiveCamera();
  const offset = right.clone().multiplyScalar(5.6).addScaledVector(normal, 4.3).addScaledVector(back, 7.8);
  shot.up.copy(normal);

  let seconds = reducedMotion ? 1.85 : 0;
  return {
    pad,
    advance(dt) {
      seconds += Math.min(dt, .25);
      const descent = smooth(seconds, 0, 1.85);
      ship.position.lerpVectors(start, touchdown, descent);
      ship.quaternion.slerpQuaternions(startAttitude, pad.quaternion, smooth(seconds, 0, 1.35));
      const framing = smooth(seconds, 0, 1.25);
      shot.position.copy(ship.position).addScaledVector(offset, Math.max(1, .86 / camera.aspect));
      shot.lookAt(ship.position);
      camera.position.lerpVectors(startCamera, shot.position, framing);
      camera.quaternion.slerpQuaternions(startView, shot.quaternion, framing);
      contact.material.opacity = .42 * descent;
      contact.scale.set(1.5 + .8 * (1 - descent), 1.85 + .8 * (1 - descent), 1);
      return { descent, landed:seconds >= 1.85, fade:smooth(seconds, 2.55, 2.95), finished:seconds >= 2.95 };
    },
  };
}
