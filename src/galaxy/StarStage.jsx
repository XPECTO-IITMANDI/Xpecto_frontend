import { useEffect, useRef, useState } from 'react';

import { useMotion } from '../context/MotionContext';

export default function StarStage({ staticView, entering, paused, onActivate, onCrossed }) {
  const canvas = useRef(null), stage = useRef(null);
  const latest = useRef({});
  const [state, setState] = useState('loading');
  const [zoom, setZoom] = useState(0);
  const { playing } = useMotion();
  latest.current = {playing,entering,paused,onActivate,onCrossed};

  useEffect(() => {
    if (staticView) return;
    let active=true;
    function unavailable() {
      if (!active) return;
      stage.current?.dispose(); stage.current=null;
      setState('fallback');
      if (latest.current.entering) latest.current.onCrossed();
    }
    import('./gateway').then(({openGateway})=>{
      if (!active) return;
      stage.current=openGateway(canvas.current,{
        motionEnabled:()=>latest.current.playing,
        onActivate:()=>latest.current.onActivate(),
        onCrossed:()=>latest.current.onCrossed(),
        onReady:()=>{
          if (!active) return;
          setState('ready');
          if (latest.current.entering) stage.current?.enter();
        },
        onUnavailable:unavailable,
        onZoom:setZoom,
      });
      stage.current.pause(latest.current.paused);
    }).catch(unavailable);
    return ()=>{active=false;stage.current?.dispose();stage.current=null;};
  },[staticView]);
  useEffect(()=>{stage.current?.pause(paused);},[paused,playing]);
  useEffect(()=>{
    if (!entering) {stage.current?.reset();return;}
    if (state==='ready') stage.current?.enter();
    if (state==='fallback') latest.current.onCrossed();
  },[entering,state]);
  return <div className={'star-stage star-'+state} data-gateway={state}>
    <div className="star-poster" aria-hidden="true"/>
    {!staticView && <canvas ref={canvas} className="star-canvas" tabIndex={0}
      aria-label="Festival gateway. Drag to orbit. Scroll up over the central sphere, pinch out, or press Enter to cross the gateway."/>}
    {zoom>0 && !entering && <output className="star-zoom">Core approach {zoom}%</output>}
  </div>;
}
