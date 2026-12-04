import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

const BOOT_LOGS = [
  { t: 0.15, text: '> NAV COMPUTER: INITIALIZING DEEP SPACE ARRAY...' },
  { t: 0.55, text: '> SCANNING SECTOR 27-X: COORDINATES LOCKED' },
  { t: 1.0, text: '> WARP DRIVE: CHARGING — SPATIAL FOLD DETECTED' },
  { t: 1.45, text: '> HYPERDRIVE ENGAGED — PLOTTING JUMP VECTOR' },
  { t: 1.9, text: '> DESTINATION CONFIRMED: XPECTO STATION // ETA: NOW' },
];

export default function SpaceTimeIntro({ onDone }) {
  const canvasRef = useRef(null);
  const [bootLines, setBootLines] = useState([]);
  const [showTitle, setShowTitle] = useState(false);
  const [warpActive, setWarpActive] = useState(false);
  const finishedRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let animId = null;
    let isCancelled = false;

    THREE.ColorManagement.enabled = false;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      onDone?.();
      return;
    }
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x010208, 0.015);

    const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 0, 14);

    // --- 1. Star field (the stars stretch during warp) ---
    const STAR_COUNT = 3000;
    const sPositions = new Float32Array(STAR_COUNT * 3);
    const sVelocities = new Float32Array(STAR_COUNT);
    const sColors = new Float32Array(STAR_COUNT * 3);

    const c1 = new THREE.Color(0xaaddff);
    const c2 = new THREE.Color(0xffeedd);
    const c3 = new THREE.Color(0xddddff);

    for (let i = 0; i < STAR_COUNT; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const radius = 5 + Math.random() * 50;
      sPositions[i * 3] = Math.sin(phi) * Math.cos(theta) * radius;
      sPositions[i * 3 + 1] = Math.sin(phi) * Math.sin(theta) * radius;
      sPositions[i * 3 + 2] = Math.cos(phi) * radius;
      sVelocities[i] = 0.5 + Math.random() * 2.0;

      const pick = Math.random();
      const col = pick < 0.4 ? c1 : pick < 0.7 ? c2 : c3;
      sColors[i * 3] = col.r;
      sColors[i * 3 + 1] = col.g;
      sColors[i * 3 + 2] = col.b;
    }

    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(sPositions, 3));
    sGeo.setAttribute('color', new THREE.BufferAttribute(sColors, 3));

    const sMat = new THREE.PointsMaterial({
      size: 0.15,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const starPoints = new THREE.Points(sGeo, sMat);
    scene.add(starPoints);

    // --- 2. Warp tunnel (cylinder with streaks) ---
    const tunnelGeo = new THREE.CylinderGeometry(5, 5, 100, 48, 80, true);
    tunnelGeo.rotateX(Math.PI / 2);
    const tunnelMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uSpeed: { value: 0 },
        uAlpha: { value: 0 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform float uTime;
        uniform float uSpeed;
        uniform float uAlpha;
        void main() {
          float zOffset = vUv.y * 40.0 - uTime * uSpeed;
          float streak = pow(sin(vUv.x * 60.0 + sin(zOffset * 1.5)) * 0.5 + 0.5, 6.0);
          // Color gradient: blue core to cyan/white edges
          vec3 col = mix(vec3(0.1, 0.3, 1.0), vec3(0.4, 0.8, 1.0), streak);
          col = mix(col, vec3(1.0, 1.0, 1.0), step(0.9, streak));
          gl_FragColor = vec4(col * streak * uAlpha, streak * uAlpha * 0.7);
        }
      `
    });
    const tunnel = new THREE.Mesh(tunnelGeo, tunnelMat);
    tunnel.position.set(0, 0, -30);
    scene.add(tunnel);

    // --- 3. Central beacon (what we're jumping toward) ---
    const beaconGeo = new THREE.SphereGeometry(0.5, 32, 32);
    const beaconMat = new THREE.ShaderMaterial({
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      uniforms: { uTime: { value: 0 }, uIntensity: { value: 0 } },
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uIntensity;
        varying vec3 vNormal;
        void main() {
          float fresnel = pow(1.0 - abs(dot(vNormal, vec3(0.0, 0.0, 1.0))), 2.0);
          float pulse = 0.8 + 0.2 * sin(uTime * 4.0);
          vec3 col = mix(vec3(0.2, 0.5, 1.0), vec3(0.0, 1.0, 0.8), fresnel);
          float a = (fresnel * 2.0 + 0.5) * uIntensity * pulse;
          gl_FragColor = vec4(col * a, clamp(a, 0.0, 1.0));
        }
      `
    });
    const beacon = new THREE.Mesh(beaconGeo, beaconMat);
    scene.add(beacon);

    // --- 4. Concentric jump rings ---
    const jumpRings = [];
    for (let i = 0; i < 5; i++) {
      const rGeo = new THREE.TorusGeometry(1.5 + i * 0.8, 0.03, 8, 80);
      const rMat = new THREE.MeshBasicMaterial({
        color: 0x3399ff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending
      });
      const rMesh = new THREE.Mesh(rGeo, rMat);
      rMesh.position.z = -i * 3;
      scene.add(rMesh);
      jumpRings.push(rMesh);
    }

    // Animation variables
    const startTime = performance.now();
    let lastFrame = startTime;
    let shownLogs = 0;
    let titleShown = false;
    let warpOn = false;
    let elapsed = 0;
    const TOTAL_DURATION = 4.8;

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    const animate = () => {
      if (isCancelled) return;
      animId = requestAnimationFrame(animate);

      elapsed = (performance.now() - startTime) / 1000;
      const now = performance.now();
      const delta = (now - lastFrame) / 1000;
      lastFrame = now;

      // Trigger log lines
      while (shownLogs < BOOT_LOGS.length && elapsed >= BOOT_LOGS[shownLogs].t) {
        const text = BOOT_LOGS[shownLogs++].text;
        setBootLines(prev => (prev.includes(text) ? prev : [...prev, text]));
      }

      tunnelMat.uniforms.uTime.value = elapsed;
      beaconMat.uniforms.uTime.value = elapsed;

      // Phase 1: Star Scan & Beacon Lock (0 - 1.8s)
      if (elapsed < 1.8) {
        const p1 = Math.min(elapsed / 1.8, 1.0);
        beaconMat.uniforms.uIntensity.value = p1 * 1.5;
        beacon.scale.setScalar(0.5 + p1 * 0.5);
        camera.position.z = 14 - p1 * 1;

        // Jump rings pulse in
        jumpRings.forEach((r, i) => {
          const delay = i * 0.15;
          const t = Math.max(0, (elapsed - delay) / (1.8 - delay));
          r.material.opacity = Math.min(t * 0.6, 0.4);
          r.rotation.z = elapsed * (1 + i * 0.3);
          r.scale.setScalar(1 + Math.sin(elapsed * 3 + i) * 0.1);
        });

        // Slight shake buildup
        camera.position.x = (Math.random() - 0.5) * (p1 * 0.08);
        camera.position.y = (Math.random() - 0.5) * (p1 * 0.08);
      }
      // Phase 2: Hyperspace Jump (1.8 - 3.4s)
      else if (elapsed >= 1.8 && elapsed < 3.4) {
        const diveT = (elapsed - 1.8) / 1.6;
        const eased = diveT * diveT * diveT;

        beaconMat.uniforms.uIntensity.value = 2.0;
        tunnelMat.uniforms.uAlpha.value = Math.min(diveT * 2.0, 1.0);
        tunnelMat.uniforms.uSpeed.value = 15.0 + diveT * 50.0;

        // Camera rushes forward
        camera.position.x = 0;
        camera.position.y = 0;
        camera.position.z = 13 - eased * 42;
        camera.rotation.z = elapsed * 0.5;
        camera.fov = 65 + diveT * 40;
        camera.updateProjectionMatrix();

        // Stars stretch
        sMat.size = 0.15 + diveT * 0.6;

        // Jump rings fly past
        jumpRings.forEach((r, i) => {
          r.material.opacity = Math.max(0, 0.5 - diveT);
          r.scale.setScalar(1 + diveT * 5);
        });

        if ((diveT > 0.5) !== warpOn) {
          warpOn = diveT > 0.5;
          setWarpActive(warpOn);
        }
      }
      // Phase 3: Arrival (3.4 - 4.8s)
      else if (elapsed >= 3.4 && elapsed < TOTAL_DURATION) {
        if (!titleShown) { titleShown = true; setShowTitle(true); }
        tunnelMat.uniforms.uAlpha.value = Math.max(0, 1.0 - (elapsed - 3.4) / 1.4);
        camera.fov = 65;
        camera.rotation.z = 0;
        camera.position.set(0, 0, 10);
        camera.updateProjectionMatrix();
        sMat.size = 0.15;

        beaconMat.uniforms.uIntensity.value = Math.max(0, 2.0 - (elapsed - 3.4) * 2);

        jumpRings.forEach(r => { r.material.opacity = 0; });
      }
      // Finished
      else if (elapsed >= TOTAL_DURATION && !finishedRef.current) {
        finishedRef.current = true;
        if (onDone) onDone();
      }

      // Rotate star field gently
      starPoints.rotation.z += delta * 0.05;

      // Push stars toward camera during warp
      const pos = starPoints.geometry.attributes.position.array;
      for (let i = 0; i < STAR_COUNT; i++) {
        const idx = i * 3;
        const speed = elapsed > 1.8 ? sVelocities[i] * 2.0 : 0.05;
        pos[idx + 2] += speed;
        if (pos[idx + 2] > 20) {
          pos[idx + 2] = -50;
        }
      }
      starPoints.geometry.attributes.position.needsUpdate = true;

      renderer.render(scene, camera);
    };

    animate();

    const cleanup = () => {
      isCancelled = true;
      if (animId) cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      scene.traverse(o => { o.geometry?.dispose(); [].concat(o.material || []).forEach(m => m.dispose()); });
      renderer.dispose();
      scene.clear();
    };

    return cleanup;
  }, [onDone]);

  return (
    <div className={`st-intro ${warpActive ? 'warp-flash' : ''}`}>
      <canvas ref={canvasRef} />
      <div className="st-scanlines" />

      {/* Mission computer boot log */}
      <div className="st-boot" aria-live="polite">
        {bootLines.map((line, idx) => (
          <div key={idx}>{line}</div>
        ))}
      </div>

      {/* Arrival Title */}
      <div className={`st-title ${showTitle ? 'show' : ''}`}>
        <h1 className="glitch-text" data-text="XPECTO'27">XPECTO'27</h1>
        <p>TECHFEST OF IIT MANDI</p>
        <span style={{
          marginTop: '1.2rem',
          fontSize: '0.85rem',
          fontFamily: 'Courier New, monospace',
          color: '#00ccff',
          letterSpacing: '0.2em'
        }}>
          [ DESTINATION REACHED // MISSION ACTIVE ]
        </span>
      </div>
    </div>
  );
}
