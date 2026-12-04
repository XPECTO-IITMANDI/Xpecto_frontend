import * as THREE from 'three';

const TAU = Math.PI * 2;
const DETAIL = {
  low: { stars: 700, debris: 24, detail: 0 },
  medium: { stars: 1550, debris: 52, detail: 1 },
  high: { stars: 2600, debris: 88, detail: 2 },
};

function randomSequence(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function basic(color) {
  return new THREE.MeshBasicMaterial({ color });
}

function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const result = new THREE.Mesh(geometry, material);
  result.position.set(x, y, z);
  parent.add(result);
  return result;
}

function instances(parent, geometry, material, count, transform) {
  const result = new THREE.InstancedMesh(geometry, material, count);
  const item = new THREE.Object3D();
  for (let index = 0; index < count; index++) {
    item.position.set(0, 0, 0);
    item.rotation.set(0, 0, 0);
    item.scale.setScalar(1);
    transform(item, index);
    item.updateMatrix();
    result.setMatrixAt(index, item.matrix);
  }
  result.computeBoundingSphere();
  parent.add(result);
  return result;
}

const solidVertex = `
  varying vec3 vSurface;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.);
    vSurface = position;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vView = cameraPosition - world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

// Direction-space noise wraps across the longitude seam and stays fixed to the crust.
const terrainFragment = `
  uniform vec3 uColor;
  uniform float uSeed;
  uniform float uDetail;
  uniform float uFracture;
  varying vec3 vSurface;
  varying vec3 vNormal;
  varying vec3 vView;
  float hash(vec3 p) {
    p = fract(p * .1031);
    p += dot(p, p.yxz + 31.32);
    return fract((p.x + p.y) * p.z);
  }
  float noise3(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(mix(mix(hash(i), hash(i+vec3(1,0,0)), f.x),
                   mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x), f.y),
               mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),
                   mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x), f.y), f.z);
  }
  void main() {
    vec3 p = normalize(vSurface);
    vec3 n = normalize(vNormal);
    float macro = noise3(p * 3.5 + uSeed);
    float erosion = noise3(p * 13. + macro * 2. + uSeed);
    float rock = macro * .58 + erosion * .42;
    if (uDetail > .5) rock += (noise3(p * 53. + erosion) - .5) * .17;
    float ridges = smoothstep(.68, .97, 1. - abs(fract(rock * 4.8) * 2. - 1.));
    vec3 substrate = mix(vec3(.022,.028,.051), uColor * .59 + vec3(.035), smoothstep(.22, .74, rock));
    substrate += ridges * vec3(.07,.067,.071);
    float sunlight = dot(n, normalize(vec3(-.67,.54,.55)));
    float day = smoothstep(-.19,.83,sunlight);
    float rim = pow(1. - max(dot(n, normalize(vView)), 0.), 3.2);
    float fissure = 1. - smoothstep(.004,.022,abs(p.y + (macro-.5)*.27));
    vec3 lit = substrate * (.18 + 1.55*day) + rim * (.09 + .94*day) * (uColor+.075);
    lit += uColor * uFracture * fissure * (1.15 + erosion*.9);
    gl_FragColor = vec4(lit, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function planet(group, dest, index, state) {
  const fractured = dest.kind === 'fracture';
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(dest.color) },
      uSeed: { value: index * 13.879 + 0.77 },
      uDetail: state.detail,
      uFracture: { value: fractured ? 1 : 0 },
    },
    vertexShader: solidVertex,
    fragmentShader: terrainFragment,
  });
  const surface = new THREE.Group();
  surface.rotation.z = fractured ? -.42 : -.08 - index * .09;
  group.add(surface);
  const lod = new THREE.LOD();
  for (const [segments, distance] of [[48, 0], [24, dest.radius * 12], [12, dest.radius * 27]]) {
    const level = new THREE.Group();
    if (fractured) {
      for (const sign of [-1, 1]) {
        const hemisphere = new THREE.SphereGeometry(1, segments, segments / 4, 0, TAU, sign > 0 ? 0 : Math.PI / 2, Math.PI / 2);
        const piece = mesh(level, hemisphere, material, sign * .021, sign * .037, 0);
        piece.rotation.z = sign * .018;
        const interior = mesh(level, new THREE.CircleGeometry(.997, segments), state.core, sign*.021, sign*.037, 0);
        interior.rotation.x = sign * Math.PI / 2;
      }
    } else {
      mesh(level, new THREE.SphereGeometry(1, segments, segments / 2), material);
    }
    lod.addLevel(level, distance, .08);
  }
  surface.add(lod);
  state.rotating.push({ object: surface, speed: .012 + index * .0017 });
  if (fractured || dest.kind === 'belt') {
    const debris = new THREE.Group();
    debris.rotation.set(.28, .05, fractured ? -.4 : .65);
    group.add(debris);
    const random = randomSequence(7301 + index);
    const stones = instances(debris, new THREE.IcosahedronGeometry(1, 0), state.rock, DETAIL.high.debris, item => {
      const theta = random() * TAU;
      const radius = 1.18 + random() * .63;
      item.position.set(Math.cos(theta) * radius, (random() - .5) * .22, Math.sin(theta) * radius);
      item.rotation.set(random() * TAU, random() * TAU, random());
      const scale = .015 + random() ** 3 * .099;
      item.scale.set(scale * 1.65, scale * .75, scale);
    });
    state.debris.push(stones);
    state.rotating.push({ object: debris, speed: -.035 });
    const trace = mesh(debris, state.orbit, state.trace);
    trace.rotation.x = Math.PI / 2;
  }
}

function station(group, color, state) {
  const assembly = new THREE.Group();
  group.add(assembly);
  assembly.rotation.z = .32;
  const highlight = basic(color);
  const spine = mesh(assembly, new THREE.CylinderGeometry(.14,.19,1.6,8), state.metal);
  spine.rotation.z = .09;
  for (const side of [-1, 1]) {
    const structure = mesh(assembly, new THREE.TorusGeometry(.8,.086,5,32), state.metal, 0, side*.18, 0);
    structure.rotation.x = Math.PI / 2;
    const seam = mesh(assembly, new THREE.TorusGeometry(.81,.015,4,48), highlight, 0,side*.19,0);
    seam.rotation.x = Math.PI / 2;
  }
  instances(assembly, state.box, state.metal, 6, (item, i) => {
    const a = i*TAU/6;
    item.position.set(.4*Math.cos(a),0,.4*Math.sin(a));
    item.rotation.y = -a;
    item.scale.set(.85,.07,.085);
  });
  instances(assembly, state.box, highlight, 12, (item,i) => {
    const a = i*TAU/12;
    item.position.set(.8*Math.cos(a),0,.8*Math.sin(a));
    item.rotation.y = -a;
    item.scale.set(.06,.37,.06);
  });
  mesh(assembly, new THREE.OctahedronGeometry(.3), highlight);
  state.rotating.push({ object: assembly, speed: .075 });
}

const portalFragment = `
  uniform vec3 uColor;
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    vec2 uv = (vUv - .5)*2.;
    float r = length(uv);
    float a = atan(uv.y,uv.x);
    float band = sin(a*4. + r*17. - uTime*.72 + sin(a*2.-r*9.)*.72);
    float filaments = pow(.5 + .5*band, 5.);
    float glow = exp(-13.*abs(r-.79)) + .39*exp(-30.*abs(r-.94));
    float opacity = (glow + filaments*.54) * smoothstep(.04,.48,r) * (1.-smoothstep(.88,1.,r));
    gl_FragColor = vec4(uColor*.68 + vec3(.62,.58,.53)*glow, opacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function portal(group, color, state) {
  const aperture = new THREE.Group();
  aperture.rotation.set(-.15,.28,-.32);
  group.add(aperture);
  const glow = basic(color);
  mesh(aperture, new THREE.CircleGeometry(1,48), new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uTime: state.time },
    vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: portalFragment,
    transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  mesh(aperture, new THREE.TorusGeometry(.91,.04,5,48), state.metal);
  mesh(aperture, new THREE.TorusGeometry(.87,.011,4,64), glow);
  instances(aperture, state.box, state.metal, 14, (item,i) => {
    const a = i*TAU/14;
    item.position.set(Math.cos(a)*.97, Math.sin(a)*.97, .015);
    item.rotation.z = a;
    item.scale.set(.18,.09,.16);
  });
  state.portalAnchor ??= aperture;
}

// The orbital gantry sits outside the flight envelope. Its lit face and widely
// spaced towers give pilots a horizon even when the nearest world is behind them.
function flightArena(scene, state) {
  const perimeter = new THREE.Group();
  perimeter.name = 'Orbital gantry';
  scene.add(perimeter);
  const radius = 405;
  const sectors = 12;
  const bays = 5;
  const step = TAU / (sectors * (bays + 1));
  const hull = new THREE.MeshStandardMaterial({
    color: '#415373', emissive: '#11192e', metalness: .46, roughness: .52,
  });
  const lamps = basic('#8be6ef');
  const beacons = basic('#ffcc85');
  function place(item, angle, reach, height) {
    item.position.set(Math.sin(angle) * reach, height, Math.cos(angle) * reach);
    item.rotation.y = angle;
  }
  function bayAngle(index) {
    return (index + Math.floor(index / bays)) * step;
  }
  instances(perimeter, state.box, hull, sectors * bays, (item, index) => {
    place(item, bayAngle(index), radius, -36);
    item.scale.set(radius * step * .97, 6, 7);
  });
  instances(perimeter, state.box, lamps, sectors * bays, (item, index) => {
    place(item, bayAngle(index), radius - 3.6, -34.2);
    item.scale.set(radius * step * .82, .65, .25);
  });
  instances(perimeter, state.box, hull, sectors * 2, (item, index) => {
    const direction = index % 2 ? 1 : -1;
    const center = (Math.floor(index / 2) * (bays + 1) + bays) * step;
    place(item, center + direction * .032, radius, -16);
    item.rotateZ(direction * .16);
    item.scale.set(4.5, 52, 7);
  });
  instances(perimeter, state.box, beacons, sectors, (item, index) => {
    place(item, (index * (bays + 1) + bays) * step, radius, 9.8);
    item.scale.set(22.5, 1.5, 7.5);
  });

  // A single transparent disc carries the navigation markings. Screen-space
  // derivatives soften lines approaching the horizon without texture sampling.
  const chart = new THREE.ShaderMaterial({
    uniforms: { uTime: state.time },
    vertexShader: `
      varying vec2 chartPosition;
      void main() {
        chartPosition = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 chartPosition;
      float gridLine(float value, float halfWidth) {
        float width = max(fwidth(value), .0001);
        float distanceToLine = abs(fract(value + .5) - .5);
        return (1. - smoothstep(halfWidth, halfWidth + width, distanceToLine))
          * (1. - smoothstep(.1, .5, width));
      }
      void main() {
        float r = length(chartPosition);
        float angle = atan(chartPosition.y, chartPosition.x) / 6.2831853;
        float rings = gridLine(r / 38., .003);
        float spokes = gridLine(angle * 12., .0015) * smoothstep(36., 85., r);
        float ticks = gridLine(angle * 120., .045) * (1. - smoothstep(.5, 1.5, abs(r - 152.)));
        float glow = max(rings * .52, max(spokes * .25, ticks * .8));
        float signal = .35 * exp(-abs(fract((r - uTime * 8.) / 114. + .5) - .5) * 36.);
        float alpha = (glow + spokes * signal) * smoothstep(20., 48., r);
        gl_FragColor = vec4(mix(vec3(.08,.29,.38), vec3(.30,.84,.90), ticks), alpha);
        #include <colorspace_fragment>
      }
    `,
    blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  const disc = mesh(perimeter, new THREE.CircleGeometry(radius - 3.5, 120), chart, 0, -34, 0);
  disc.rotation.x = -Math.PI / 2;
}

function sky(scene, state) {
  const random = randomSequence(42291);
  const positions = [], colors = [];
  const tones = [new THREE.Color('#b1cee9'), new THREE.Color('#f9dbb8'), new THREE.Color('#f1e6f6')];
  for (let i=0; i<DETAIL.high.stars; i++) {
    const longitude = random()*TAU, height = random()*2-1;
    const reach = 660 + random()*220, ring = Math.sqrt(1-height*height);
    positions.push(reach*ring*Math.cos(longitude), reach*height, reach*ring*Math.sin(longitude));
    const c = tones[Math.floor(random()*tones.length)], light = .35 + random()*.65;
    colors.push(c.r*light,c.g*light,c.b*light);
  }
  const stars = new THREE.BufferGeometry();
  stars.setAttribute('position', new THREE.Float32BufferAttribute(positions,3));
  stars.setAttribute('color', new THREE.Float32BufferAttribute(colors,3));
  scene.add(new THREE.Points(stars, new THREE.PointsMaterial({ vertexColors: true, size: 1.25, sizeAttenuation: false, depthWrite: false, fog: false })));
  state.stars = stars;

  // One small shared noise texture. Place the sheet well beyond every flight destination.
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  for (let i=0; i<180; i++) {
    const x = 24 + random()*208;
    const y = 62 + Math.sin(x*.028)*15 + (random()-.5)*37;
    const radius = 3 + random()**2*28;
    const gradient = ctx.createRadialGradient(x,y,0,x,y,radius);
    gradient.addColorStop(0, 'rgba(255,255,255,.18)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(x-radius,y-radius,2*radius,2*radius);
  }
  const texture = new THREE.CanvasTexture(canvas);
  state.textures.push(texture);
  const banks = [
    [-205,110,-460,590,194,'#69517e',-.28],
    [184,75,-505,595,220,'#3a687a',.12],
    [370,-30,300,580,175,'#72535f',.27],
    [-480,-30,170,530,195,'#373d65',-.48],
  ];
  for (const [x,y,z,w,h,color,rotation] of banks) {
    const haze = new THREE.Sprite(new THREE.SpriteMaterial({
      map: texture, color, opacity: .45, rotation, fog: false, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    haze.position.set(x,y,z);
    haze.scale.set(w,h,1);
    scene.add(haze);
  }
}

// The supplied Gravity Warp model is a 21 KiB quantized point cloud. Its rings
// decorate the first portal after first render; docking never depends on the asset.
async function loadWarp(state) {
  try {
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
    if (state.disposed || !state.portalAnchor) return;
    const response = await fetch(new URL('./gravity-warp.glb', import.meta.url), {signal: state.abort.signal});
    if (!response.ok) return;
    const model = await new GLTFLoader().parseAsync(await response.arrayBuffer(),'');
    const cloudMaterial = new THREE.PointsMaterial({
      color:'#d7dcff', size:.018, transparent:true, opacity:.7, blending:THREE.AdditiveBlending, depthWrite:false,
    });
    model.scene.traverse(object => {
      if (!object.isPoints) return;
      object.material.dispose();
      object.material = cloudMaterial;
      if (state.disposed) object.geometry.dispose();
    });
    if (state.disposed) { cloudMaterial.dispose(); return; }
    model.scene.rotation.x = Math.PI/2;
    model.scene.scale.setScalar(1.14);
    state.portalAnchor.add(model.scene);
    state.warp = model.scene;
    model.scene.visible = state.detail.value > 0;
  } catch {
    // The procedural portal stays fully usable offline or after cancellation.
  }
}

// Three tapered vanes leave the central flight path open. The same two geometries
// serve every gate, including the larger entrance arch at the start of the run.
function buildGateParts() {
  const blades = [];
  const lights = [], lightUvs = [];
  function point(angle, radius) {
    return new THREE.Vector2(Math.cos(angle) * radius, Math.sin(angle) * radius);
  }
  for (let arm = 0; arm < 3; arm++) {
    const start = arm * TAU / 3 + .18;
    const sweep = 1.46;
    const blade = new THREE.Shape();
    const inner = [], outer = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10, angle = start + t * sweep;
      // Broad shoulders at the heel narrow into a blade at the tip.
      inner.push(point(angle, 1 + .10 * t));
      outer.push(point(angle, 1.07 + .14 * Math.sin(Math.PI * t) + .095 * t));
    }
    const outline = [...inner, ...outer.reverse()];
    blade.setFromPoints(outline);
    blades.push(blade);

    for (let i = 0; i < 10; i++) {
      const segment = [];
      for (const [offset, edge] of [[.12, 0], [.88, 0], [.88, 1], [.12, 1]]) {
        const t = (i + offset) / 10;
        const p = point(start + t * sweep, 1.026 + .10 * t + edge * .032);
        segment.push([p.x, p.y, t, edge]);
      }
      for (const face of [-.067, .067]) {
        for (const j of [0, 1, 2, 0, 2, 3]) {
          const [x,y,t,edge] = segment[j];
          lights.push(x,y,face);
          lightUvs.push(t + arm / 3,edge);
        }
      }
    }
  }
  const frame = new THREE.ExtrudeGeometry(blades, {
    depth: .09, bevelEnabled: true, bevelThickness: .02, bevelSize: .014, bevelSegments: 1, steps: 1,
  });
  frame.translate(0,0,-.045);
  const glass = new THREE.BufferGeometry();
  glass.setAttribute('position', new THREE.Float32BufferAttribute(lights, 3));
  glass.setAttribute('uv', new THREE.Float32BufferAttribute(lightUvs, 2));
  return { frame, glass, alloy: new THREE.MeshStandardMaterial({
    color: '#8b99af', emissive: '#171b2a', metalness: .5, roughness: .34, flatShading: true,
  }) };
}

function approachGates(group, dest, parts, state) {
  const launch = new THREE.Vector3(0,1,32);
  const center = group.position;
  const forward = launch.clone().sub(center).normalize();
  const glass = new THREE.ShaderMaterial({
    uniforms: { uTime: state.time, uColor: {value: new THREE.Color(dest.color)} },
    side: THREE.DoubleSide,
    vertexShader: `varying vec2 vStrip;
      void main(){ vStrip=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uTime; uniform vec3 uColor; varying vec2 vStrip;
      void main(){
        float wave = pow(.5 + .5*cos(6.283*(vStrip.x - uTime*.28)), 4.);
        float core = 1. - smoothstep(.04,.48,abs(vStrip.y - .5));
        gl_FragColor = vec4(mix(uColor,vec3(1.),core*(.32 + wave*.55))*(.8 + wave*.55),1.);
        #include <colorspace_fragment>
      }`,
  });
  for (const fraction of dest.id === 'home' ? [.32, .67] : [.69]) {
    const gate = new THREE.Group();
    gate.name = 'Approach gate';
    gate.position.lerpVectors(launch, center, fraction).sub(center).divideScalar(dest.radius);
    gate.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1), forward);
    gate.rotateZ(fraction * 2.8);
    // Frame the entire world as viewed from launch, even through the far gate.
    gate.scale.setScalar(fraction + (dest.id === 'home' ? .22 : .28));
    group.add(gate);
    mesh(gate, parts.frame, parts.alloy);
    mesh(gate, parts.glass, glass);
  }
}

export function createWorld(scene, destinations, quality, vehicle) {
  const state = {
    rotating: [], debris: [], textures: [],
    detail: {value:1}, time:{value:0}, disposed:false,
    abort:new AbortController(), requestedWarp:false,
    core: new THREE.MeshBasicMaterial({color:'#cfacff',side:THREE.DoubleSide}),
    rock: new THREE.MeshStandardMaterial({color:'#665c66',flatShading:true,roughness:.97}),
    metal: new THREE.MeshStandardMaterial({color:'#5a6a7a',metalness:.38,roughness:.5,flatShading:true}),
    trace:new THREE.MeshBasicMaterial({color:'#bdb1ad',transparent:true,opacity:.18,depthWrite:false,side:THREE.DoubleSide}),
    box:new THREE.BoxGeometry(1,1,1),
    orbit:new THREE.RingGeometry(1.32,1.331,80),
  };
  scene.add(new THREE.HemisphereLight(0xceddfb,0x414661,1.1));
  const sun = new THREE.DirectionalLight(0xffe7cb,2.65);
  sun.position.set(-48,35,39);
  scene.add(sun);
  sky(scene,state);
  flightArena(scene,state);
  const gateParts = buildGateParts();
  const landmarks = new Map();
  destinations.forEach((dest,index) => {
    const group = new THREE.Group();
    landmarks.set(dest.id, group);
    group.position.fromArray(dest.position);
    group.scale.setScalar(dest.radius);
    scene.add(group);
    approachGates(group,dest,gateParts,state);
    if (dest.kind === 'station') station(group,dest.color,state);
    else if (dest.kind === 'portal') portal(group,dest.color,state);
    else planet(group,dest,index,state);
  });
  const ship = new THREE.Group(), hover = new THREE.Group();
  ship.name = 'Player UFO';
  scene.add(ship);
  ship.add(hover);
  hover.add(vehicle);
  const drive = vehicle.getObjectByName('Ion drive')?.material;
  function setQuality(level) {
    const config = DETAIL[level] || DETAIL.medium;
    state.detail.value = config.detail;
    state.stars.setDrawRange(0,config.stars);

    for (const field of state.debris) field.count = config.debris;
    if (state.warp) state.warp.visible = config.detail > 0;
    if (state.portalAnchor && !state.requestedWarp && config.detail > 0) {
      state.requestedWarp = true;
      void loadWarp(state);
    }
  }
  setQuality(quality);
  return {
    ship, setQuality,
    showDestinations(ids) { for (const [id, group] of landmarks) group.visible = ids.has(id); },
    update(time, throttle = 0, bank = 0, grounded = 0) {
      state.time.value = time;
      for (const {object,speed} of state.rotating) object.rotation.y = time*speed;
      if (state.warp) state.warp.rotation.z = time*.085;
      if (drive) drive.emissiveIntensity = (1 + 2.5 * throttle) * (1 - .55 * grounded);
      hover.rotation.z = bank * .72;
      hover.rotation.x = -.045 * throttle;
      hover.position.y = Math.sin(time*1.85)*(.075-.035*throttle)*(1-grounded);
    },
    dispose() {
      state.disposed = true;
      state.abort.abort();
      for (const texture of state.textures) texture.dispose();
    },
  };
}
