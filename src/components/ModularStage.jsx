import {interactionBusy,INTERACTION_EVENT} from '../systems/interactionBudget.js';
import FaceZoomHint from './FaceZoomHint.jsx';
import {yieldWarm} from '../systems/PreloadQueue.js';
import {useEffect,useRef,useState} from 'react';
import {motionAllowed,SETTINGS_EVENT} from '../systems/preferences.js';
import {stageCaptions} from '../content/stage.js';
import ProtectedText from './ProtectedText.jsx';
export const NAMES=['normal','sobrecarga','rupture','reserva','sem-selo','reserva-sem-selo','rupture-reserva','rupture-sobrecarga'];
export const MODULAR_BODY_POSTERS=NAMES.map(name=>`modular-v15/corpo/v6/posters/com-sobretudo/${name}.webp`);
export const FACE_POSTERS=['normal','sobrecarga','rupture','reserva','normal','reserva','rupture-reserva','rupture-sobrecarga'].map(name=>`modular-v15/rosto/posters/${name}.webp`);
let coatVisible=true;
export const COAT_EVENT="fearness:coat-change";
export const getCoatVisible=()=>coatVisible;
export function subscribeCoat(listener){window.addEventListener(COAT_EVENT,listener);return()=>window.removeEventListener(COAT_EVENT,listener);}
export default function ModularStage({index,mobile=false,primary=false,onFailure}){
 const frame=useRef(null),fig=useRef(null),wanted=useRef({}),timer=useRef(0),failed=useRef(false);
 const [attempt,setAttempt]=useState(0),[staticFallback,setStaticFallback]=useState(false);const retries=useRef(0),retryTimer=useRef(0),generation=useRef(0);
 const recover=message=>{if(failed.current)return;failed.current=true;const node=fig.current;if(node){node.dataset.modularError=String(message);node.dataset.modularStatus='recovering';}console.warn('Fearness: falha modular',message);reportReady();if(retries.current<2){retries.current++;setReady(false);setBodyPresented(null);setBusy(false);setFaceFailed(false);setFacePresented(null);setLoaded(false);const gen=++generation.current;clearTimeout(retryTimer.current);const retry=()=>{if(gen!==generation.current)return;if(mobile&&interactionBusy()){retryTimer.current=setTimeout(retry,150);return;}if(mobile&&!fig.current?.closest('section.on'))return;failed.current=false;setAttempt(x=>x+1);setLoaded(true)};retryTimer.current=setTimeout(retry,1000*retries.current);}else{setStaticFallback(true);setReady(false);setLoaded(false);setBodyPresented(null);setBusy(false);setFacePresented(null);setFaceFailed(true);if(node)node.dataset.modularStatus='fallback';onFailure?.(message);}};
 const [coat,setCoat]=useState(()=>coatVisible);
 useEffect(()=>{const sync=()=>{setCoat(coatVisible);setFacePresented(null);};window.addEventListener(COAT_EVENT,sync);sync();return()=>window.removeEventListener(COAT_EVENT,sync);},[]);
 const toggleCoat=e=>{e.stopPropagation();coatVisible=!coatVisible;setFacePresented(null);setCoat(coatVisible);window.dispatchEvent(new Event(COAT_EVENT));};
 const [facePresented,setFacePresented]=useState(null);
 const [bodyPresented,setBodyPresented]=useState(null);
 const [loaded,setLoaded]=useState(!mobile),[ready,setReady]=useState(false),[visible,setVisible]=useState(!mobile),[open,setOpen]=useState(false),[presented,setPresented]=useState(index),[busy,setBusy]=useState(false),[faceFailed,setFaceFailed]=useState(false);
 const reportReady=()=>document.dispatchEvent(new Event('fearness:stage-ready'));
 function send(){try{const w=frame.current?.contentWindow;w?.siteEmbed?.configure({...wanted.current,suspended:mobile&&interactionBusy()});if(w?.fearnessBodyDrawn&&w.modularBody){const snapshot=w.modularBody.snapshot();setReady(true);setBodyPresented(snapshot.body);if(!snapshot.active){const n=NAMES.indexOf(snapshot.body);if(n>=0)setPresented(n);}if(fig.current)fig.current.dataset.modularStatus='ready';reportReady();}}catch(e){recover(e.message)}}
 useEffect(()=>{
  const node=fig.current;
  let loadTimer=0;let activeSection=null;
  const release=()=>{clearTimeout(loadTimer);clearTimeout(timer.current);timer.current=0;generation.current++;clearTimeout(retryTimer.current);failed.current=false;retries.current=0;setLoaded(false);setReady(false);setBodyPresented(null);setBusy(false);const n=NAMES.indexOf(wanted.current.target);if(n>=0)setPresented(n);setFaceFailed(false);setFacePresented(null);};
  const sync=()=>{
    if(mobile&&document.documentElement.classList.contains('nav-swiping'))return;
    const inTab=!mobile||!!node.closest('section.on');
    const r=node.getBoundingClientRect(),active=!document.hidden&&inTab&&r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth;
    setVisible(!!active);clearTimeout(loadTimer);
    if(active){clearTimeout(timer.current);timer.current=0;if(!failed.current&&!interactionBusy())loadTimer=setTimeout(()=>{if(!interactionBusy()&&!document.hidden&&(!mobile||node.closest('section.on')))setLoaded(true);},mobile?160:0);}
    else if(mobile){setOpen(false);setFacePresented(null);if(!inTab){if(activeSection!==false)release();}else if(!timer.current){timer.current=setTimeout(()=>{timer.current=0;release();},12000);}}
    activeSection=inTab;
  };
  const interaction=()=>{if(!mobile)return;if(interactionBusy()){clearTimeout(loadTimer);send();}else{sync();if(node.closest('section.on'))send();}};
  const io=new IntersectionObserver(sync,{threshold:[0,.01]});io.observe(node);document.addEventListener('fearness:tab',sync);document.addEventListener(INTERACTION_EVENT,interaction);document.addEventListener('visibilitychange',sync);window.addEventListener('resize',sync);sync();
  return()=>{io.disconnect();clearTimeout(loadTimer);clearTimeout(timer.current);timer.current=0;document.removeEventListener('fearness:tab',sync);document.removeEventListener(INTERACTION_EVENT,interaction);document.removeEventListener('visibilitychange',sync);window.removeEventListener('resize',sync)};
 },[mobile]);
 useEffect(()=>{const listener=e=>{const d=e.detail;if(d?.source!==frame.current?.contentWindow)return;
   if(d.type==='api'){send();}else if(d.type==='ready'){setReady(true);if(fig.current){fig.current.dataset.modularStatus='ready';delete fig.current.dataset.modularError;}reportReady();}else if(d.type==='body-frame'){setBodyPresented(d.name);}else if(d.type==='state'){const n=NAMES.indexOf(d.name);if(n>=0)setPresented(n);setBusy(d.busy);}else if(d.type==='face-visible'){setFacePresented(d.name);setFaceFailed(false);}else if(d.type==='face-pending'){setFacePresented(null);}else if(d.type==='face-error'){setFacePresented(null);setFaceFailed(true);}else if(d.type==='error'){recover(d.message);}};
  window.addEventListener('fearness:modular',listener);const prefs=()=>{wanted.current.motion=motionAllowed();send();};document.addEventListener(SETTINGS_EVENT,prefs);
  return()=>{window.removeEventListener('fearness:modular',listener);document.removeEventListener(SETTINGS_EVENT,prefs)};
 },[onFailure]);
 useEffect(()=>{wanted.current={target:NAMES[index],mobile,visible,motion:motionAllowed(),face:open?'full':'hidden',coat};send();},[index,mobile,visible,open,loaded,coat]);
 useEffect(()=>{if(!loaded||ready||!visible)return;const id=setInterval(send,500);return()=>clearInterval(id);},[loaded,ready,visible,attempt]);
 useEffect(()=>{if(!loaded||ready||!visible)return;const id=setTimeout(()=>recover('Tempo de preparação modular excedido'),45000);return()=>clearTimeout(id);},[loaded,ready,visible,onFailure]);
 useEffect(()=>()=>{generation.current++;clearTimeout(retryTimer.current)},[]);
 useEffect(()=>{if(open)yieldWarm(750);},[open]);
 const toggle=()=>{setFacePresented(null);setOpen(v=>!v);};
 const close=()=>{setFacePresented(null);setOpen(false);};
 const onKeyDown=e=>{if(e.key==='Escape'){close();e.preventDefault();}};
 const bodyMatches=bodyPresented!==null;
 const showBody=!staticFallback&&ready&&bodyMatches;
 const posterIndex=mobile?index:(ready?presented:index);
 const bodyPoster=coat?MODULAR_BODY_POSTERS[posterIndex]:`modular-v15/corpo/v6/posters/sem-sobretudo/${NAMES[posterIndex]}.webp`;
 const faceIndex=ready&&!staticFallback?presented:index;
 const facePoster=coat?FACE_POSTERS[faceIndex]:FACE_POSTERS[faceIndex].replace('/posters/','/posters/sem-sobretudo/');
 const faceMatches=facePresented===NAMES[faceIndex];
 const waitingBody=visible&&!staticFallback&&!showBody&&motionAllowed();
 const waitingFace=visible&&open&&!staticFallback&&!faceFailed&&(!ready||!faceMatches)&&motionAllowed();
 const shownIndex=staticFallback?index:presented;
 const caption=mobile&&open?'Rosto':stageCaptions[shownIndex];
 const figure=<figure id={mobile?(primary?'bigf':undefined):'stagefig'} className={(mobile?'z'+(primary?' big':''):'')+(open?' face-zoom-open':'')} ref={fig} data-state={index} data-st={index} data-presented={shownIndex} data-static-fallback={String(staticFallback)} data-modular-ready={String(ready)} data-modular-attempt={attempt} aria-busy={busy||undefined} onClick={mobile?close:undefined}>
  <div className={mobile?'fr modular-frame':'fr sf modular-frame'}>
   <img className="modular-poster" src={bodyPoster} style={{visibility:showBody?'hidden':'visible'}} alt="" aria-hidden="true"/>
   {loaded&&!staticFallback&&<iframe ref={frame} className={'modular-iframe'+(showBody?' ready':'')} key={attempt} src={`modular-v15/corpo/v6/index.html?v=15.51.11&attempt=${attempt}${['full','hd','sd','lite'].includes(new URLSearchParams(window.location.search).get('quality'))?'&quality='+new URLSearchParams(window.location.search).get('quality'):''}`} title="Animação de Fearness" allow="autoplay" tabIndex={-1} onLoad={send}/>}
   {visible&&open&&(staticFallback||faceFailed||!ready||!faceMatches)&&<img key={facePoster} className={mobile?'modular-mobile-face-preview':'modular-desktop-face-preview'} src={facePoster} alt="Rosto de Fearness" decoding="async"/>}
   {waitingBody&&!waitingFace&&<span className="modular-local-loading body-loading" role="status" aria-label="Preparando animação corporal"/>}
   {waitingFace&&<span className="modular-local-loading face-loading" role="status" aria-label="Preparando animação facial"/>}
   {mobile?<button type="button" className={'modular-mobile-hotspot'+(open?' enlarged':'')} aria-label={open?'Fechar rosto':'Ampliar rosto'} aria-expanded={open} onClick={e=>{e.stopPropagation();toggle()}} onKeyDown={onKeyDown}/>:<button type="button" className="face-hotspot" aria-label="Ampliar rosto" aria-expanded={open} onMouseEnter={()=>setOpen(true)} onMouseLeave={close} onBlur={close} onClick={()=>setOpen(true)} onKeyDown={e=>{onKeyDown(e);if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle()}}}/>}
   {!open&&<button type="button" className="stage-coat-toggle" disabled={!ready&&!staticFallback} aria-pressed={!coat} aria-label={coat?'Retirar sobretudo':'Recolocar sobretudo'} onClick={toggleCoat}>
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round">
     <path d="M9 3.5 5 5.2 2.5 12.5 6 14l1.1-3.8L6 21h12l-1.1-10.8L18 14l3.5-1.5L19 5.2 15 3.5l-3 2.7L9 3.5Z"/>
     <path d="m9 3.5 1.2 6 1.8-3.3 1.8 3.3L15 3.5M12 9.5V21M8 14.5h2M14 14.5h2"/>
     {!coat&&<path d="M3 3 21 21" strokeWidth="1.8"/>}
    </svg>
   </button>}
  </div>
  <figcaption id={mobile?undefined:'stcap'}><span className="stage-caption-name" aria-live="polite"><span className="stage-caption-transition" key={caption}><ProtectedText>{caption}</ProtectedText></span></span><FaceZoomHint mobile={mobile} open={open}/></figcaption>
 </figure>;
 return mobile?figure:<aside id="stage" aria-label="Fearness em destaque">{figure}</aside>;
}
