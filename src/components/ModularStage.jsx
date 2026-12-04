import FaceZoomHint from './FaceZoomHint.jsx';
import {yieldWarm} from '../systems/PreloadQueue.js';
import {useEffect,useRef,useState} from 'react';
import {motionAllowed,SETTINGS_EVENT} from '../systems/preferences.js';
import {stageCaptions} from '../content/stage.js';
import ProtectedText from './ProtectedText.jsx';
export const NAMES=['normal','sobrecarga','rupture','reserva','sem-selo','reserva-sem-selo','rupture-reserva','rupture-sobrecarga'];
export const MODULAR_BODY_POSTERS=NAMES.map(name=>`modular-v15/corpo/posters/${name}.webp`);
export const FACE_POSTERS=['normal','sobrecarga','rupture','reserva','normal','reserva','rupture-reserva','rupture-sobrecarga'].map(name=>`modular-v15/rosto/posters/${name}.webp`);
export default function ModularStage({index,mobile=false,primary=false,onFailure}){
 const frame=useRef(null),fig=useRef(null),wanted=useRef({}),timer=useRef(0),failed=useRef(false);
 const [attempt,setAttempt]=useState(0),[staticFallback,setStaticFallback]=useState(false);const retries=useRef(0),retryTimer=useRef(0),generation=useRef(0);
 const recover=message=>{if(failed.current)return;failed.current=true;const node=fig.current;if(node){node.dataset.modularError=String(message);node.dataset.modularStatus='recovering';}console.warn('Fearness: falha modular',message);reportReady();if(retries.current<2){retries.current++;setReady(false);setBodyPresented(null);setBusy(false);setFaceFailed(false);setFacePresented(null);setLoaded(false);const gen=++generation.current;clearTimeout(retryTimer.current);retryTimer.current=setTimeout(()=>{if(gen!==generation.current)return;failed.current=false;setAttempt(x=>x+1);setLoaded(true)},1000*retries.current);}else{setStaticFallback(true);setReady(false);setLoaded(false);setBodyPresented(null);setBusy(false);setFacePresented(null);setFaceFailed(true);if(node)node.dataset.modularStatus='fallback';onFailure?.(message);}};
 const [facePresented,setFacePresented]=useState(null);
 const [bodyPresented,setBodyPresented]=useState(null);
 const [loaded,setLoaded]=useState(!mobile),[ready,setReady]=useState(false),[visible,setVisible]=useState(!mobile),[open,setOpen]=useState(false),[presented,setPresented]=useState(index),[busy,setBusy]=useState(false),[faceFailed,setFaceFailed]=useState(false);
 const reportReady=()=>document.dispatchEvent(new Event('fearness:stage-ready'));
 function send(){try{frame.current?.contentWindow?.siteEmbed?.configure(wanted.current)}catch(e){recover(e.message)}}
 useEffect(()=>{
  const node=fig.current;
  const sync=()=>{const r=node.getBoundingClientRect(),active=!document.hidden&&(!mobile||!!node.closest('section.on,section.nav-swipe-preview'))&&r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight;
    setVisible(!!active);if(active){if(!failed.current)setLoaded(true);clearTimeout(timer.current);}else if(mobile){setOpen(false);setFacePresented(null);clearTimeout(timer.current);timer.current=setTimeout(()=>{setLoaded(false);setReady(false);setBodyPresented(null);setFaceFailed(false)},45000);}};
  const io=new IntersectionObserver(sync,{threshold:[0,.01]});io.observe(node);document.addEventListener('fearness:tab',sync);document.addEventListener('fearness:tab-preview',sync);document.addEventListener('visibilitychange',sync);window.addEventListener('resize',sync);sync();
  return()=>{io.disconnect();clearTimeout(timer.current);document.removeEventListener('fearness:tab',sync);document.removeEventListener('fearness:tab-preview',sync);document.removeEventListener('visibilitychange',sync);window.removeEventListener('resize',sync)};
 },[mobile]);
 useEffect(()=>{const listener=e=>{const d=e.detail;if(d?.source!==frame.current?.contentWindow)return;
   if(d.type==='api'){send();}else if(d.type==='ready'){setReady(true);if(fig.current){fig.current.dataset.modularStatus='ready';delete fig.current.dataset.modularError;}reportReady();}else if(d.type==='body-frame'){setBodyPresented(d.name);}else if(d.type==='state'){const n=NAMES.indexOf(d.name);if(n>=0)setPresented(n);setBusy(d.busy);}else if(d.type==='face-visible'){setFacePresented(d.name);setFaceFailed(false);}else if(d.type==='face-pending'){setFacePresented(null);}else if(d.type==='face-error'){setFacePresented(null);setFaceFailed(true);}else if(d.type==='error'){recover(d.message);}};
  window.addEventListener('fearness:modular',listener);const prefs=()=>{wanted.current.motion=motionAllowed();send();};document.addEventListener(SETTINGS_EVENT,prefs);
  return()=>{window.removeEventListener('fearness:modular',listener);document.removeEventListener(SETTINGS_EVENT,prefs)};
 },[onFailure]);
 useEffect(()=>{wanted.current={target:NAMES[index],mobile,visible,motion:motionAllowed(),face:open?'full':'hidden'};send();},[index,mobile,visible,open,loaded]);
 useEffect(()=>{if(!loaded||ready||!visible)return;const id=setTimeout(()=>recover('Tempo de preparação modular excedido'),45000);return()=>clearTimeout(id);},[loaded,ready,visible,onFailure]);
 useEffect(()=>()=>{generation.current++;clearTimeout(retryTimer.current)},[]);
 useEffect(()=>{if(open)yieldWarm(750);},[open]);
 const toggle=()=>{setFacePresented(null);setOpen(v=>!v);};
 const close=()=>{setFacePresented(null);setOpen(false);};
 const onKeyDown=e=>{if(e.key==='Escape'){close();e.preventDefault();}};
 const bodyMatches=mobile?bodyPresented===NAMES[index]:bodyPresented!==null;
 const showBody=!staticFallback&&ready&&bodyMatches;
 const posterIndex=mobile?index:(ready?presented:index);
 const bodyPoster=!mobile&&posterIndex===0?'modular-v15/corpo/posters/normal-desktop.png':MODULAR_BODY_POSTERS[posterIndex];
 const faceIndex=ready&&!staticFallback?presented:index;
 const faceMatches=facePresented===NAMES[faceIndex];
 const waitingBody=visible&&!staticFallback&&!showBody&&motionAllowed();
 const waitingFace=visible&&open&&!staticFallback&&!faceFailed&&(!ready||!faceMatches)&&motionAllowed();
 const shownIndex=staticFallback?index:presented;
 const caption=mobile&&open?'Rosto':stageCaptions[shownIndex];
 const figure=<figure id={mobile?(primary?'bigf':undefined):'stagefig'} className={(mobile?'z'+(primary?' big':''):'')+(open?' face-zoom-open':'')} ref={fig} data-state={index} data-st={index} data-presented={shownIndex} data-modular-ready={String(ready)} data-static-fallback={String(staticFallback)} data-modular-attempt={attempt} aria-busy={busy||undefined} onClick={mobile?close:undefined}>
  <div className={mobile?'fr modular-frame':'fr sf modular-frame'}>
   <img className="modular-poster" src={bodyPoster} style={{visibility:showBody?'hidden':'visible'}} alt="" aria-hidden="true"/>
   {loaded&&!staticFallback&&<iframe ref={frame} className={'modular-iframe'+(showBody?' ready':'')} key={attempt} src={`modular-v15/corpo/site-15.47.html?v=15.47.2&attempt=${attempt}${new URLSearchParams(window.location.search).get('quality')==='full'?'&quality=full':''}`} title="Animação de Fearness" allow="autoplay" tabIndex={-1} onLoad={send}/>}
   {visible&&open&&(staticFallback||faceFailed||!ready||!faceMatches)&&<img key={FACE_POSTERS[faceIndex]} className={mobile?'modular-mobile-face-preview':'modular-desktop-face-preview'} src={FACE_POSTERS[faceIndex]} alt="Rosto de Fearness" decoding="async"/>}
   {waitingBody&&!waitingFace&&<span className="modular-local-loading body-loading" role="status" aria-label="Preparando animação corporal"/>}
   {waitingFace&&<span className="modular-local-loading face-loading" role="status" aria-label="Preparando animação facial"/>}
   {mobile?<button type="button" className={'modular-mobile-hotspot'+(open?' enlarged':'')} aria-label={open?'Fechar rosto':'Ampliar rosto'} aria-expanded={open} onClick={e=>{e.stopPropagation();toggle()}} onKeyDown={onKeyDown}/>:<button type="button" className="face-hotspot" aria-label="Ampliar rosto" aria-expanded={open} onMouseEnter={()=>setOpen(true)} onMouseLeave={close} onBlur={close} onClick={()=>setOpen(true)} onKeyDown={e=>{onKeyDown(e);if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle()}}}/>}
  </div>
  <figcaption id={mobile?undefined:'stcap'}><span className="stage-caption-name" aria-live="polite"><span className="stage-caption-transition" key={caption}><ProtectedText>{caption}</ProtectedText></span></span><FaceZoomHint mobile={mobile} open={open}/></figcaption>
 </figure>;
 return mobile?figure:<aside id="stage" aria-label="Fearness em destaque">{figure}</aside>;
}
