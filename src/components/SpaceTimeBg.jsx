import { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * SpaceTimeBg — Per-page procedural 3D cosmic backgrounds.
 * Deep-space exploration theme: nebulae, starfields, planets, asteroids, orbital HUD.
 * Page modes: 'home' | 'events' | 'workshops' | 'sponsors' | 'team' | 'about'
 */
export default function SpaceTimeBg({ page = 'home', dim = false }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({ page, dim });
  stateRef.current = { page, dim };
  const buildSceneRef = useRef(null);
  const rendererRef = useRef(null);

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
      return;
    }
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = dim ? 0.6 : 1.0;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x020412, 0.012);

    const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 0, 15);

    // Mouse parallax
    let mouseX = 0, mouseY = 0, targetMouseX = 0, targetMouseY = 0;
    const handlePointerMove = (e) => {
      targetMouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      targetMouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    const pageGroup = new THREE.Group();
    scene.add(pageGroup);

    // ---- Shared: deep starfield (always present) ----
    const starCount = 2200;
    const starPos = new Float32Array(starCount * 3);
    const starSizes = new Float32Array(starCount);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 80;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 80;
      starPos[i * 3 + 2] = (Math.random() - 0.5) * 80;
      starSizes[i] = 0.5 + Math.random() * 1.5;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('size', new THREE.BufferAttribute(starSizes, 1));
    const starMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
      vertexShader: `
        attribute float size;
        varying float vSize;
        void main() {
          vSize = size;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = size * (200.0 / -mv.z);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying float vSize;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float glow = smoothstep(0.5, 0.0, d);
          float twinkle = 0.7 + 0.3 * sin(uTime * (2.0 + vSize * 3.0) + vSize * 100.0);
          vec3 col = mix(vec3(0.7, 0.85, 1.0), vec3(1.0, 0.95, 0.8), vSize / 2.0);
          gl_FragColor = vec4(col * glow * twinkle, glow * 0.9 * twinkle);
        }
      `
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // Dynamic builder depending on page
    const buildSceneForPage = (mode) => {
      while (pageGroup.children.length > 0) {
        const obj = pageGroup.children[0];
        pageGroup.remove(obj);
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
          else obj.material.dispose();
        }
      }

      // --- 1. HOME / ABOUT: RINGED PLANET + NEBULA ---
      if (mode === 'home' || mode === 'about') {
        camera.position.set(0, 0, 18);

        // Planet core
        const planetGeo = new THREE.SphereGeometry(2.5, 48, 48);
        const planetMat = new THREE.ShaderMaterial({
          uniforms: { uTime: { value: 0 } },
          vertexShader: `
            varying vec3 vNormal;
            varying vec3 vPos;
            void main() {
              vNormal = normalize(normalMatrix * normal);
              vPos = position;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `,
          fragmentShader: `
            uniform float uTime;
            varying vec3 vNormal;
            varying vec3 vPos;
            void main() {
              float fresnel = pow(1.0 - max(dot(vNormal, vec3(0.0, 0.0, 1.0)), 0.0), 3.0);
              // Surface pattern
              float noise = sin(vPos.x * 4.0 + uTime * 0.3) * cos(vPos.y * 3.0 + uTime * 0.2) * sin(vPos.z * 5.0);
              vec3 surface = mix(vec3(0.02, 0.04, 0.12), vec3(0.05, 0.12, 0.25), noise * 0.5 + 0.5);
              // Atmospheric bands
              float bands = sin(vPos.y * 8.0 + uTime * 0.1) * 0.5 + 0.5;
              surface = mix(surface, vec3(0.0, 0.3, 0.5), bands * 0.3);
              // Rim glow
              vec3 rim = mix(vec3(0.0, 0.6, 1.0), vec3(0.0, 1.0, 0.6), fresnel);
              vec3 col = surface + rim * fresnel * 1.5;
              gl_FragColor = vec4(col, 1.0);
            }
          `
        });
        const planet = new THREE.Mesh(planetGeo, planetMat);
        planet.position.set(5, -1, -8);
        planet.name = 'planet';
        pageGroup.add(planet);

        // Planet ring
        const ringGeo = new THREE.RingGeometry(3.2, 5.5, 128);
        const ringMat = new THREE.ShaderMaterial({
          transparent: true,
          side: THREE.DoubleSide,
          depthWrite: false,
          uniforms: { uTime: { value: 0 } },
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
            void main() {
              float r = length(vUv - 0.5) * 2.0;
              float ring = smoothstep(0.0, 0.1, r) * smoothstep(1.0, 0.8, r);
              float bands = sin(r * 60.0 + uTime * 2.0) * 0.5 + 0.5;
              float sparkle = sin(vUv.x * 200.0 + uTime * 5.0) * 0.5 + 0.5;
              vec3 col = mix(vec3(0.2, 0.5, 0.8), vec3(0.0, 0.8, 0.6), bands);
              col += vec3(1.0) * sparkle * 0.1;
              gl_FragColor = vec4(col * ring, ring * (0.3 + bands * 0.2));
            }
          `
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.copy(planet.position);
        ring.rotation.x = -0.6;
        ring.rotation.y = 0.3;
        ring.name = 'planetRing';
        pageGroup.add(ring);

        // Atmospheric glow sprite
        const glowGeo = new THREE.SphereGeometry(3.0, 32, 32);
        const glowMat = new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.BackSide,
          vertexShader: `
            varying vec3 vNormal;
            void main() {
              vNormal = normalize(normalMatrix * normal);
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `,
          fragmentShader: `
            varying vec3 vNormal;
            void main() {
              float intensity = pow(0.65 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.5);
              vec3 col = vec3(0.1, 0.5, 1.0) * intensity;
              gl_FragColor = vec4(col, intensity * 0.6);
            }
          `
        });
        const glow = new THREE.Mesh(glowGeo, glowMat);
        glow.position.copy(planet.position);
        pageGroup.add(glow);

        // Nebula cloud particles
        const nebulaCount = 600;
        const nebulaPos = new Float32Array(nebulaCount * 3);
        const nebulaColors = new Float32Array(nebulaCount * 3);
        for (let i = 0; i < nebulaCount; i++) {
          nebulaPos[i * 3] = (Math.random() - 0.5) * 50;
          nebulaPos[i * 3 + 1] = (Math.random() - 0.5) * 30;
          nebulaPos[i * 3 + 2] = -15 - Math.random() * 30;
          const t = Math.random();
          nebulaColors[i * 3] = t < 0.33 ? 0.1 : t < 0.66 ? 0.4 : 0.05;
          nebulaColors[i * 3 + 1] = t < 0.33 ? 0.2 : t < 0.66 ? 0.1 : 0.3;
          nebulaColors[i * 3 + 2] = t < 0.33 ? 0.6 : t < 0.66 ? 0.5 : 0.2;
        }
        const nebulaGeo = new THREE.BufferGeometry();
        nebulaGeo.setAttribute('position', new THREE.BufferAttribute(nebulaPos, 3));
        nebulaGeo.setAttribute('color', new THREE.BufferAttribute(nebulaColors, 3));
        const nebulaMat = new THREE.PointsMaterial({
          size: 2.5,
          vertexColors: true,
          transparent: true,
          opacity: 0.3,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        pageGroup.add(new THREE.Points(nebulaGeo, nebulaMat));

        // Orbital paths (thin torus rings)
        for (let i = 0; i < 3; i++) {
          const orbitGeo = new THREE.TorusGeometry(8 + i * 4, 0.02, 8, 200);
          const orbitMat = new THREE.MeshBasicMaterial({
            color: 0x1a6bff,
            transparent: true,
            opacity: 0.08 + i * 0.03,
            blending: THREE.AdditiveBlending
          });
          const orbit = new THREE.Mesh(orbitGeo, orbitMat);
          orbit.rotation.x = Math.PI / 2 + (i - 1) * 0.15;
          orbit.position.copy(planet.position);
          pageGroup.add(orbit);
        }
      }

      // --- 2. EVENTS: ASTEROID FIELD + HOLOGRAPHIC MARKERS ---
      else if (mode === 'events') {
        camera.position.set(0, 3, 14);
        camera.lookAt(0, 0, 0);

        // Asteroids
        const asteroidGeo = new THREE.IcosahedronGeometry(0.4, 1);
        const asteroidMat = new THREE.MeshBasicMaterial({
          color: 0x556677,
          wireframe: true,
          transparent: true,
          opacity: 0.5
        });
        for (let i = 0; i < 50; i++) {
          const asteroid = new THREE.Mesh(asteroidGeo, asteroidMat.clone());
          asteroid.position.set(
            (Math.random() - 0.5) * 30,
            (Math.random() - 0.5) * 20,
            (Math.random() - 0.5) * 25
          );
          const s = 0.3 + Math.random() * 1.5;
          asteroid.scale.set(s, s * (0.6 + Math.random() * 0.4), s * (0.6 + Math.random() * 0.4));
          asteroid.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
          asteroid.userData = {
            rotSpeed: new THREE.Vector3(
              (Math.random() - 0.5) * 0.01,
              (Math.random() - 0.5) * 0.01,
              (Math.random() - 0.5) * 0.01
            ),
            drift: new THREE.Vector3(
              (Math.random() - 0.5) * 0.005,
              (Math.random() - 0.5) * 0.003,
              (Math.random() - 0.5) * 0.005
            )
          };
          pageGroup.add(asteroid);
        }

        // Holographic grid floor
        const gridGeo = new THREE.PlaneGeometry(60, 60, 50, 50);
        gridGeo.rotateX(-Math.PI / 2);
        const gridMat = new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          uniforms: { uTime: { value: 0 } },
          vertexShader: `
            varying vec3 vPos;
            void main() {
              vPos = position;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `,
          fragmentShader: `
            varying vec3 vPos;
            uniform float uTime;
            void main() {
              vec2 coord = vPos.xz * 0.3;
              coord.y += uTime * 0.8;
              vec2 grid = abs(fract(coord - 0.5) - 0.5) / fwidth(coord);
              float line = 1.0 - min(min(grid.x, grid.y), 1.0);
              float dist = length(vPos.xz);
              float fade = exp(-dist * 0.04);
              // Radar pulse
              float pulse = exp(-pow(mod(dist - uTime * 8.0, 30.0) - 1.0, 2.0) * 2.0);
              vec3 col = mix(vec3(0.0, 0.4, 0.8), vec3(0.0, 0.8, 1.0), pulse);
              gl_FragColor = vec4(col * (line + pulse * 0.5) * fade, (line + pulse * 0.3) * fade * 0.5);
            }
          `
        });
        const grid = new THREE.Mesh(gridGeo, gridMat);
        grid.position.y = -5;
        grid.name = 'eventsGrid';
        pageGroup.add(grid);
      }

      // --- 3. WORKSHOPS: SPACE STATION STRUCTURE ---
      else if (mode === 'workshops') {
        camera.position.set(0, 0, 15);

        // Station framework - interconnected geometric shapes
        const frameGeo = new THREE.OctahedronGeometry(3, 0);
        const frameMat = new THREE.MeshBasicMaterial({
          color: 0x00aaff,
          wireframe: true,
          transparent: true,
          opacity: 0.25
        });
        const station = new THREE.Mesh(frameGeo, frameMat);
        station.name = 'station';
        pageGroup.add(station);

        // Solar panels (flat planes at angles)
        for (let i = 0; i < 4; i++) {
          const panelGeo = new THREE.PlaneGeometry(4, 1.2);
          const panelMat = new THREE.MeshBasicMaterial({
            color: 0x0066cc,
            wireframe: true,
            transparent: true,
            opacity: 0.3,
            side: THREE.DoubleSide
          });
          const panel = new THREE.Mesh(panelGeo, panelMat);
          const angle = (i / 4) * Math.PI * 2;
          panel.position.set(Math.cos(angle) * 4.5, 0, Math.sin(angle) * 4.5);
          panel.lookAt(0, 0, 0);
          panel.name = `panel_${i}`;
          pageGroup.add(panel);
        }

        // Data stream particles flowing along station
        const streamCount = 800;
        const streamPos = new Float32Array(streamCount * 3);
        const streamSpeeds = new Float32Array(streamCount);
        for (let i = 0; i < streamCount; i++) {
          const a = Math.random() * Math.PI * 2;
          const r = 1 + Math.random() * 6;
          streamPos[i * 3] = Math.cos(a) * r;
          streamPos[i * 3 + 1] = (Math.random() - 0.5) * 10;
          streamPos[i * 3 + 2] = Math.sin(a) * r;
          streamSpeeds[i] = 0.02 + Math.random() * 0.06;
        }
        const streamGeo = new THREE.BufferGeometry();
        streamGeo.setAttribute('position', new THREE.BufferAttribute(streamPos, 3));
        const streamMat = new THREE.PointsMaterial({
          color: 0x00ccff,
          size: 0.1,
          transparent: true,
          opacity: 0.6,
          blending: THREE.AdditiveBlending
        });
        const stream = new THREE.Points(streamGeo, streamMat);
        stream.userData = { speeds: streamSpeeds };
        stream.name = 'dataStream';
        pageGroup.add(stream);
      }

      // --- 4. SPONSORS: GEOMETRIC ORBITAL HUB (matches workshops theme) ---
      else if (mode === 'sponsors') {
        camera.position.set(0, 0, 15);

        // Constellation framework - geodesic icosahedron hub
        const frameGeo = new THREE.IcosahedronGeometry(3.2, 0);
        const frameMat = new THREE.MeshBasicMaterial({
          color: 0x00aaff,
          wireframe: true,
          transparent: true,
          opacity: 0.25
        });
        const hub = new THREE.Mesh(frameGeo, frameMat);
        hub.name = 'sponsorHub';
        pageGroup.add(hub);

        // Navigational rings
        for (let i = 0; i < 3; i++) {
          const ringGeo = new THREE.TorusGeometry(5 + i * 1.8, 0.03, 8, 80);
          const ringMat = new THREE.MeshBasicMaterial({
            color: i % 2 === 0 ? 0x00ccff : 0x0088ff,
            transparent: true,
            opacity: 0.35,
            wireframe: true,
            blending: THREE.AdditiveBlending
          });
          const ring = new THREE.Mesh(ringGeo, ringMat);
          ring.rotation.set(0.4 * i, 0.6 * i, 0.2 * i);
          ring.name = `sponsorRing_${i}`;
          pageGroup.add(ring);
        }

        // Streaming particles
        const streamCount = 800;
        const streamPos = new Float32Array(streamCount * 3);
        const streamSpeeds = new Float32Array(streamCount);
        for (let i = 0; i < streamCount; i++) {
          const a = Math.random() * Math.PI * 2;
          const r = 1 + Math.random() * 6;
          streamPos[i * 3] = Math.cos(a) * r;
          streamPos[i * 3 + 1] = (Math.random() - 0.5) * 10;
          streamPos[i * 3 + 2] = Math.sin(a) * r;
          streamSpeeds[i] = 0.02 + Math.random() * 0.06;
        }
        const streamGeo = new THREE.BufferGeometry();
        streamGeo.setAttribute('position', new THREE.BufferAttribute(streamPos, 3));
        const streamMat = new THREE.PointsMaterial({
          color: 0x00ccff,
          size: 0.1,
          transparent: true,
          opacity: 0.6,
          blending: THREE.AdditiveBlending
        });
        const stream = new THREE.Points(streamGeo, streamMat);
        stream.userData = { speeds: streamSpeeds };
        stream.name = 'sponsorStream';
        pageGroup.add(stream);
      }

      // --- 5. TEAM: PLANETARY SURFACE + AURORA ---
      else if (mode === 'team') {
        camera.position.set(0, 4, 13);
        camera.lookAt(0, 0, 0);

        // Low-poly terrain
        const terrGeo = new THREE.PlaneGeometry(40, 40, 40, 40);
        terrGeo.rotateX(-Math.PI / 2.2);
        const posAttr = terrGeo.attributes.position;
        for (let i = 0; i < posAttr.count; i++) {
          const x = posAttr.getX(i);
          const z = posAttr.getZ(i);
          const h = Math.sin(x * 0.3) * Math.cos(z * 0.4) * 1.5
                  + Math.sin(x * 0.7 + 1) * Math.cos(z * 0.5 + 2) * 0.8;
          posAttr.setY(i, posAttr.getY(i) + h);
        }
        terrGeo.computeVertexNormals();
        const terrMat = new THREE.MeshBasicMaterial({
          color: 0x1a3355,
          wireframe: true,
          transparent: true,
          opacity: 0.35
        });
        const terrain = new THREE.Mesh(terrGeo, terrMat);
        terrain.position.y = -3;
        terrain.name = 'terrain';
        pageGroup.add(terrain);

        // Aurora curtain
        const auroraGeo = new THREE.PlaneGeometry(30, 8, 60, 20);
        const auroraMat = new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          uniforms: { uTime: { value: 0 } },
          vertexShader: `
            varying vec2 vUv;
            uniform float uTime;
            void main() {
              vUv = uv;
              vec3 pos = position;
              pos.z += sin(pos.x * 0.5 + uTime) * cos(pos.y * 0.3 + uTime * 0.5) * 1.5;
              pos.x += sin(uTime * 0.3 + pos.y * 0.4) * 0.8;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
            }
          `,
          fragmentShader: `
            varying vec2 vUv;
            uniform float uTime;
            void main() {
              float wave = sin(vUv.x * 12.0 + uTime * 2.0) * 0.5 + 0.5;
              float fade = smoothstep(0.0, 0.3, vUv.y) * smoothstep(1.0, 0.5, vUv.y);
              vec3 col = mix(vec3(0.0, 0.8, 0.4), vec3(0.0, 0.4, 1.0), vUv.x);
              col = mix(col, vec3(0.5, 0.0, 0.8), wave * 0.3);
              gl_FragColor = vec4(col * fade * wave, fade * wave * 0.25);
            }
          `
        });
        const aurora = new THREE.Mesh(auroraGeo, auroraMat);
        aurora.position.set(0, 5, -8);
        aurora.name = 'aurora';
        pageGroup.add(aurora);
      }

      // --- 6. DEFAULT (profile, auth, etc): DEEP NEBULA ---
      else {
        camera.position.set(0, 0, 16);

        // Slow-drifting nebula cloud
        const cloudCount = 1000;
        const cloudPos = new Float32Array(cloudCount * 3);
        const cloudColors = new Float32Array(cloudCount * 3);
        for (let i = 0; i < cloudCount; i++) {
          cloudPos[i * 3] = (Math.random() - 0.5) * 40;
          cloudPos[i * 3 + 1] = (Math.random() - 0.5) * 30;
          cloudPos[i * 3 + 2] = (Math.random() - 0.5) * 40;
          const t = Math.random();
          cloudColors[i * 3] = t < 0.5 ? 0.1 + t * 0.3 : 0.3;
          cloudColors[i * 3 + 1] = t < 0.5 ? 0.1 : 0.2 + t * 0.2;
          cloudColors[i * 3 + 2] = 0.3 + t * 0.3;
        }
        const cloudGeo = new THREE.BufferGeometry();
        cloudGeo.setAttribute('position', new THREE.BufferAttribute(cloudPos, 3));
        cloudGeo.setAttribute('color', new THREE.BufferAttribute(cloudColors, 3));
        const cloudMat = new THREE.PointsMaterial({
          size: 1.8,
          vertexColors: true,
          transparent: true,
          opacity: 0.3,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        const cloud = new THREE.Points(cloudGeo, cloudMat);
        cloud.name = 'nebulaCloud';
        pageGroup.add(cloud);
      }
    };

    buildSceneForPage(page);

    // Animation Loop
    const t0 = performance.now();

    const animate = () => {
      if (isCancelled) return;
      animId = requestAnimationFrame(animate);

      const t = (performance.now() - t0) / 1000;
      const currentMode = stateRef.current.page;

      starMat.uniforms.uTime.value = t;

      // Parallax
      mouseX += (targetMouseX - mouseX) * 0.03;
      mouseY += (targetMouseY - mouseY) * 0.03;

      // Gentle camera sway
      camera.position.x = mouseX * 2.0 + Math.sin(t * 0.15) * 0.3;
      camera.position.y = mouseY * 1.5 + Math.cos(t * 0.12) * 0.2 +
        (currentMode === 'events' ? 3 : currentMode === 'team' ? 4 : 0);
      camera.lookAt(0, currentMode === 'team' ? 0 : 0, 0);

      // Slow star rotation
      stars.rotation.y = t * 0.005 + mouseX * 0.1;
      stars.rotation.x = mouseY * 0.05;

      // Page-specific updates
      if (currentMode === 'home' || currentMode === 'about') {
        const planet = pageGroup.getObjectByName('planet');
        if (planet) {
          planet.rotation.y = t * 0.08;
          planet.material.uniforms.uTime.value = t;
        }
        const ring = pageGroup.getObjectByName('planetRing');
        if (ring) {
          ring.rotation.z = t * 0.02;
          ring.material.uniforms.uTime.value = t;
        }
      } else if (currentMode === 'events') {
        const grid = pageGroup.getObjectByName('eventsGrid');
        if (grid) grid.material.uniforms.uTime.value = t;
        // Rotate asteroids
        pageGroup.children.forEach(c => {
          if (c.userData && c.userData.rotSpeed) {
            c.rotation.x += c.userData.rotSpeed.x;
            c.rotation.y += c.userData.rotSpeed.y;
            c.rotation.z += c.userData.rotSpeed.z;
            c.position.add(c.userData.drift);
            // Wrap around
            if (Math.abs(c.position.x) > 20) c.userData.drift.x *= -1;
            if (Math.abs(c.position.y) > 15) c.userData.drift.y *= -1;
          }
        });
      } else if (currentMode === 'workshops') {
        const station = pageGroup.getObjectByName('station');
        if (station) {
          station.rotation.y = t * 0.1;
          station.rotation.x = Math.sin(t * 0.05) * 0.1;
        }
        pageGroup.children.forEach(c => {
          if (c.name.startsWith('panel_')) {
            c.rotation.z = Math.sin(t * 0.3 + parseInt(c.name.split('_')[1])) * 0.1;
          }
        });
        const stream = pageGroup.getObjectByName('dataStream');
        if (stream) {
          const pos = stream.geometry.attributes.position.array;
          const speeds = stream.userData.speeds;
          for (let i = 0; i < speeds.length; i++) {
            pos[i * 3 + 1] += speeds[i];
            if (pos[i * 3 + 1] > 5) pos[i * 3 + 1] = -5;
          }
          stream.geometry.attributes.position.needsUpdate = true;
        }
      } else if (currentMode === 'sponsors') {
        const hub = pageGroup.getObjectByName('sponsorHub');
        if (hub) {
          hub.rotation.y = t * 0.08;
          hub.rotation.x = Math.sin(t * 0.05) * 0.1;
        }
        pageGroup.children.forEach(c => {
          if (c.name.startsWith('sponsorRing_')) {
            c.rotation.z += 0.005;
            c.rotation.x += 0.003;
          }
        });
        const stream = pageGroup.getObjectByName('sponsorStream');
        if (stream) {
          const pos = stream.geometry.attributes.position.array;
          const speeds = stream.userData.speeds;
          for (let i = 0; i < speeds.length; i++) {
            pos[i * 3 + 1] += speeds[i];
            if (pos[i * 3 + 1] > 5) pos[i * 3 + 1] = -5;
          }
          stream.geometry.attributes.position.needsUpdate = true;
        }
      } else if (currentMode === 'team') {
        const aurora = pageGroup.getObjectByName('aurora');
        if (aurora) aurora.material.uniforms.uTime.value = t;
      } else {
        const cloud = pageGroup.getObjectByName('nebulaCloud');
        if (cloud) {
          cloud.rotation.y = t * 0.01;
          cloud.rotation.x = Math.sin(t * 0.05) * 0.02;
        }
      }

      renderer.render(scene, camera);
    };

    buildSceneRef.current = buildSceneForPage;
    rendererRef.current = renderer;
    buildSceneForPage(stateRef.current.page);

    animate();

    const cleanup = () => {
      isCancelled = true;
      if (animId) cancelAnimationFrame(animId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);
      scene.traverse(o => { o.geometry?.dispose(); [].concat(o.material || []).forEach(m => m.dispose()); });
      renderer.dispose();
      scene.clear();
      buildSceneRef.current = null;
      rendererRef.current = null;
    };

    return cleanup;
  }, []);

  // Fast swap of page meshes when route changes without destroying WebGL context
  useEffect(() => {
    if (rendererRef.current) {
      rendererRef.current.toneMappingExposure = dim ? 0.6 : 1.0;
    }
    if (buildSceneRef.current) {
      buildSceneRef.current(page);
    }
  }, [page, dim]);

  return (
    <div className="st-bg" aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}
