import {motionAllowed} from './preferences.js';
import {stopQuadrantScroll} from './QuadrantScroll.js';

export const DESKTOP_SLIDE_MS = 360;
// A animação desloca o contêiner de leitura real (main), não o painel que
// acaba de sair de display:none. A posição inicial é pintada antes da transição.
export function animateDesktopPanel(panel, direction) {
 const host=panel?.parentElement;
 if(!host?.isConnected||!motionAllowed()||document.hidden)return ()=>{};
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 if(reduced.matches)return ()=>{};
 const root=document.documentElement, ac=new AbortController(), opts={signal:ac.signal};
 const distance=Math.min(100,Math.max(48,Math.round(host.getBoundingClientRect().width*.12)));
 const saved=['translate','transition','will-change','opacity'].map(k=>[k,host.style.getPropertyValue(k),host.style.getPropertyPriority(k)]);
 let f1=0,f2=0,timer=0,done=false;
 const clear=()=>{
   if(done)return;done=true;ac.abort();cancelAnimationFrame(f1);cancelAnimationFrame(f2);clearTimeout(timer);
   for(const [k,v,p] of saved){if(v)host.style.setProperty(k,v,p);else host.style.removeProperty(k);}
   root.classList.remove('nav-swiping');delete panel.dataset.desktopSliding;
 };
 root.classList.add('nav-swiping');panel.dataset.desktopSliding=String(direction);
 host.style.setProperty('will-change','translate, opacity');
 host.style.setProperty('transition','none','important');
 host.style.setProperty('translate',`${direction*distance}px 0`,'important');
 host.style.setProperty('opacity','.72','important');
 // Força cálculo da posição inicial; dois quadros garantem que ela seja exibida.
 void host.getBoundingClientRect();
 f1=requestAnimationFrame(()=>{f2=requestAnimationFrame(()=>{
   if(done)return;
   host.style.setProperty('transition',`translate ${DESKTOP_SLIDE_MS}ms cubic-bezier(.22,.75,.25,1), opacity ${DESKTOP_SLIDE_MS}ms ease-out`,'important');
   host.style.setProperty('translate','0px 0','important');host.style.setProperty('opacity','1','important');
   timer=setTimeout(clear,DESKTOP_SLIDE_MS+160);
 });});
 host.addEventListener('transitionend',e=>{if(e.target===host&&e.propertyName==='translate')clear();},opts);
 window.addEventListener('resize',clear,opts);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();},opts);
 reduced.addEventListener('change',()=>{if(reduced.matches)clear();},opts);
 document.addEventListener('fearness:preferences',()=>{if(!motionAllowed())clear();},opts);
 return clear;
}
export function installDesktopSlide({show,getActive,nav,panels,anticipate=()=>{}}){
 let dead=false;nav.dataset.navigationRevision='desktop-main-slide-v3';
 return {navigate(next){if(dead||!Number.isInteger(next)||next<0||next>=panels.length||next===getActive())return;
 stopQuadrantScroll();show(next,{swipe:true});try{anticipate(next);}catch(_){}},cancel(){},destroy(){dead=true;delete nav.dataset.navigationRevision;}};
}
