import { useFestival } from '../context/FestivalContext';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { accessibleDestinations } from './destinations';
import { useMotion } from '../context/MotionContext';
import FlightDeck from './FlightDeck';
import Icon from './Icon';
import StarStage from './StarStage';
import { disposeScene } from './disposeScene';

import { destinationModules } from '../destinationModules';

const About = lazy(destinationModules['/about']);

function Planet({ destination }) {
  return <span aria-hidden="true" className={'bd-planet bd-planet-' + destination.kind} style={{ '--planet': destination.color }}><i /></span>;
}

function Dialog({ title, onClose, children, className = '' }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return <dialog ref={ref} className={'bd-dialog ' + className} aria-labelledby="dialog-title" onCancel={e => { e.preventDefault(); onClose(); }}
    onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
    <div className="bd-dialog-inner">
      <div className="bd-dialog-head"><h2 id="dialog-title">{title}</h2><button type="button" aria-label="Close dialog" className="bd-icon-btn" onClick={onClose}><Icon name="close"/></button></div>
      {children}
    </div>
  </dialog>;
}

const controls = [
  ['W / S or ↑ / ↓', 'Throttle forward / reverse'],
  ['A / D or ← / →', 'Turn left / right'],
  ['Scroll up / down', 'Fly forward / reverse'],
  ['Drag', 'Turn, climb or descend'],
  ['Right-drag', 'Aim the UFO'],
  ['R / F', 'Pitch up / down'],
  ['Q / E', 'Slide left / right'],
  ['Page Up / Page Down', 'Climb / descend'],
  ['Space', 'Boost forward'],
  ['Enter', 'Land at a nearby destination'],
];

const touchControls = [
  ['Stick up / down', 'Fly forward / reverse'],
  ['Stick left / right', 'Turn left / right'],
  ['Hold Left / Right', 'Slide sideways'],
  ['Hold Up / Down', 'Climb / descend'],
  ['Drag the view', 'Steer the UFO'],
  ['Tap a planet', 'Aim at that destination'],
  ['Hold Boost', 'Accelerate forward'],
];

export default function Galaxy({ staticView = false }) {
  const { data: fest } = useFestival();
  const { hash, pathname, state: historyState } = useLocation();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const places = useMemo(() => accessibleDestinations(user, isAdmin), [user, isAdmin]);
  const { playing } = useMotion();
  const flight = !staticView && hash === '#flight';
  const [introOpen, setIntroOpen] = useState(() => !staticView && !!document.getElementById('dimension-intro')?.open);
  useEffect(() => {
    if (!introOpen) return;
    const intro = document.getElementById('dimension-intro');
    const resume = () => setIntroOpen(false);
    if (!intro?.open) { resume(); return; }
    intro.addEventListener('close', resume);
    return () => intro.removeEventListener('close', resume);
  }, [introOpen]);
  const [course, setCourse] = useState(() => historyState?.course ? {id:historyState.course} : null);
  const [dialog, setDialog] = useState(!staticView && hash === '#chart' ? 'chart' : null);
  const [phase, setPhase] = useState('idle');
  const launchRef = useRef(null), trip = useRef(null);

  function releaseTrip() {
    const job = trip.current;
    if (!job) return;
    job.abort.abort();
    disposeScene(job.vehicle);
    trip.current=null;
  }
  useEffect(() => releaseTrip, []);
  function handoff() {
    const job=trip.current;
    if (!job?.crossed || !job.vehicle || job.handedOff) return;
    job.handedOff=true;
    setPhase('idle');
    navigate({pathname,hash:'#flight'},{state:{course:job.destination}});
  }
  function crossed() {
    if (!trip.current) return;
    trip.current.crossed=true;
    setPhase('crossed');
    handoff();
  }
  function launch(destination=null) {
    setDialog(null);
    if (flight) {setCourse(destination ? {id:destination.id} : null);return;}
    if (trip.current?.handedOff) releaseTrip();
    if (trip.current) return;
    const job={abort:new AbortController(), destination:destination?.id, crossed:false, vehicle:null, handedOff:false,
      takeVehicle() {const model=this.vehicle;this.vehicle=null;return model;}};
    trip.current=job;
    setCourse(destination ? {id:destination.id} : null);
    setPhase('entering');
    window.scrollTo({top:0,behavior:'instant'});
    import('./ufo').then(module=>module.loadUfo({signal:job.abort.signal})).then(vehicle=>{
      if (trip.current!==job) {disposeScene(vehicle);return;}
      job.vehicle=vehicle;handoff();
    }).catch(()=>{
      if (trip.current!==job) return;
      releaseTrip();setPhase('failed');
    });
    // The flight module can compile while the camera is passing through the core.
    import('./flight').catch(()=>{});
  }
  useEffect(()=>{
    if (!staticView && hash==='#enter') launch();
  },[staticView,hash]);
  function leave() {
    releaseTrip();setPhase('idle');setCourse(null);
    navigate(pathname,{replace:true});
    requestAnimationFrame(()=>launchRef.current?.focus({preventScroll:true}));
  }
  const entering=phase==='entering' || phase==='crossed';

  return <div className="bd-galaxy">
    {flight ? <FlightDeck places={places} course={course} prepared={trip.current} paused={introOpen || !!dialog} motionEnabled={playing} onExit={leave}
      onChart={()=>setDialog('chart')} onHelp={()=>setDialog('help')}/> : <>
      <section className={'bd-hero star-opening' + (entering ? ' star-crossing' : '')} aria-labelledby="galaxy-title">
        <div className="star-sky" aria-hidden="true"/>
        <StarStage staticView={staticView} entering={entering} paused={introOpen || !!dialog} onActivate={()=>launch()} onCrossed={crossed}/>
        <div className="bd-hero-inner">
          <div className="bd-intro-copy">
            <div className="bd-eyebrow"><span/>{fest?.tagline}</div>
            <h1 id="galaxy-title"><span className="xpecto-lettering">{fest?.name || "XPECTO"}</span></h1>
            <p>Pilot a UFO through the core or choose your destination on the star chart.</p>
            <div className="bd-actions">
              {staticView ? <a className="bd-btn bd-primary core-launch" href="#enter"><Icon name="orbit"/>Enter the core</a> :
                <button className="bd-btn bd-primary core-launch" ref={launchRef} onClick={()=>launch()} disabled={entering}><Icon name="orbit"/>{entering ? 'Crossing the core…' : 'Enter the core'}</button>}
              <a href="#festival" className="bd-btn bd-secondary" onClick={staticView ? undefined : e=>{
                e.preventDefault();document.getElementById('festival')?.scrollIntoView({behavior:playing?'smooth':'instant'});
              }}>About the fest</a>
            </div>
            {phase==='failed' && <p className="star-status" role="status">The UFO could not load. Try entering again or open a destination from the star chart.</p>}
            {entering && <div className="star-transit-actions" role="status">
              {phase==='crossed' ? 'Preparing your UFO…' : <button onClick={crossed}>Skip transition</button>}
              <button onClick={()=>{releaseTrip();setPhase('idle');setDialog('chart');}}>Open star chart</button>
            </div>}
          </div>
          {staticView ? <a className="bd-help-link" href="#chart"><Icon name="chart" size={16}/>Star chart</a> :
            <button className="bd-help-link" onClick={()=>setDialog('chart')}><Icon name="chart" size={16}/>Star chart</button>}
          <div className="star-input-hint"><Icon name="target" size={17}/><span>Drag to orbit · <b className="desktop-hint">Scroll up over the core to enter</b><b className="touch-hint">Pinch out to enter</b></span></div>
        </div>
      </section>
      <section className="bd-festival" id="festival" data-entry={pathname === '/about' || hash === '#festival' || undefined} aria-label="About Xpecto">
        {staticView ? <a href="/about">About Xpecto at IIT Mandi</a> :
          <Suspense fallback={<p>Loading festival information…</p>}><About embedded/></Suspense>}
      </section>
      <section className="bd-destinations" aria-labelledby="dest-title"><div className="bd-content">
        <div className="bd-section-head"><h2 id="dest-title">Destinations</h2>{staticView ? <a href="#chart" className="bd-text-btn"><Icon name="grid" size={15}/>View star chart</a> : <button onClick={() => setDialog('chart')} className="bd-text-btn"><Icon name="grid" size={15}/>View star chart</button>}</div>
        <div className="bd-cards">{places.slice(0,3).map(d => <Link key={d.id} to={d.path} className={'bd-card card-' + d.kind} style={{'--planet':d.color}}>
          <Planet destination={d}/><div><h3>{d.section}</h3></div>
          <Icon name="target" size={17}/>
        </Link>)}</div>
        {staticView && <nav id="chart" className="bd-early-chart" aria-label="Destination links">{places.map(d => <Link to={d.path} key={d.id}>{d.section}</Link>)}</nav>}
      </div></section>
    </>}
    {dialog === 'chart' && <Dialog title="Star chart" onClose={() => setDialog(null)}>
      <p>Open a destination directly or plot a course to fly there.</p>
      <div className="bd-chart-list">{places.map(d => <div className="bd-chart-row" key={d.id}>
        <Link to={d.path}><Planet destination={d}/><span><small>{d.title}</small><strong>{d.section}</strong></span></Link>
        <button aria-label={'Plot course to ' + d.section} onClick={() => launch(d)}><Icon name="flight" size={15}/>Plot course</button>
      </div>)}</div>
    </Dialog>}
    {dialog === 'help' && <Dialog title="Flight controls" onClose={() => setDialog(null)}>
      {[['laptop',controls],['touch',touchControls]].map(([device, bindings]) => <dl key={device} className={'bd-controls controls-' + device}>
        {bindings.map(([key,action]) => <div key={key}><dt><kbd>{key}</kbd></dt><dd>{action}</dd></div>)}
      </dl>)}
      <p>Pick Autopilot for a guided landing, or open a destination from the star chart.</p>
      <div className="star-credits">Model credits
        {['gateway','ufo','information','model'].map((name,i)=><a className="bd-credit" href={'/'+name+'-credits.txt'} target="_blank" rel="noreferrer" key={name}>{['Gateway model','UFO','Spiral model','Gravity Warp'][i]}</a>)}
      </div>
    </Dialog>}
  </div>;
}
