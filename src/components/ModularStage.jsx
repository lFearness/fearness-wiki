import {useEffect,useRef,useState} from 'react';
import {motionAllowed,SETTINGS_EVENT} from '../systems/preferences.js';
import {bodyPosters,stageCaptions,stageZoom} from '../content/stage.js';
import ProtectedText from './ProtectedText.jsx';
export const NAMES=['normal','sobrecarga','rupture','reserva','sem-selo','reserva-sem-selo','rupture-reserva','rupture-sobrecarga'];
export default function ModularStage({index,mobile=false,primary=false,onFailure}){
 const frame=useRef(null),fig=useRef(null),wanted=useRef({}),timer=useRef(0),failed=useRef(false);
 const [loaded,setLoaded]=useState(!mobile),[ready,setReady]=useState(false),[visible,setVisible]=useState(!mobile),[open,setOpen]=useState(false),[presented,setPresented]=useState(index),[busy,setBusy]=useState(false),[faceFailed,setFaceFailed]=useState(false);
 const reportReady=()=>document.dispatchEvent(new Event('fearness:stage-ready'));
 function send(){try{frame.current?.contentWindow?.siteEmbed?.configure(wanted.current)}catch(e){if(!failed.current){failed.current=true;reportReady();onFailure?.(e.message)}}}
 useEffect(()=>{
  const node=fig.current;
  const sync=()=>{const r=node.getBoundingClientRect(),active=!document.hidden&&(!mobile||!!node.closest('section.on'))&&r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight;
    setVisible(!!active);if(active){setLoaded(true);clearTimeout(timer.current);}else if(mobile){setOpen(false);clearTimeout(timer.current);if(!node.closest('section.on')){setLoaded(false);setReady(false);setFaceFailed(false);}else timer.current=setTimeout(()=>{setLoaded(false);setReady(false);setFaceFailed(false)},12000);}};
  const io=new IntersectionObserver(sync,{threshold:[0,.01]});io.observe(node);document.addEventListener('fearness:tab',sync);document.addEventListener('visibilitychange',sync);window.addEventListener('resize',sync);sync();
  return()=>{io.disconnect();clearTimeout(timer.current);document.removeEventListener('fearness:tab',sync);document.removeEventListener('visibilitychange',sync);window.removeEventListener('resize',sync)};
 },[mobile]);
 useEffect(()=>{const listener=e=>{const d=e.detail;if(d?.source!==frame.current?.contentWindow)return;
   if(d.type==='api'){send();}else if(d.type==='ready'){setReady(true);reportReady();}else if(d.type==='state'){const n=NAMES.indexOf(d.name);if(n>=0)setPresented(n);setBusy(d.busy);}else if(d.type==='face-error'){setFaceFailed(true);}else if(d.type==='error'&&!failed.current){failed.current=true;reportReady();onFailure?.(d.message);}};
  window.addEventListener('fearness:modular',listener);const prefs=()=>{wanted.current.motion=motionAllowed();send();};document.addEventListener(SETTINGS_EVENT,prefs);
  return()=>{window.removeEventListener('fearness:modular',listener);document.removeEventListener(SETTINGS_EVENT,prefs)};
 },[onFailure]);
 useEffect(()=>{wanted.current={target:NAMES[index],mobile,visible,motion:motionAllowed(),face:open?'full':mobile?'badge':'hidden'};send();},[index,mobile,visible,open,loaded]);
 useEffect(()=>{if(!loaded||ready)return;const id=setTimeout(()=>{if(!failed.current){failed.current=true;reportReady();onFailure?.('Tempo de preparação modular excedido');}},25000);return()=>clearTimeout(id);},[loaded,ready,onFailure]);
 const toggle=()=>setOpen(v=>!v);
 const close=()=>setOpen(false);
 const onKeyDown=e=>{if(e.key==='Escape'){close();e.preventDefault();}};
 const figure=<figure id={mobile?(primary?'bigf':undefined):'stagefig'} className={mobile?'z'+(primary?' big':''):undefined} ref={fig} data-state={index} data-st={index} data-presented={presented} data-modular-ready={String(ready)} aria-busy={busy||undefined} onClick={mobile?close:undefined}>
  <div className={mobile?'fr modular-frame':'fr sf modular-frame'}>
   <img className="modular-poster" src={bodyPosters[ready?presented:index]} alt="" aria-hidden="true"/>
   {loaded&&<iframe ref={frame} className={'modular-iframe'+(ready?' ready':'')} src="modular-v15/corpo/index.html?v=15.1" title="Animação de Fearness" allow="autoplay" tabIndex={-1} onLoad={send}/>}
   {visible&&faceFailed&&(open||mobile)&&<video className={'modular-face-fallback '+(open?'full':'')} src={stageZoom[presented].vid} poster={stageZoom[presented].img} autoPlay={motionAllowed()&&visible} muted loop playsInline aria-label="Rosto de Fearness"/>}
   {mobile?<button className={'modular-mobile-hotspot'+(open?' enlarged':'')} aria-label={open?'Fechar rosto':'Ampliar rosto'} aria-expanded={open} onClick={e=>{e.stopPropagation();toggle()}} onKeyDown={onKeyDown}/>:<button type="button" className="face-hotspot" aria-label="Ampliar rosto" aria-expanded={open} onMouseEnter={()=>setOpen(true)} onMouseLeave={close} onBlur={close} onClick={()=>setOpen(true)} onKeyDown={e=>{onKeyDown(e);if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle()}}}/>}
  </div>
  {(!mobile||!primary||index!==0||open)&&<figcaption id={mobile?undefined:'stcap'} aria-live="polite"><ProtectedText>{mobile&&open?'Rosto':stageCaptions[presented]}</ProtectedText></figcaption>}
 </figure>;
 return mobile?figure:<aside id="stage" aria-label="Fearness em destaque">{figure}</aside>;
}
