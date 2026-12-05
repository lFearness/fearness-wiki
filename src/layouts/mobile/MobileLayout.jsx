import {installScrollBudget} from '../../systems/interactionBudget.js';
import ProtectedText from '../../components/ProtectedText.jsx';
import { characterIntro,powerIntro,overloadIntro,overloadBarNote,ruptureIntro,ruptureBarNote } from '../../content/sections.js';
import css from '../../styles/mobile.css?inline';
import {useLayoutStyle} from '../../hooks/useLayoutStyle.js';
import {motionAllowed} from '../../systems/preferences.js';
import { useCallback,useEffect,useMemo,useRef } from 'react';
import { useVisualState } from '../../context/VisualStateContext.jsx';
import { mobileTabs } from '../../content/tabs.js';
import { deriveMobileTargets } from '../../systems/visualState.js';
import { useTabs } from '../../hooks/useTabs.js';
import { installBackgroundFx } from '../../systems/BackgroundFx.js';
import { installPreloadQueue } from '../../systems/PreloadQueue.js';
import { installContentKeys } from '../../systems/ContentKeys.js';
import { installMobileSwipe } from '../../systems/MobileSwipe.js';
import { installTouchZoom } from '../../systems/TouchZoom.js';
import { configureQuadrants,installQuadrantMetrics } from '../../systems/QuadrantGroup.js';
import { createReserveBars } from '../../systems/ReserveBars.js';
import QuadrantGrid from '../desktop/QuadrantGrid.jsx';
import CyclePanel from '../desktop/CyclePanel.jsx';
import EyeDynamics from '../desktop/EyeDynamics.jsx';
import SealPanel from '../desktop/SealPanel.jsx';
import Key from '../../components/Key.jsx';
import MobileBody from './MobileBody.jsx';
import media from '../../systems/data/media.mobile.js';
import { eyesPower,eyesMask,eyesPowerHint,eyesMaskHint } from '../../content/power.js';
import { eyeVideos,maskVideos } from '../../systems/data/media.shared.js';
const motion=motionAllowed;
const Grid=QuadrantGrid;
const Pic=({name,alt})=>{const src=`assets/img/${name}.webp`,s=media.imageSizes[src];return <figure className="z"><div className="fr"><img loading="lazy" decoding="async" src={src} alt={alt} width={s?.[0]} height={s?.[1]}/></div><figcaption>{alt}</figcaption></figure>};
function Mobile(){
 const [state,dispatch]=useVisualState(),navRef=useRef(null),mainRef=useRef(null),p0=useRef(null),p1=useRef(null),p2=useRef(null),swipe=useRef(null);
 const bodies=deriveMobileTargets(state);
 const panelRefs=useMemo(()=>[p0,p1,p2],[]),onChange=useCallback(i=>dispatch({activeTab:i}),[dispatch]);
 const {show,onKeyDown,active,scrolls}=useTabs({count:3,onChange,navRef,panelRefs,mobile:true,initial:state.activeTab});
 const navigate=useCallback((i,opts)=>{swipe.current?.cancel();show(i,opts)},[show]);
 const viewBody=i=>{swipe.current?.cancel();show(i,{targetY:0});requestAnimationFrame(()=>{const el=document.querySelector(`#s${i} .hero`);el?.scrollIntoView({block:"start",behavior:"smooth"})})};
 useEffect(()=>{
  configureQuadrants({isDesktop:()=>false,motion});const metrics=installQuadrantMetrics(mainRef.current),bars=createReserveBars(mainRef.current,{motion});
  const nav=navRef.current,navHeight=()=>document.documentElement.style.setProperty('--nh',nav.offsetHeight+'px');const ro=new ResizeObserver(navHeight);ro.observe(nav);navHeight();
  const queue=installPreloadQueue(media,{mobile:true}),scrollBudget=installScrollBudget();
  swipe.current=installMobileSwipe({show,anticipate:i=>queue.anticipate(i),getActive:()=>active.current,getScroll:i=>scrolls.current[i],imageSizes:media.imageSizes,refresh:metrics.refresh});
  const fx=installBackgroundFx({mobile:true}),keys=installContentKeys({show:navigate,count:3,nav}),touch=installTouchZoom(mainRef.current);
  document.addEventListener('fearness:tab',metrics.refresh);return()=>{document.removeEventListener('fearness:tab',metrics.refresh);swipe.current?.destroy();swipe.current=null;queue.destroy();scrollBudget();touch();keys();fx();ro.disconnect();bars.destroy();metrics.destroy()};
 },[show,navigate,active,scrolls]);
 return <><div id="bg"/><h1 translate="no"><span data-startup-title>FEARNESS</span></h1><p className="sub"><span data-startup-subtitle>O Fragmento Funesto</span></p>
 <nav id="nav" ref={navRef} role="tablist" aria-label="Seções de Fearness" onKeyDown={onKeyDown}>{mobileTabs.map((t,i)=><button key={t} id={'tab'+i} role="tab" aria-controls={'s'+i} aria-selected="false" tabIndex={-1} translate={t==='Poder'?'no':undefined} onClick={()=>swipe.current?swipe.current.navigate(i):navigate(i)}>{t}</button>)}</nav>
 <main ref={mainRef}>
 <section id="s0" ref={p0} role="tabpanel" aria-labelledby="tab0"><h2 translate="no">Fearness</h2><div className="hero"><div className="hl"><MobileBody index={bodies.character} primary/></div><div className="hr"><Grid id="qib"/><h3>Quem é <span translate="no">Fearness</span></h3><Key>{characterIntro}</Key><Grid id="q0"/></div></div><h3>Outras vistas</h3><div className="g3" style={{gridTemplateColumns:'repeat(2,1fr)',maxWidth:640,margin:'auto'}}><Pic name="lado" alt="Lado"/><Pic name="costas" alt="Costas"/></div><h3>Aparência e vestimenta</h3><Grid id="q0b"/></section>
 <section id="s1" ref={p1} role="tabpanel" aria-labelledby="tab1"><h2 translate="no">Forsaken</h2><h3>Os pilares do poder</h3><Key>{powerIntro}</Key><Grid id="q1"/><CyclePanel/><h3>Sobrecarga</h3><Key>{overloadIntro}</Key><div id="b2"/><p style={{color:'var(--mut)',fontSize:'.85rem'}}><ProtectedText>{overloadBarNote}</ProtectedText></p><Grid id="q2"/><h3 style={{textAlign:'center'}}>Dinamismo dos olhos</h3><EyeDynamics id="eyeP" family="olhos" items={eyesPower} urls={eyeVideos} hint={eyesPowerHint} onTarget={n=>dispatch({energy:n})}/><button className="abtn view-body" onClick={()=>viewBody(0)}>Ver Fearness {['','em Reserva','em Sobrecarga'][state.energy]} →</button></section>
 <section id="s2" ref={p2} role="tabpanel" aria-labelledby="tab2"><h2 translate="no">Rupture</h2><div className="hero rupture-body"><div className="hl"><MobileBody index={bodies.rupture}/></div></div><p className="key"><ProtectedText>{ruptureIntro}</ProtectedText></p><Grid id="qor"/><h3 translate="no">Selo</h3><SealPanel shortEquation/><h3>Barra de reserva</h3><div id="b3"/><p style={{color:'var(--mut)',fontSize:'.85rem'}}><ProtectedText>{ruptureBarNote}</ProtectedText></p><Grid id="q3"/><h3>Mudanças visuais</h3><Grid id="q3b"/><h3 style={{textAlign:'center'}}>Dinamismo dos olhos</h3><EyeDynamics id="eyeR" family="mascara" items={eyesMask} urls={maskVideos} hint={eyesMaskHint} onTarget={n=>dispatch({maskEnergy:n})}/><button className="abtn view-body" onClick={()=>viewBody(2)}>Ver Rupture {['','em Reserva','em Sobrecarga'][state.maskEnergy]} ↑</button></section>
 </main></>
}
export default function MobileLayout(){useLayoutStyle(css,'mobile');return <Mobile/>}
