import {motionAllowed} from './preferences.js';
import {stopQuadrantScroll} from './QuadrantScroll.js';
export const DESKTOP_SLIDE_MS=450;
// Animate the two live React panels; the sticky character is not part of either panel.
export function installDesktopSlide({show,getActive,getScroll,nav,panels,anticipate=()=>{},imageSizes={}}){
 const root=document.documentElement,main=panels[0].parentElement,reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const ac=new AbortController(),opts={signal:ac.signal};let run=null,queued=null,dead=false;
 nav.dataset.navigationRevision='15.30-desktop';
 const clear=()=>{if(!run)return;const r=run;run=null;clearTimeout(r.timer);r.animations.forEach(a=>a.cancel());for(const p of [r.out,r.in,...r.chrome]){p.classList.remove('nav-swipe-out','nav-swipe-preview','nav-swipe-chrome');for(const prop of ['left','top','width','transform','clip-path'])p.style.removeProperty(prop);}root.classList.remove('nav-swiping');delete nav.dataset.slideSelection;for(const b of nav.children)b.classList.remove('nav-slide-target');};
 function commit(r){if(run!==r)return;const {next,targetY}=r;root.classList.add('nav-swipe-commit');clear();show(next,{swipe:true,targetY});requestAnimationFrame(()=>{root.classList.remove('nav-swipe-commit');const pending=queued;queued=null;if(pending!==null&&!dead)navigate(pending);});}
 function navigate(next){if(dead||!Number.isInteger(next)||next<0||next>=panels.length)return;if(run){queued=next===run.next?null:next;return;}const old=getActive();if(next===old)return;stopQuadrantScroll();if(old<0||!motionAllowed()||reduced.matches||!panels[old].animate){show(next,{swipe:true});return;}
  const out=panels[old],incoming=panels[next],rect=out.getBoundingClientRect(),bounds=main.getBoundingClientRect(),fromY=scrollY;
  if(rect.width<1){show(next,{swipe:true});return;}
  const chrome=[nav.parentElement.querySelector(':scope > h1'),nav.parentElement.querySelector(':scope > .sub'),nav].filter(Boolean);
  const base=rect.top+fromY,tail=Math.max(0,document.documentElement.scrollHeight-(rect.bottom+fromY));
  const navNatural=main.getBoundingClientRect().top+fromY-nav.offsetHeight,navTop=nav.getBoundingClientRect().top,sticky=parseFloat(getComputedStyle(nav).top)||0;
  incoming.querySelectorAll('img[data-src]').forEach(im=>{const s=imageSizes[im.dataset.src];if(s){im.width=s[0];im.height=s[1];}});anticipate(next);
  root.classList.add('nav-swiping');out.classList.add('nav-swipe-out');incoming.classList.add('nav-swipe-preview');Object.assign(incoming.style,{left:rect.left+'px',width:rect.width+'px',top:'0px'});
  const h=incoming.offsetHeight,targetY=Math.max(0,Math.min(Math.max(0,base+h+tail-innerHeight),getScroll(next)??0)),y=base-targetY;
  incoming.style.top=y+'px';nav.dataset.slideSelection=String(next);[...nav.children].forEach((b,i)=>b.classList.toggle('nav-slide-target',i===next));
  const dir=next>old?1:-1,W=bounds.width,r={out,in:incoming,chrome,next,targetY,animations:[],timer:0};run=r;
  const timing={duration:DESKTOP_SLIDE_MS,easing:'cubic-bezier(.4,0,.2,1)',fill:'both'};
  // Precompute each clip endpoint: no forced layout in a frame loop. The clip follows the translated panel.
  const frame=(x,top,height)=>({transform:`translate3d(${x}px,0,0)`,clipPath:`inset(${Math.max(0,-top)}px ${Math.max(0,rect.right+x-bounds.right)}px ${Math.max(0,height+top-innerHeight)}px ${Math.max(0,bounds.left-rect.left-x)}px)`});
  r.animations.push(out.animate([frame(0,rect.top,out.offsetHeight),frame(-dir*W,rect.top,out.offsetHeight)],timing));
  r.animations.push(incoming.animate([frame(dir*W,y,h),frame(0,y,h)],timing));
  for(const p of chrome){p.classList.add('nav-swipe-chrome');const delta=p===nav?Math.max(sticky,navNatural-targetY)-navTop:fromY-targetY;r.animations.push(p.animate([{transform:'translate3d(0,0,0)'},{transform:`translate3d(0,${delta}px,0)`}],timing));}
  r.animations[0].finished.then(()=>commit(r),()=>{});r.timer=setTimeout(()=>commit(r),DESKTOP_SLIDE_MS+180);
 }
 const cancel=()=>{queued=null;clear();};
 window.addEventListener('wheel',e=>{if(run)e.preventDefault()},{passive:false,signal:ac.signal});window.addEventListener('resize',()=>{if(run)commit(run)},opts);
 document.addEventListener('fearness:tab',()=>{if(run)cancel()},opts);document.addEventListener('visibilitychange',()=>{if(document.hidden&&run)commit(run)},opts);
 return {navigate,cancel,destroy(){dead=true;ac.abort();cancel()}};
}
