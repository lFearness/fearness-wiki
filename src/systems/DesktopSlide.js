import {motionAllowed} from './preferences.js';
import {stopQuadrantScroll} from './QuadrantScroll.js';

export const DESKTOP_SLIDE_MS=300;
const EXIT_MS=100, ENTER_MS=DESKTOP_SLIDE_MS-EXIT_MS;

// Apenas o painel de conteúdo se move. Sem cópias, prévias fixas ou reparenting.
export function installDesktopSlide({show,getActive,nav,panels,anticipate=()=>{}}){
 const root=document.documentElement,reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const ac=new AbortController(),opts={signal:ac.signal};
 let run=null,dead=false,committing=false;
 nav.dataset.navigationRevision='desktop-short-slide-v1';
 const canMove=()=>motionAllowed()&&!reduced.matches&&!document.hidden;
 function clear(){
  const r=run;run=null;
  if(r){clearTimeout(r.timer);r.animation?.cancel();r.panel?.classList.remove('nav-swipe-out');}
  root.classList.remove('nav-swiping');delete nav.dataset.slideSelection;
  for(const b of nav.children)b.classList.remove('nav-slide-target');
 }
 function activate(i){
  committing=true;
  try{show(i,{swipe:true});}finally{committing=false;}
 }
 function phase(r,panel,frames,duration,done){
  r.panel=panel;
  let settled=false;
  const finish=()=>{if(settled||run!==r)return;settled=true;clearTimeout(r.timer);r.animation?.cancel();r.animation=null;done();};
  try{
   r.animation=panel.animate(frames,{duration,easing:'cubic-bezier(.22,.7,.25,1)',fill:'both'});
   r.animation.finished.then(finish,()=>{});
   r.timer=setTimeout(finish,duration+100);
  }catch(_){finish();}
 }
 function navigate(next){
  if(dead||!Number.isInteger(next)||next<0||next>=panels.length)return;
  if(run?.next===next)return;
  clear();
  const old=getActive();if(next===old)return;
  stopQuadrantScroll();anticipate(next);
  const out=panels[old],incoming=panels[next];
  if(!canMove()||!out?.animate||!incoming?.animate||out.getBoundingClientRect().width<1){activate(next);return;}
  const dir=next>old?1:-1;
  const distance=Math.min(52,Math.max(24,Math.round(out.getBoundingClientRect().width*.06)));
  const r={next,panel:out,animation:null,timer:0};run=r;
  root.classList.add('nav-swiping');out.classList.add('nav-swipe-out');
  nav.dataset.slideSelection=String(next);
  [...nav.children].forEach((b,i)=>b.classList.toggle('nav-slide-target',i===next));
  phase(r,out,[{transform:'translate3d(0,0,0)',opacity:1},{transform:`translate3d(${-dir*distance*.65}px,0,0)`,opacity:.15}],EXIT_MS,()=>{
   out.classList.remove('nav-swipe-out');activate(next);
   if(run!==r)return;
   if(!canMove()){clear();return;}
   phase(r,incoming,[{transform:`translate3d(${dir*distance}px,0,0)`,opacity:.25},{transform:'translate3d(0,0,0)',opacity:1}],ENTER_MS,clear);
  });
 }
 function finishNow(){if(!run)return;const next=run.next;clear();if(next!==getActive())activate(next);}
 window.addEventListener('resize',finishNow,opts);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)finishNow()},opts);
 reduced.addEventListener('change',()=>{if(reduced.matches)finishNow()},opts);
 document.addEventListener('fearness:preferences',()=>{if(!motionAllowed())finishNow()},opts);
 document.addEventListener('fearness:tab',()=>{if(!committing)clear()},opts);
 return {navigate,cancel:clear,destroy(){dead=true;ac.abort();clear();delete nav.dataset.navigationRevision;}};
}
