import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import Icon from './Icon';
import { destinationModules } from '../destinationModules';
import { disposeScene } from './disposeScene';
import '../styles/cockpit.css';

function savedQuality() {
  try {
    const choice = localStorage.getItem('xpecto-flight-quality');
    if (['low','medium','high'].includes(choice)) return choice;
  } catch { /* Storage is optional. */ }
  return matchMedia('(pointer: coarse)').matches || navigator.hardwareConcurrency <= 4 ? 'low' : 'medium';
}

const bearings = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const compactFlightScreen = '(pointer: coarse) and (max-width: 760px), (pointer: coarse) and (max-height: 520px)';

function HeadingTape({ heading }) {
  const firstTick = Math.floor(heading / 15) - 4;
  const direction = bearings[(Math.round(heading / 45) + 8) % 8];
  const degrees = (heading < 0 ? '−' : '+') + String(Math.abs(heading)).padStart(3, '0');
  return <div className="cockpit-compass" aria-label={`Heading ${degrees} degrees, ${direction}`}>
    <div className="cockpit-compass-scale" aria-hidden="true">
      {Array.from({length:10}, (_, i) => {
        const angle = (firstTick + i) * 15;
        const bearing = (angle % 360 + 360) % 360;
        return <span key={angle} className="cockpit-compass-tick" style={{left:(50 + (angle - heading) / 1.2) + '%'}}>
          {bearing % 45 === 0 ? bearings[bearing / 45] : ''}
        </span>;
      })}
    </div>
    <strong aria-hidden="true">{direction} &nbsp;{degrees}°</strong>
  </div>;
}

function Joystick({ engine }) {
  const knob = useRef(null);
  const active = useRef(null);
  function move(e) {
    if (e.pointerId !== active.current) return;
    const rect = e.currentTarget.getBoundingClientRect(), radius = rect.width / 2;
    let x = (e.clientX-rect.left-radius)/radius, y = (e.clientY-rect.top-radius)/radius;
    const length = Math.max(1,Math.hypot(x,y));
    x /= length; y /= length;
    const travel = Math.max(0, radius - knob.current.offsetWidth / 2 - 4);
    knob.current.style.transform = 'translate('+x*travel+'px,'+y*travel+'px)';
    engine.current?.setStick(x,y);
  }
  function release(e) {
    if (e.pointerId !== active.current) return;
    active.current = null;
    knob.current.style.transform = '';
    engine.current?.setStick(0,0);
  }
  return <div className="bd-joystick" role="group" aria-label="Touch joystick for thrust and turning"
    onPointerDown={e => {if (active.current !== null) return; e.preventDefault(); engine.current?.focus(); active.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); move(e);}}
    onPointerMove={move} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}><span ref={knob}/></div>;
}

const thrusterButtons = [
  ['left', 'Slide left', 'Left'], ['right', 'Slide right', 'Right'],
  ['up', 'Climb', 'Up'], ['down', 'Descend', 'Down'],
];

function ThrusterButton({ engine, direction, label, children }) {
  const pointer = useRef(null);
  const release = () => engine.current?.setThruster(direction, false);
  function endPointer(e) {
    if (pointer.current !== e.pointerId) return;
    pointer.current = null;
    release();
  }
  return <button type="button" aria-label={label}
    onPointerDown={e => {
      if (pointer.current !== null || e.button !== 0) return;
      e.preventDefault();
      engine.current?.focus();
      pointer.current = e.pointerId;
      e.currentTarget.setPointerCapture(e.pointerId);
      engine.current?.setThruster(direction, true);
    }}
    onPointerUp={endPointer} onPointerCancel={endPointer} onLostPointerCapture={endPointer}
    onKeyDown={e => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (!e.repeat) engine.current?.setThruster(direction, true);
      }
    }}
    onKeyUp={e => { if (e.key === ' ' || e.key === 'Enter') release(); }}
    onBlur={release}>{children}</button>;
}

export default function FlightDeck({ places, course, prepared, paused, motionEnabled, onExit, onChart, onHelp }) {
  const canvas = useRef(null), marker = useRef(null), engine = useRef(null);
  const planetLabels = useRef(new Map());
  const navigate = useNavigate();
  const [quality, setQuality] = useState(savedQuality);
  const [stage, setStage] = useState('loading');
  const [entryCue, setEntryCue] = useState(true);
  const [entering, setEntering] = useState(false);
  const [hudMinimized, setHudMinimized] = useState(() => matchMedia(compactFlightScreen).matches);
  useEffect(() => {
    const media = matchMedia(compactFlightScreen);
    const update = event => setHudMinimized(event.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    if (stage !== 'ready' || paused || entering || !entryCue) return;
    const timer = setTimeout(() => setEntryCue(false), 2900);
    return () => clearTimeout(timer);
  }, [stage, paused, entering, entryCue]);
  const [hud, setHud] = useState({ id:places[0].id, mode:'manual', speed:0, heading:0, distance:0, tier:quality });
  const target = places.find(d => d.id === hud.id) || places[0];
  useEffect(() => {
    destinationModules[target.path]?.().catch(() => {});
  }, [target.path]);
  const current = useRef({});
  current.current = { navigate, quality, course, paused, motionEnabled, places, prepared };

  useEffect(() => {
    let active = true;
    let instance, vehicle;
    const abort = new AbortController();
    setStage('loading');
    async function load() {
      try {
        const { startFlight } = await import('./flight');
        if (!active) return;
        setStage('preparing');
        await new Promise(resolve => requestAnimationFrame(resolve));
        if (!active) return;
        vehicle = current.current.prepared?.takeVehicle();
        if (!vehicle) {
          const {loadUfo} = await import('./ufo');
          if (!active) return;
          vehicle = await loadUfo({signal:abort.signal});
        }
        if (!active) {disposeScene(vehicle);vehicle=null;return;}
        const intro = document.getElementById('dimension-intro');
        const cinematicEntry = current.current.motionEnabled && !!intro?.open && intro.hasAttribute('data-animate') &&
          !matchMedia('(prefers-reduced-motion: reduce)').matches;
        instance = startFlight({
          vehicle, cinematicEntry, motionEnabled: () => current.current.motionEnabled,
          canvas: canvas.current, marker: marker.current, planetLabels: planetLabels.current, places:current.current.places, quality:current.current.quality,
          onStatus: value => { if (active) { setHud(value); setEntering(value.entering); } },
          onArrive: (path, color) => { if (active) current.current.navigate(path, {state:{arrivalColor:color}}); },
          onFailure: () => { if (active) { setStage('failed'); instance?.dispose(); engine.current=null; } },
        });
        vehicle=null;
        engine.current = instance;
        if (current.current.course) instance.autopilot(current.current.course.id);
        if (current.current.paused) instance.pause(true);
        if (cinematicEntry) {
          const reveal = () => {
            if (intro.hasAttribute('data-skipped') || (!intro.open && !intro.hasAttribute('data-leaving'))) {
              instance.finishEntry();
            } else if (intro.hasAttribute('data-leaving')) instance.beginEntry();
          };
          const observer = new MutationObserver(reveal);
          observer.observe(intro, {attributes:true, attributeFilter:['open','data-leaving','data-skipped']});
          abort.signal.addEventListener('abort', () => observer.disconnect(), {once:true});
          reveal();
        }
        setStage('ready');
      } catch {
        disposeScene(vehicle); vehicle=null;
        if (active) setStage('failed');
      }
    }
    load();
    return () => { active = false; abort.abort(); if (engine.current) instance?.dispose(); engine.current = null; };
  }, []);
  useEffect(() => { engine.current?.setPlaces(places); }, [places]);
  useEffect(() => { if (course) engine.current?.autopilot(course.id); }, [course]);
  useEffect(() => {
    engine.current?.pause(paused);
    if (!paused) engine.current?.focus();
  }, [paused]);
  function changeQuality(e) {
    const value = e.target.value;
    setQuality(value);
    try { localStorage.setItem('xpecto-flight-quality',value); } catch { /* Optional preference. */ }
    engine.current?.setQuality(value);
  }
  function action() {
    const sim = engine.current;
    if (!sim) return;
    if (hud.mode === 'auto') sim.manual();
    else if (hud.distance <= 15) sim.dock();
    else sim.autopilot(target.id);
    sim.focus();
  }
  const landing = hud.mode === 'landing';
  return <section data-stage={stage} className={'bd-flight cockpit' + (landing ? ' is-landing' : '')} style={{'--entry-color':target.color}} aria-label="Galaxy flight deck">
    <canvas ref={canvas} className="bd-canvas" tabIndex={0} aria-label="Pilot the UFO. The movement guide in the flight target panel lists your controls."/>
    {stage === 'ready' && <div className="cockpit-glass" aria-hidden="true"/>}
    {places.map(place => <button key={place.id} type="button" aria-label={'Track ' + place.section}
      aria-pressed={place.id === hud.id} onClick={() => { engine.current?.select(place.id); engine.current?.focus(); }}
      className="bd-planet-label" data-target={place.id === hud.id} style={{'--label-color':place.color}} hidden
      ref={node => {
        if (node) planetLabels.current.set(place.id, node);
        else planetLabels.current.delete(place.id);
      }}>
        <strong className="waypoint-name"><i aria-hidden="true"/>{place.section}</strong>
        <span className="waypoint-telemetry"><span/><b>{place.id === hud.id ? 'Tracked' : ''}</b></span>
      </button>)}
    <div className="bd-flight-marker" ref={marker} hidden><Icon name="target" size={27}/></div>
    {stage === 'ready' && !entering && <>
      <div className="bd-flight-top">
        <button onClick={onExit} className="bd-hud-btn"><Icon name="close" size={16}/>Exit flight</button>
        {!landing && <HeadingTape heading={hud.heading}/>}
        <label className="bd-quality">Quality <select value={quality} onChange={changeQuality}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label>
      </div>
      {entryCue && !landing && !paused && <div className="cockpit-entry" role="status">
        <strong>Core arena</strong><span>Fly close to a destination to land automatically.</span>
      </div>}
      <div className={'bd-hud' + (hudMinimized ? ' is-minimized' : '')}>
        <div className="bd-target-panel">
          <div className="cockpit-target-heading">
            <div>
              <div className="bd-eyebrow"><Icon name="target" size={15}/>{landing ? (hud.landed ? 'Landed' : 'Landing') : (hud.mode === 'auto' ? 'Autopilot' : 'Flight target')}</div>
              <h1>{target.section}</h1>
            </div>
            <button type="button" className="cockpit-panel-toggle"
              aria-label={hudMinimized ? 'Show flight details' : 'Minimize flight details'}
              aria-expanded={!hudMinimized} aria-controls="cockpit-target-details"
              onClick={() => setHudMinimized(value => !value)}>{hudMinimized ? 'Details' : 'Hide'}</button>
          </div>
          <div className="cockpit-target-details" id="cockpit-target-details">
            {!landing && <p className="flight-range">{hud.distance} units to destination</p>}
            {!landing && <>
              <p className="cockpit-touch-guide">
                <span className="touch-guide-full">Push the stick up or down to fly forward or reverse. Hold Left, Right, Up or Down to slide, climb or descend. Drag to aim.</span>
                <span className="touch-guide-compact">Stick: steer. Direction buttons: slide or climb. Drag to aim.</span>
              </p>
              <p className="cockpit-laptop-guide"><kbd>W/S</kbd> forward/back · <kbd>Q/E</kbd> slide left/right · <kbd>PgUp/PgDn</kbd> climb/descend · drag to aim</p>
            </>}
            <div className="bd-hud-actions">
              {landing ? <Link to={target.path} className="bd-btn bd-primary">Skip landing</Link> :
                <button className="bd-btn bd-primary" onClick={action}><Icon name="flight" size={16}/>{hud.mode === 'auto' ? 'Take control' : (hud.distance <= 15 ? 'Land here' : 'Autopilot')}</button>}
              {hud.mode === 'auto' && <Link to={target.path} className="bd-hud-btn">Skip flight</Link>}
              {!landing && <button className="bd-hud-btn" onClick={onChart}><Icon name="chart" size={17}/>Star chart</button>}
            </div>
          </div>
        </div>
        <div className="bd-instruments">
          <div className="cockpit-speed" style={{'--speed-arc':Math.min(hud.speed,100)*2.7+'deg'}}>
            <small>Speed</small><strong>{hud.speed}</strong><i>u/s</i>
          </div>
          <button className="bd-help-link" onClick={onHelp}><Icon name="help" size={15}/>Flight controls</button>
        </div>
      </div>
      {!landing && <div className="cockpit-keys" aria-label="Flight shortcuts">
        <span><kbd>A/D</kbd> Turn</span><span><kbd>Space</kbd> Boost</span><span>Auto-land within 15 units</span>
      </div>}
      {!landing && <div className="bd-touch"><Joystick engine={engine}/>
        <div className="touch-thrusters" role="group" aria-label="Directional thrusters">
          {thrusterButtons.map(([direction, label, text]) => <ThrusterButton
            key={direction} direction={direction} label={label} engine={engine}>{text}</ThrusterButton>)}
        </div>
        <button className="bd-boost"
        onPointerDown={e => {e.preventDefault(); engine.current?.focus(); e.currentTarget.setPointerCapture(e.pointerId); engine.current?.boost(true);}}
        onPointerUp={() => engine.current?.boost(false)} onLostPointerCapture={() => engine.current?.boost(false)}
        onPointerCancel={() => engine.current?.boost(false)}>Boost</button></div>}
    </>}
    {stage !== 'ready' && <div className="bd-flight-loading"><div>
      <Icon name="orbit" size={32}/>
      <h1>{stage === 'failed' ? 'Explore the star chart' : 'Preparing flight'}</h1>
      {stage === 'failed' ? <p>3D flight could not start. All destinations are available from the chart.</p> :
        <><p role="status">{stage === 'loading' ? 'Loading flight systems…' : 'Preparing the UFO and galaxy…'}</p><progress aria-label="Flight preparation" max={2} value={stage === 'loading' ? 0 : 1}/></>}
      <div className="bd-actions"><button className="bd-btn bd-primary" onClick={onChart}>Star chart</button><button className="bd-btn bd-secondary" onClick={onExit}>Return to About us</button></div>
    </div></div>}
  </section>;
}
