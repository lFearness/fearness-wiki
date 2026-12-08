import {motionAllowed} from './preferences.js';
import {stopQuadrantScroll} from './QuadrantScroll.js';

export const DESKTOP_SLIDE_MS = 450;
// Os dois painéis reais permanecem visíveis durante o deslocamento.
export function animateDesktopPanel(panel, direction, out, oldRect) {
 const host=panel?.parentElement;
 if(!host?.isConnected||!out||!oldRect||!motionAllowed()||document.hidden)return ()=>{};
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 if(reduced.matches)return ()=>{};
 const root=document.documentElement, ac=new AbortController(), opts={signal:ac.signal};
 const rect=panel.getBoundingClientRect(), distance=rect.width;
 if(!distance)return ()=>{};
 const hostRect=host.getBoundingClientRect();
 const saved=[];
 const set=(el,k,v)=>{saved.push([el,k,el.style.getPropertyValue(k),el.style.getPropertyPriority(k)]);el.style.setProperty(k,v,'important');};
 let done=false,timer=0,animations=[];
 const clear=()=>{if(done)return;done=true;ac.abort();clearTimeout(timer);for(const a of animations)a.cancel();for(const [el,k,v,p] of saved.reverse()){if(v)el.style.setProperty(k,v,p);else el.style.removeProperty(k);}root.classList.remove('nav-swiping');out.classList.remove('nav-swipe-out');delete panel.dataset.desktopSliding;};
 root.classList.add('nav-swiping');out.classList.add('nav-swipe-out');panel.dataset.desktopSliding=String(direction);
 set(host,'position','relative');set(host,'overflow-x','clip');set(host,'overflow-y','visible');
 set(out,'display','flow-root');set(out,'position','absolute');set(out,'margin','0');set(out,'width',`${rect.width}px`);set(out,'left',`${rect.left-hostRect.left}px`);set(out,'top',`${oldRect.top-hostRect.top}px`);set(out,'pointer-events','none');
 // A stationary viewport clips the strip, not each panel individually.
 const left=rect.left-hostRect.left, right=hostRect.right-rect.right;
 set(host,'clip-path',`inset(-10000px ${Math.max(0,right)}px -10000px ${Math.max(0,left)}px)`);
 const timing={duration:DESKTOP_SLIDE_MS,easing:'cubic-bezier(.25,.46,.45,.94)',fill:'both'};
 try {
   animations=[out.animate([{transform:'translateX(0)'},{transform:`translateX(${-direction*distance}px)`}],timing),panel.animate([{transform:`translateX(${direction*distance}px)`},{transform:'translateX(0)'}],timing)];
   // Both panels share a timeline origin, so their adjoining edges never separate.
   const start=document.timeline.currentTime;
   if(start!==null)for(const animation of animations)animation.startTime=start;
   animations[1].finished.then(clear,clear);
 }catch(_){clear();return clear;}
 timer=setTimeout(clear,DESKTOP_SLIDE_MS+160);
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
