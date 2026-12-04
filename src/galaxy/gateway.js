import * as THREE from 'three';
import { loadFestivalCore } from './festivalCore';
import { disposeScene } from './disposeScene';

const BASE_AZIMUTH = .23, BASE_ELEVATION = .48;
const clamp = THREE.MathUtils.clamp;


export function openGateway(canvas, { motionEnabled, onActivate, onReady, onCrossed, onUnavailable, onZoom }) {
  const renderer = new THREE.WebGLRenderer({canvas, alpha:true, antialias:false, powerPreference:'low-power'});
  renderer.setClearColor(0,0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.45;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xeee9ff,0x554277,1.65));
  const sun = new THREE.DirectionalLight(0xe9e3ff,2.6);
  sun.position.set(-3,8,6); scene.add(sun);
  const camera = new THREE.PerspectiveCamera(39,1,.015,500);
  const core = new THREE.Vector3(), direction = new THREE.Vector3(), eye = new THREE.Vector3(), aim = new THREE.Vector3();
  const entryEye = new THREE.Vector3(), entryRay = new THREE.Vector3();
  const screenCore = new THREE.Vector3();
  const abort = new AbortController(), options = {signal:abort.signal};
  const pointers = new Map();
  let asset, dead=false, visible=true, paused=false, last=0, elapsed=0, raf=0, crossing=-1, completed=false;
  let azimuth=BASE_AZIMUTH, elevation=BASE_ELEVATION, zoom=0, desiredZoom=0, distance=16, pinch=0;
  let pixelRatio=Math.min(devicePixelRatio || 1,matchMedia('(pointer:coarse)').matches ? 1 : 1.45);
  let frames=0, sample=0;
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(1,1), new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,depthTest:false,blending:THREE.NormalBlending,
    uniforms:{power:{value:0},t:{value:0},viewToCore:{value:new THREE.Quaternion()}},
    vertexShader:'varying vec2 v; void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`
      varying vec2 v;
      uniform float power, t;
      uniform vec4 viewToCore;

      float hash(vec2 p) {
        vec3 q = fract(p.xyx * .1031);
        q += dot(q, q.yzx + 33.33);
        return fract((q.x + q.y) * q.z);
      }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main() {
        // Coordinates in sphere radii. Limit the expensive plasma to its visible halo.
        vec2 p = v * 4.;
        float r = length(p);
        if (r > 1.99) discard;
        float angle = atan(p.y,p.x);
        float height = sqrt(max(0.,1.-r*r));
        // Sample the luminous surface in the animated sphere's local coordinates.
        vec3 normal = vec3(p,height);
        vec3 local = normal + 2.*cross(viewToCore.xyz,
          cross(viewToCore.xyz,normal) + viewToCore.w*normal);
        vec2 surface = local.xy + vec2(.38,-.27)*local.z;
        float phase = t*.095;
        vec2 warp = vec2(noise(surface*5.+phase),noise(surface*6.-phase));
        float grain = noise(surface*27.+warp*4.+phase);
        float veins = 1.-smoothstep(.02,.18,abs(noise(surface*12.+warp*3.)-.5));
        float heat = exp(-dot((p-vec2(-.19,-.7))*vec2(1.7,2.6),
                              (p-vec2(-.19,-.7))*vec2(1.7,2.6)));
        float bands = .5+.5*sin(56.*(local.y+.22*local.x+.28*local.z)+3.*warp.x);
        vec3 face = mix(vec3(.42,.008,.48),vec3(1.,.07,.51),grain);
        face += veins*vec3(.5,.12,.025) + bands*vec3(.13,.035,.045);
        face = mix(face,vec3(1.,.98,.67),clamp(heat*(.94+.20*bands),0.,1.));
        float limb = 1.-smoothstep(.0,.085,abs(r-.98));
        face = mix(face,vec3(1.,.59,.23),limb*.72);

        float rays = noise(vec2(cos(angle),sin(angle))*22.+phase);
        float edge = max(r-1.,0.);
        float pink = exp(-edge*(6.+3.*rays));
        float cyan = exp(-edge*2.6)*smoothstep(.10,.37,edge)*(.48+.52*rays);
        vec3 atmosphere = vec3(1.,.055,.52)*pink + vec3(.02,.85,.89)*cyan;
        atmosphere += vec3(1.,.71,.27)*heat*exp(-edge*5.);
        float disk = 1.-smoothstep(.988,1.018,r);
        vec3 light = mix(atmosphere,face,disk);
        light += power*vec3(.45,.33,.8)*exp(-13.*abs(r-fract(t*.75)*1.9));
        float opacity = mix(clamp(max(pink,cyan)+.32*heat,0.,1.),.96,disk);
        gl_FragColor = vec4(light,opacity*(1.-smoothstep(1.65,1.99,r)));
      }`,
  }));
  halo.renderOrder=10; scene.add(halo);
  function resize() {
    const width=Math.max(1,canvas.clientWidth),height=Math.max(1,canvas.clientHeight);
    camera.aspect=width/height; camera.updateProjectionMatrix();
    distance=Math.max(13.6,6.65/(Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*camera.aspect));
    renderer.setPixelRatio(pixelRatio); renderer.setSize(width,height,false);
  }
  const observer=new ResizeObserver(() => {resize(); resume();}); observer.observe(canvas);
  const visibility=new IntersectionObserver(([entry]) => {visible=entry.isIntersecting; resume();});
  visibility.observe(canvas);
  const touchDistance=() => {const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y);};
  function hitsCore(x,y) {
    const rect=canvas.getBoundingClientRect();
    screenCore.copy(core).project(camera);
    const cx=rect.left+(screenCore.x+1)*rect.width/2, cy=rect.top+(1-screenCore.y)*rect.height/2;
    const reach=Math.max(32,rect.height/(2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2)))*1.4/Math.max(.1,camera.position.distanceTo(core)));
    return Math.hypot(cx-x,cy-y)<reach*1.45;
  }
  function changeZoom(d) {
    if (crossing>=0 || paused) return;
    desiredZoom=clamp(desiredZoom+d,0,1);
    onZoom(Math.round(desiredZoom*100));
    if (desiredZoom>=.93) onActivate();
    resume();
  }
  canvas.addEventListener('wheel',e=>{
    if (!asset || paused || crossing>=0 || (!e.ctrlKey && !hitsCore(e.clientX,e.clientY))) return;
    const delta=e.deltaY*(e.deltaMode===1 ? 15 : e.deltaMode===2 ? canvas.clientHeight : 1);
    if (!e.ctrlKey && delta>0 && desiredZoom===0) return;
    e.preventDefault(); changeZoom(-delta*(e.ctrlKey ? .009 : .0026));
  },{...options,passive:false});
  canvas.addEventListener('pointerdown',e=>{
    if (!asset || paused || crossing>=0 || e.button!==0) return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,travel:0});
    if (pointers.size===2) {pinch=touchDistance();for(const p of pointers.values())p.travel=10;}
  },options);
  canvas.addEventListener('pointermove',e=>{
    const p=pointers.get(e.pointerId);
    if (!p || crossing>=0 || paused) return;
    const x=e.clientX-p.x,y=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;p.travel+=Math.abs(x)+Math.abs(y);
    if (pointers.size>=2) {const next=touchDistance();changeZoom((next-pinch)/180);pinch=next;}
    else {azimuth-=x*.005;elevation=clamp(elevation+y*.004,-.85,1.25);resume();}
  },options);
  canvas.addEventListener('pointerup',e=>{
    const p=pointers.get(e.pointerId);pointers.delete(e.pointerId);
    if (p && p.travel<6 && hitsCore(e.clientX,e.clientY)) onActivate();
  },options);
  canvas.addEventListener('lostpointercapture',e=>pointers.delete(e.pointerId),options);
  canvas.addEventListener('keydown',e=>{
    if (e.code==='Enter' || e.code==='Space') {e.preventDefault();onActivate();}
    if (e.code==='ArrowUp' || e.code==='ArrowDown') {e.preventDefault();changeZoom(e.code==='ArrowUp'?.23:-.23);}
  },options);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if (!dead) onUnavailable();},options);
  document.addEventListener('visibilitychange',resume,options);
  function render(now) {
    raf=0;
    if (dead || !asset || paused || !visible || document.hidden || completed) return;
    const delta=last ? (now-last)/1000 : 1/60;
    last=now; const dt=Math.min(.065,delta);
    const still=!motionEnabled();
    if (!still || crossing>=0) {elapsed+=dt;asset.update(elapsed,dt);}
    asset.core.getWorldPosition(core);
    if (crossing<0) {
      zoom+=(desiredZoom-zoom)*(1-Math.exp(-7*dt));
      const angle=azimuth+(still ? 0 : .07*Math.sin(elapsed*.14));
      direction.set(Math.sin(angle)*Math.cos(elevation),Math.sin(elevation),Math.cos(angle)*Math.cos(elevation));
      eye.copy(core).addScaledVector(direction,THREE.MathUtils.lerp(distance,3.6,zoom));
      aim.copy(core); halo.material.uniforms.power.value=zoom*.65;
    } else {
      crossing=Math.min(1,crossing+dt/1.4);
      const travel=crossing*crossing*(3-2*crossing);
      eye.copy(entryEye).lerp(aim.copy(core).addScaledVector(entryRay,-1.9),travel);
      aim.copy(eye).addScaledVector(entryRay,-3);
      halo.material.uniforms.power.value=.45+crossing*1.5;
    }
    camera.position.copy(eye);camera.lookAt(aim);camera.updateMatrixWorld();
    const viewToCore = halo.material.uniforms.viewToCore.value;
    asset.core.getWorldQuaternion(viewToCore).invert().multiply(camera.quaternion);
    halo.position.copy(core);halo.quaternion.copy(camera.quaternion);halo.scale.setScalar(asset.coreDiameter * 2);
    halo.material.uniforms.t.value=elapsed;
    renderer.render(scene,camera);
    if (crossing>=1) {completed=true;onCrossed();return;}
    if (delta<.25) {frames++;sample+=delta;}
    if (sample>2) {
      if (sample/frames>.032 && pixelRatio>.75) {pixelRatio=Math.max(.75,pixelRatio-.23);resize();}
      frames=sample=0;
    }
    if (!still || Math.abs(desiredZoom-zoom)>.002 || crossing>=0) raf=requestAnimationFrame(render);
  }
  function resume() {
    if (raf) cancelAnimationFrame(raf);
    last=0;
    if (!dead && asset && visible && !paused && !document.hidden && !completed) raf=requestAnimationFrame(render);
  }
  resize();
  loadFestivalCore({signal:abort.signal}).then(model=>{
    if (dead) {model.dispose?.();disposeScene(model.group);return;}
    asset=model;scene.add(model.group);
    render(performance.now());onReady();
  }).catch(()=>{if(!dead)onUnavailable();});
  return {
    enter() {
      if (crossing>=0 || completed) return;
      if (!asset || !motionEnabled()) {completed=true;onCrossed();return;}
      asset.core.getWorldPosition(core);
      entryEye.copy(camera.position);entryRay.subVectors(entryEye,core).normalize();
      crossing=0;paused=false;resume();
    },
    reset() { if (crossing<0 && !completed) return; crossing=-1; completed=false; zoom=desiredZoom=0; onZoom(0); resume(); },
    pause(value) {paused=value;resume();},
    dispose() {
      dead=true;abort.abort();cancelAnimationFrame(raf);observer.disconnect();visibility.disconnect();
      asset?.dispose?.();disposeScene(scene);renderer.dispose();renderer.forceContextLoss();
    }
  };
}
