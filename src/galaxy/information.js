import * as THREE from 'three';
import spiralUrl from './assets/information-spirals.bin?url';

const QUALITY = {
  low: { spirals: 1500, motes: 72, wake: 38 },
  medium: { spirals: 3900, motes: 145, wake: 55 },
  high: { spirals: 6600, motes: 240, wake: 76 },
};
const RELAYS = [
  // The launch point is (0, 1, 32), facing -Z. Pilots fly directly through these six arms.
  { name: null, center: [0, 2, 12], size: 16, tilt: -.22 },
  { name: 'Spiral archive', center: [-13, 5, -11], size: 7.0, tilt: .32 },
  { name: 'Phase observatory', center: [42, 9, -20], size: 6.5, tilt: -.54 },
  { name: 'Transit array', center: [-47, -5, 61], size: 7.8, tilt: .83 },
];
const TAU = 2 * Math.PI;

function lightMaterial(uniforms, vertexShader, fragmentShader) {
  return new THREE.ShaderMaterial({
    uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, toneMapped: false,
  });
}

const pointFragment = `
  varying vec3 vLight;
  varying float vAlpha;
  void main() {
    vec2 uv = gl_PointCoord * 2.0 - 1.0;
    float d = dot(uv, uv);
    if (d > 1.0) discard;
    gl_FragColor = vec4(vLight, vAlpha * (1.0 - smoothstep(.08, 1.0, d)));
  }
`;

function addDataRoutes(root, destinations, uniforms, relays) {
  const points = [], phases = [], fragments = [];
  const direction = new THREE.Vector3(), control = new THREE.Vector3(), sample = new THREE.Vector3();
  const curve = new THREE.QuadraticBezierCurve3();
  const corners = [[0,.8,0],[-.65,0,.22],[.51,0,.34],[.12,0,-.61],[0,-.55,0]];
  const edges = [[0,1],[0,2],[0,3],[1,2],[2,3],[3,1],[1,4],[2,4],[3,4]];
  let route = 0;
  function connect(start, end) {
    direction.subVectors(end, start);
    const length = direction.length();
    control.lerpVectors(start, end, .5);
    control.y += (route % 2 ? 1 : -1) * Math.min(15, length * .14);
    control.x += Math.sin(route * 1.8) * 10;
    curve.v0.copy(start); curve.v1.copy(control); curve.v2.copy(end);
    for (let segment = 0; segment < 52; segment++) {
      for (let side = 0; side < 2; side++) {
        const fraction = (segment + side) / 52;
        curve.getPoint(fraction, sample);
        points.push(sample.x, sample.y, sample.z);
        phases.push(fraction * length * .044 + route * .37);
        fragments.push(0);
      }
    }
    // Floating packet fragments share the route draw and pulse on approach.
    for (let k=0; k<2; k++) {
      const fraction=.27+k*.44, identity=1+2*route+k;
      curve.getPoint(fraction,sample);
      const size=.48+.28*(identity%3);
      for (const edge of edges) {
        for (const index of edge) {
          const corner=corners[index];
          points.push(sample.x+size*corner[0],sample.y+size*corner[1],sample.z+size*corner[2]);
          phases.push(fraction*length*.044 + route*.37 + index*.012);
          fragments.push(identity);
        }
      }
    }
    route++;
  }
  const end = new THREE.Vector3();
  for (const dest of destinations) {
    if (dest.id === 'admin' || !dest.position) continue;
    end.fromArray(dest.position);
    let nearest = relays[0];
    for (const relay of relays) {
      if (end.distanceToSquared(relay.center) < end.distanceToSquared(nearest.center)) nearest = relay;
    }
    direction.subVectors(nearest.center, end).normalize();
    end.addScaledVector(direction, dest.radius + 1.5);
    connect(nearest.center, end);
  }
  connect(relays[0].center, relays[1].center);
  connect(relays[0].center, relays[2].center);
  connect(relays[0].center, relays[3].center);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geo.setAttribute('aPhase', new THREE.Float32BufferAttribute(phases, 1));
  geo.setAttribute('aFragment', new THREE.Float32BufferAttribute(fragments, 1));
  const mat = lightMaterial(uniforms, `
    attribute float aPhase, aFragment;
    uniform float uTime;
    uniform vec3 uShip;
    varying float vPhase, vNear;
    void main() {
      vPhase = aPhase;
      vNear = 1.0 - smoothstep(3.0, 30.0, distance(position, uShip));
      vec3 p = position;
      if (aFragment > .5) {
        vNear = max(.28,vNear);
        p.y += .8 + .45*sin(aFragment*2.3 + uTime*.64);
        p.z += .28*cos(aFragment + uTime*.4);
      }
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0);
    }
  `, `
    uniform float uTime, uEnergy;
    varying float vPhase, vNear;
    void main() {
      float signal = pow(max(0.0, cos(6.28318*(vPhase-uTime*.31))), 32.0);
      vec3 color = mix(vec3(.30,.22,.74),vec3(.34,.90,1.0),signal + vNear*.16);
      gl_FragColor = vec4(color,.18 + .48*signal + vNear*(.21 + .21*uEnergy));
    }
  `);
  root.add(new THREE.LineSegments(geo, mat));
}

// Positions are quantized samples of the artist's six meshes, interleaved so
// reducing the draw count preserves all six layers. Rotations follow the GLTF clip.
function attachSpirals(buffer, relays, uniforms) {
  const meta = new DataView(buffer);
  if (meta.getUint32(0, false) !== 0x49533031) throw Error('Invalid information spiral asset');
  const count = meta.getUint16(4, true), frames = meta.getUint16(6, true);
  const duration = meta.getFloat32(8, true);
  const pivots = new Float32Array(buffer, 12, 18);
  const rotations = new Int16Array(buffer, 84, frames * 24);
  const xyz = new Int16Array(buffer, 84 + rotations.byteLength, count * 3);
  const arms = new Uint8Array(count), current = new Float32Array(24);
  for (let i = 0; i < count; i++) arms[i] = i % 6;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(xyz, 3, true));
  geometry.setAttribute('aArm', new THREE.BufferAttribute(arms, 1));
  // The animated cloud extends beyond the bounds of the unrotated local vertices.
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.7);
  const material = lightMaterial({
    ...uniforms, uPivot: {value:pivots}, uRotation: {value:current},
  }, `
    uniform vec3 uPivot[6], uShip;
    uniform vec4 uRotation[6];
    uniform float uTime, uEnergy;
    attribute float aArm;
    varying vec3 vLight;
    varying float vAlpha;
    void main() {
      int arm = int(aArm + .5);
      vec4 q = uRotation[arm];
      vec3 p = position + 2.0 * cross(q.xyz, cross(q.xyz,position) + q.w * position);
      vec4 world = modelMatrix * vec4(p + uPivot[arm], 1.0);
      float nearShip = 1.0 - smoothstep(4.0, 24.0, distance(world.xyz, uShip));
      float wave = .5 + .5*cos(5.4*p.y + aArm*.83 - uTime*1.6);
      vec4 view = viewMatrix * world;
      gl_Position = projectionMatrix * view;
      gl_PointSize = clamp((55.0 + 20.0*wave + 25.0*nearShip)/max(4.0,-view.z),1.25,4.6);
      vLight = mix(vec3(.45,.29,1.),vec3(.33,.88,1.),aArm*.13 + wave*.2);
      vAlpha = .40 + .32*wave + nearShip*(.10+.15*uEnergy);
    }
  `, pointFragment);
  for (const relay of relays) relay.group.add(new THREE.Points(geometry, material));
  function animate(time) {
    const frame = (time % duration) / duration * (frames-1);
    const index = Math.floor(frame), mix = frame-index;
    for (let arm=0; arm<6; arm++) {
      const a = index*24 + arm*4, b = a+24;
      let dot = 0, norm = 0;
      for (let k=0; k<4; k++) dot += rotations[a+k] * rotations[b+k];
      const sign = dot < 0 ? -1 : 1;
      for (let k=0; k<4; k++) {
        const value = (rotations[a+k]*(1-mix) + sign*rotations[b+k]*mix)/32767;
        current[arm*4+k] = value; norm += value*value;
      }
      const inverse = 1/Math.sqrt(norm || 1);
      for (let k=0; k<4; k++) current[arm*4+k] *= inverse;
    }
  }
  return { geometry, animate };
}

function addMotes(root, uniforms) {
  const seeds = new Float32Array(QUALITY.high.motes * 3);
  let sequence = 271828;
  for (let i=0; i<seeds.length; i++) {
    sequence = (Math.imul(sequence, 1664525) + 1013904223) >>> 0;
    seeds[i] = sequence / 4294967296;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(seeds,3));
  const mesh = new THREE.Points(geo, lightMaterial(uniforms,`
    uniform float uTime, uFlow, uEnergy, uLanding;
    varying vec3 vLight;
    varying float vAlpha;
    void main() {
      float progress = fract(position.z + uFlow*(.23+.28*position.x));
      float theta = position.x*6.28318 + uTime*.20 + progress*(.8+1.8*uLanding);
      float radius = (2.7 + 4.8*position.y) * mix(1., .16 + .84*progress, uLanding);
      vec3 p = vec3(cos(theta)*radius, sin(theta)*radius*.55,
                    mix(-8.,8.,progress) * (1.0 + .25*uEnergy));
      vec4 view = modelViewMatrix * vec4(p,1.);
      gl_Position = projectionMatrix*view;
      gl_PointSize = clamp((13.0+uEnergy*9.0+position.y*7.)/max(1.0,-view.z),1.15,4.6);
      vLight = mix(vec3(.53,.38,1.),vec3(.26,.96,.95),position.y);
      vAlpha = sin(3.14159*progress)*(.25+.48*uEnergy+.21*uLanding);
    }
  `, pointFragment));
  mesh.frustumCulled = false;
  root.add(mesh);
  return mesh;
}

function addWake(root, ship, uniforms) {
  const rails = 3, capacity = QUALITY.high.wake, vertices = capacity*rails*2;
  const pos = new Float32Array(vertices*3), birth = new Float32Array(vertices);
  birth.fill(-100);
  const geo = new THREE.BufferGeometry();
  const coords = new THREE.BufferAttribute(pos,3).setUsage(THREE.DynamicDrawUsage);
  const times = new THREE.BufferAttribute(birth,1).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position',coords); geo.setAttribute('aBirth',times);
  const material = lightMaterial(uniforms,`
    uniform float uClock, uEnergy;
    attribute float aBirth;
    varying float vOpacity;
    void main(){
      float age=max(0.0,uClock-aBirth);
      vOpacity = (1.0-smoothstep(0.0,1.05+uEnergy*.68,age)) * (.15+.85*uEnergy);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }
  `,`
    varying float vOpacity;
    void main(){gl_FragColor=vec4(mix(vec3(.48,.26,.98),vec3(.35,1.,.94),vOpacity),vOpacity);}
  `);
  const streak = new THREE.LineSegments(geo,material);
  streak.frustumCulled = false; root.add(streak);
  const anchors = [new THREE.Vector3(-1.2,-.1,.72),new THREE.Vector3(1.2,-.1,.72),new THREE.Vector3(0,-.28,1.2)];
  const last = anchors.map(() => new THREE.Vector3());
  const at = new THREE.Vector3();
  let slot=0, next=0, initialized=false;
  return function record(clock,speed,segments) {
    if (clock<next) return;
    next = clock + .027;
    slot %= segments;
    for (let i=0; i<rails; i++) {
      at.copy(anchors[i]).applyQuaternion(ship.quaternion).add(ship.position);
      const offset=(slot*rails+i)*2;
      if (initialized && speed>1.5 && last[i].distanceToSquared(at)<100) {
        last[i].toArray(pos,offset*3); at.toArray(pos,(offset+1)*3);
        birth[offset]=clock-.027; birth[offset+1]=clock;
      } else birth[offset]=birth[offset+1]=-100;
      last[i].copy(at);
    }
    initialized=true; slot=(slot+1)%segments;
    geo.setDrawRange(0,segments*rails*2);
    coords.needsUpdate=true; times.needsUpdate=true;
  };
}

export function createInformation(scene, ship, destinations, initialQuality = 'medium', motionEnabled = () => true) {
  const root = new THREE.Group();
  root.name = 'Spiral field';
  scene.add(root);
  const abort = new AbortController();
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const uniforms = {
    uTime:{value:0}, uClock:{value:0}, uFlow:{value:0}, uEnergy:{value:0},
    uLanding:{value:0}, uShip:{value:ship.position},
  };
  const relays = RELAYS.map(({name,center,size,tilt}) => {
    const group = new THREE.Group();
    group.position.fromArray(center); group.scale.setScalar(size);
    group.rotation.set(.26, .18, tilt);
    root.add(group);
    return {name, center:group.position, size, group};
  });
  addDataRoutes(root,destinations,uniforms,relays);
  const motes = addMotes(root,uniforms);
  const record = addWake(root,ship,uniforms);
  const shock = new THREE.Mesh(new THREE.RingGeometry(.92,1,48),new THREE.MeshBasicMaterial({
    color:'#90d3ff',transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
  }));
  shock.visible=false; root.add(shock);
  let quality = QUALITY[initialQuality] || QUALITY.medium;
  let cloud, previousBoost=false, burst=-10, disposed=false, nearest=null;
  function setQuality(level) {
    quality = QUALITY[level] || QUALITY.medium;
    cloud?.geometry.setDrawRange(0,quality.spirals);
    motes.geometry.setDrawRange(0,quality.motes);
  }
  setQuality(initialQuality);
  fetch(spiralUrl,{signal:abort.signal}).then(response => {
    if (!response.ok) throw Error('Unable to load the information spirals');
    return response.arrayBuffer();
  }).then(data => {
    if (disposed) return;
    cloud = attachSpirals(data,relays,uniforms);
    cloud.geometry.setDrawRange(0,quality.spirals);
    cloud.animate(uniforms.uTime.value);
  }).catch(error => { if (!disposed) console.warn('Spiral field',error.message); });

  return {
    setQuality,
    update(time,dt,{speed=0,boosting=false,landing=false}) {
      if (disposed || document.hidden) return nearest;
      const animate = motionEnabled();
      const reduced = !animate || motion.matches;
      const energy = Math.min(1,Math.max(0,speed)/78);
      const ease = 1-Math.exp(-dt*7);
      uniforms.uClock.value = time;
      if (animate) uniforms.uTime.value += dt*(reduced ? .16 : 1);
      uniforms.uEnergy.value += (energy-uniforms.uEnergy.value)*ease;
      uniforms.uLanding.value += ((landing ? 1 : 0)-uniforms.uLanding.value)*ease;
      if (animate) uniforms.uFlow.value += dt*(.28+energy*3.7)*(reduced ? .25 : 1);
      motes.position.copy(ship.position);
      motes.quaternion.copy(ship.quaternion);
      cloud?.animate(uniforms.uTime.value);
      record(time,speed,quality.wake);
      if (boosting && !previousBoost && !reduced) {
        burst=time;
        shock.position.copy(ship.position);
        shock.quaternion.copy(ship.quaternion);
      }
      previousBoost=boosting;
      const age=time-burst;
      shock.visible=age<.78 && !reduced;
      if (shock.visible) {
        shock.scale.setScalar(1.5 + age*10);
        shock.material.opacity=.45*Math.pow(1-age/.78,2);
      }
      nearest=null;
      let best=Infinity;
      for (const relay of relays) {
        const distance=ship.position.distanceToSquared(relay.center);
        if (distance < (relay.size+10)**2 && distance<best) { nearest=relay.name; best=distance; }
      }
      return nearest;
    },
    dispose() {
      if (disposed) return;
      disposed=true; abort.abort();
      root.removeFromParent();
      const geometries=new Set(), materials=new Set();
      root.traverse(object => {
        if (object.geometry) geometries.add(object.geometry);
        if (object.material) materials.add(object.material);
      });
      for (const geometry of geometries) geometry.dispose();
      for (const material of materials) material.dispose();
      root.clear();
    },
  };
}
