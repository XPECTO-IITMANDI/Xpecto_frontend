import * as THREE from 'three';
import { loadUfo } from './ufo';
import { disposeScene } from './disposeScene';

// The wrapper flies the same path with either renderer. This small canvas only
// lights and turns the model, so loading WebGL midway never restarts the flyby.
export function mountIntroFlight(canvas, { startedAt, durationMs }) {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const elapsed = () => performance.now() - startedAt;
  if (!canvas || motion.matches || elapsed() >= durationMs) return () => {};

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({canvas, alpha:true, antialias:true, powerPreference:'low-power'});
  } catch {
    return () => {};
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0, 0);
  const controller = new AbortController();
  const scene = new THREE.Scene();
  const ship = new THREE.Group();
  const key = new THREE.DirectionalLight(0xffffff, 2.8);
  key.position.set(-3, 4, 3);
  const rim = new THREE.DirectionalLight(0xffffff, 3.1);
  rim.position.set(3, 1, -2);
  scene.add(ship, key, rim, new THREE.HemisphereLight(0xe4e4e4, 0x505050, 1.25));

  const camera = new THREE.OrthographicCamera(-1, 1, .69, -.69, .1, 10);
  camera.position.z = 4;
  function resize() {
    const width = Math.max(canvas.clientWidth, 1), height = Math.max(canvas.clientHeight, 1);
    camera.top = height / width;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  let frame = 0, stopped = false;
  function stop() {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frame);
    controller.abort();
    observer.disconnect();
    motion.removeEventListener('change', stop);
    canvas.removeEventListener('webglcontextlost', stop);
    delete canvas.dataset.ready;
    disposeScene(scene);
    renderer.dispose();
    renderer.forceContextLoss();
  }
  motion.addEventListener('change', stop);
  canvas.addEventListener('webglcontextlost', stop);
  function draw() {
    if (stopped) return;
    const t = Math.min(elapsed() / durationMs, 1);
    ship.rotation.set(.32 + .12 * Math.sin(t * 2 * Math.PI), t * Math.PI * 2.4, 0, 'ZXY');
    renderer.render(scene, camera);
    canvas.dataset.ready = 'true';
    if (t < 1) frame = requestAnimationFrame(draw);
  }

  loadUfo({signal:controller.signal}).then(model => {
    if (stopped || elapsed() >= durationMs) {
      disposeScene(model);
      stop();
      return;
    }
    const bounds = new THREE.Box3().setFromObject(model);
    const size = bounds.getSize(new THREE.Vector3());
    const scale = 1.82 / Math.max(size.x, size.y, size.z);
    model.scale.multiplyScalar(scale);
    model.position.sub(bounds.getCenter(new THREE.Vector3()).multiplyScalar(scale));
    ship.add(model);
    draw();
  }).catch(stop);
  return stop;
}
