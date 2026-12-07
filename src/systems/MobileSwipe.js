import {setNavigationBusy} from './interactionBudget.js';
import {motionAllowed} from './preferences.js';
import {stopQuadrantScroll} from './QuadrantScroll.js';
export const TAB_SLIDE_MS=450;
// Prévia horizontal e encaixe do legado, sem duplicar painéis.
export function installMobileSwipe({show,getActive,getScroll,anticipate=()=>{},refresh=()=>{},imageSizes={},desktop=false}){
 const $=s=>document.querySelector(s), tabs=[0,1,2], reduced=matchMedia('(prefers-reduced-motion: reduce)'),dq=matchMedia('(min-width:1000px)'),nav=$('#nav');

 const ac=new AbortController();const listen=(target,event,fn,options={})=>target.addEventListener(event,fn,{...(typeof options==='boolean'?{capture:options}:options),signal:ac.signal});
 const blockTouch=e=>{if(visual?.click&&e.touches.length===1)e.preventDefault()};
 const drain=()=>{const pending=queued;queued=null;if(pending!==null)navigate(pending)};
 const commitTab=(i,opts)=>{if(!desktop)setNavigationBusy(true);document.documentElement.classList.add('nav-swipe-commit');clearVisual();show(i,opts);commitFrame=requestAnimationFrame(()=>{commitFrame=requestAnimationFrame(()=>{commitFrame=0;document.documentElement.classList.remove('nav-swipe-commit');if(!desktop)setNavigationBusy(false);drain()})})};
 const main=document.querySelector('main'),fingers=new Set();let gesture=null,visual=null,suppressUntil=0,queued=null;
 const edge=24,chrome=[document.querySelector('#root h1'),document.querySelector(desktop?'#content>.sub':'#root>.sub'),nav].filter(Boolean);
 let pendingFrame=0,commitFrame=0,desktopFrame=0;
 nav.dataset.navigationRevision='15.29';
 // A seleção visual não altera o painel ativo nem os controles até o encaixe.
 function previewSelection(next){nav.dataset.slideSelection=String(next);[...nav.children].forEach((b,i)=>b.classList.toggle('nav-slide-target',i===next));}
 function clearSelection(){delete nav.dataset.slideSelection;[...nav.children].forEach(b=>b.classList.remove('nav-slide-target'));}
 function clearVisual(){document.removeEventListener('touchmove',blockTouch);if(pendingFrame){cancelAnimationFrame(pendingFrame);pendingFrame=0}if(desktopFrame){cancelAnimationFrame(desktopFrame);desktopFrame=0}if(!visual){if(!desktop&&!document.documentElement.classList.contains('nav-swipe-commit'))setNavigationBusy(false);return;}clearSelection();for(const animation of visual.animations||[])animation.cancel();clearTimeout(visual.timer);if(visual.endNode&&visual.onEnd)visual.endNode.removeEventListener('transitionend',visual.onEnd);document.documentElement.style.removeProperty('--swipe-ms');for(const p of [visual.out,visual.in,...chrome])if(p){p.classList.remove('nav-swipe-out','nav-swipe-preview','nav-swipe-settle','nav-swipe-chrome');for(const prop of ['transform','left','top','width','clip-path'])p.style.removeProperty(prop)}document.documentElement.classList.remove('nav-swiping');visual=null;if(!desktop&&!document.documentElement.classList.contains('nav-swipe-commit'))setNavigationBusy(false);}
 const stopSwipe=()=>{gesture=null;queued=null;clearVisual();if(commitFrame){cancelAnimationFrame(commitFrame);commitFrame=0;document.documentElement.classList.remove('nav-swipe-commit')}if(!desktop)setNavigationBusy(false);};
 function place(v,move){
  v.move=move;v.out.style.transform='translate3d('+move+'px,0,0)';
  if(v.in){v.in.style.transform='translate3d('+(move+v.dir*v.W)+'px,0,0)';chromeAt(v,Math.min(1,Math.abs(move)/v.W));}
  if(desktop){const clip=(p,x,y)=>'inset('+Math.max(0,-y)+'px '+Math.max(0,v.right+x-v.clipRight)+'px '+Math.max(0,p.offsetHeight+y-innerHeight)+'px '+Math.max(0,v.clipLeft-v.left-x)+'px)';v.out.style.clipPath=clip(v.out,move,v.outTop);if(v.in)v.in.style.clipPath=clip(v.in,move+v.dir*v.W,v.inTop);}
 }
 function chromeAt(v,progress){if(!v.in)return;const delta=(v.fromY-v.targetY)*progress;for(const p of chrome){p.classList.add('nav-swipe-chrome');const y=p===nav?v.navDelta*progress:delta;p.style.transform='translate3d(0,'+y+'px,0)'}}
 function render(g,dx,requested=null){
  const dir=dx<0?1:-1,next=requested??(g.tab+dir),W=desktop?main.getBoundingClientRect().width:document.documentElement.clientWidth;
  if(!motionAllowed()||reduced.matches){anticipate(next);return}
  if(visual&&(visual.next!==next||visual.dir!==dir))clearVisual();
  if(!visual){
   if(!desktop)setNavigationBusy(true);
   const out=$('#s'+g.tab),r=out.getBoundingClientRect(),incoming=next>=0&&next<tabs.length?$('#s'+next):null,fromY=scrollY;
   const base=main.getBoundingClientRect().top+fromY+(parseFloat(getComputedStyle(main).paddingTop)||0),navNatural=main.getBoundingClientRect().top+fromY-nav.offsetHeight,sticky=parseFloat(getComputedStyle(nav).top)||0;
   const navTop=nav.getBoundingClientRect().top,tail=Math.max(0,document.documentElement.scrollHeight-(r.bottom+fromY));
   const bounds=main.getBoundingClientRect();
   visual={out,in:incoming,next,dir,W,timer:0,fromY,targetY:fromY,navDelta:0,left:r.left,right:r.right,clipLeft:bounds.left,clipRight:bounds.right,outTop:r.top,inTop:0,click:requested!==null};
   document.documentElement.classList.add('nav-swiping');out.classList.add('nav-swipe-out');if(visual.click)document.addEventListener('touchmove',blockTouch,{passive:false});
   if(incoming){
    // Reservar a geometria das imagens antes de medir a prévia, mesmo sem rede.
    incoming.querySelectorAll('img[data-src]').forEach(im=>{const sz=imageSizes[im.dataset.src];if(sz){im.width=sz[0];im.height=sz[1]}});
    anticipate(next);incoming.classList.add('nav-swipe-preview');incoming.style.left=r.left+'px';incoming.style.width=r.width+'px';incoming.style.top='0px';refresh();
    const limit=Math.max(0,base+incoming.offsetHeight+tail-innerHeight);
    let target=getScroll(next);if(target===null){target=0;if(!desktop&&dq.matches){const h=incoming.querySelector('.hero');if(h)target=base+h.getBoundingClientRect().top-nav.offsetHeight-12}}
    target=Math.max(0,Math.min(limit,target));visual.targetY=target;visual.navDelta=Math.max(sticky,navNatural-target)-navTop;
    const y=base-target;visual.inTop=y;incoming.style.top=y+'px';if(!desktop){incoming.style.clipPath='inset('+Math.max(0,Math.max(sticky,navNatural-target)+nav.offsetHeight-y)+'px 0 0 0)';document.dispatchEvent(new CustomEvent('fearness:tab-preview',{detail:incoming}));}
   }
  }
  const v=visual,move=v.click?0:v.in?Math.max(-W,Math.min(W,dx)):Math.sign(dx)*Math.min(44,Math.abs(dx)*.18);place(v,move);
 }
 function settle(commit,next){
  if(pendingFrame){cancelAnimationFrame(pendingFrame);pendingFrame=0}
  const v=visual;if(!v){if(commit)commitTab(next,{swipe:true});else if(!desktop)setNavigationBusy(false);return}if(!motionAllowed()||reduced.matches){clearVisual();if(commit)commitTab(next,{swipe:true});return}
  if(commit){previewSelection(next);if(!desktop&&nav.contains(document.activeElement)&&document.activeElement!==nav.children[next]&&nav.dataset.input==='pointer')document.activeElement.blur();}
  const distance=Math.abs((commit?-v.dir*v.W:0)-(v.move||0));
  if(distance<1){if(commit)commitTab(next,{swipe:true,targetY:v.targetY});else{clearVisual();drain()}return}
  // Duração proporcional ao percurso restante. Consolidar o quadro inicial antes de animar.
  const ms=v.click?TAB_SLIDE_MS:Math.round(Math.max(145,Math.min(360,150+distance/v.W*215)));
  document.documentElement.style.setProperty('--swipe-ms',ms+'ms');
  void v.out.offsetWidth;
  const nativeDesktop=desktop&&v.click;
  if(!nativeDesktop){v.out.classList.add('nav-swipe-settle');v.in?.classList.add('nav-swipe-settle');chrome.forEach(p=>p.classList.add('nav-swipe-settle'));}
  const done=()=>{if(visual!==v||v.finishing)return;v.finishing=true;clearTimeout(v.timer);requestAnimationFrame(()=>{if(visual!==v)return;if(commit)commitTab(next,{swipe:true,targetY:v.targetY});else{clearVisual();drain()}})};
  v.committing=commit;v.endNode=commit&&v.in?v.in:v.out;v.onEnd=e=>{if(!nativeDesktop&&e.target===v.endNode&&e.propertyName==='transform')done()};v.endNode.addEventListener('transitionend',v.onEnd);
  const endMove=commit?-v.dir*v.W:0;
  if(nativeDesktop){
   // Um relógio único para deslocamento e recorte; não depende de transitionend.
   const startMove=v.move||0;let started=null;
   const step=t=>{desktopFrame=0;if(visual!==v)return;if(started===null)started=t;const p=Math.min(1,(t-started)/ms),e=p*p*(3-2*p);place(v,startMove+(endMove-startMove)*e);if(p<1)desktopFrame=requestAnimationFrame(step);else done();};
   desktopFrame=requestAnimationFrame(step);
  }else place(v,endMove);
  v.timer=setTimeout(()=>{if(visual===v){place(v,endMove);done()}},ms+150);
 }
 function navigate(next){
  if(!Number.isInteger(next)||next<0||next>=tabs.length)return;
  if(commitFrame){queued=next;return;}
  if(visual?.endNode){queued=visual.committing&&next===visual.next?null:next;return;}
  if(next===getActive()){stopSwipe();return;}
  stopQuadrantScroll();stopSwipe();
  if(!motionAllowed()||reduced.matches){show(next,{swipe:true});return;}
  const tab=getActive();if(tab<0||!main){show(next);return;}
  render({tab},next>tab?-1:1,next);settle(true,next);
 }
 listen(window,'wheel',e=>{if(visual?.click)e.preventDefault()},{passive:false});
 listen(window,'keydown',e=>{if(visual?.click&&!e.target.closest?.('button,input,select,textarea,[contenteditable]')&&['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(e.key))e.preventDefault()},{capture:true});
 listen(document,'pointerdown',e=>{
  suppressUntil=0;if(!desktop)nav.dataset.input='pointer';if(desktop||e.pointerType!=='touch'||visual?.endNode||commitFrame)return;fingers.add(e.pointerId);
  if(fingers.size!==1){stopSwipe();return}if(visual)clearVisual();gesture=null;
  if(!main.contains(e.target)||!e.isPrimary||e.clientX<edge||e.clientX>innerWidth-edge)return;
  if(e.target.closest('input,select,textarea,[contenteditable],.ctl,.tgw,.cyc,.sr,.ctr,.sg,.tn,.end-tabbed'))return;
  if(window.getSelection()?.toString())return;
  gesture={id:e.pointerId,x:e.clientX,y:e.clientY,tab:getActive(),locked:false};
 },{capture:true,passive:true});
 listen(nav,'keydown',()=>{nav.dataset.input='keyboard'},{capture:true});
 listen(document,'pointermove',e=>{const g=gesture;if(!g||g.id!==e.pointerId)return;const dx=e.clientX-g.x,dy=e.clientY-g.y;if(!g.locked){if(Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)*1.1){gesture=null;return}if(Math.abs(dx)<12||Math.abs(dx)<Math.abs(dy)*1.5)return;g.locked=true;setNavigationBusy(true)}g.dx=dx;if(!pendingFrame)pendingFrame=requestAnimationFrame(()=>{pendingFrame=0;if(gesture===g)render(g,g.dx)})},{passive:true});
 function finish(e){if(e.pointerType!=='touch')return;fingers.delete(e.pointerId);const g=gesture;if(!g||g.id!==e.pointerId)return;gesture=null;const dx=e.clientX-g.x,dy=e.clientY-g.y,next=g.tab+(dx<0?1:-1),threshold=Math.max(60,Math.min(100,innerWidth*.13));const moved=g.locked||Math.abs(dx)>=threshold&&Math.abs(dx)>Math.abs(dy)*1.65;const commit=e.type==='pointerup'&&!fingers.size&&getActive()===g.tab&&Math.abs(dx)>=threshold&&Math.abs(dx)>Math.abs(dy)*1.45&&next>=0&&next<tabs.length;
  if(moved)suppressUntil=performance.now()+450;if(g.locked&&Number.isFinite(g.dx)&&pendingFrame)render(g,g.dx);if(commit&&(!visual||visual.next!==next))render(g,dx);settle(commit,next);
 }
 listen(document,'pointerup',finish,{capture:true,passive:true});listen(document,'pointercancel',finish,{capture:true,passive:true});
 listen(document,'click',e=>{if(performance.now()<suppressUntil&&e.detail!==0){e.preventDefault();e.stopImmediatePropagation();suppressUntil=0}},true);
 listen(document,'fearness:tab',()=>{if(visual)stopSwipe()});
 listen(window,'blur',()=>{if(!visual?.committing)stopSwipe();fingers.clear();suppressUntil=0});let swipeWidth=innerWidth;listen(window,'resize',()=>{if(innerWidth!==swipeWidth){swipeWidth=innerWidth;stopSwipe()}},{passive:true});listen(document,'visibilitychange',()=>{if(document.hidden){stopSwipe();fingers.clear()}});

return {navigate,cancel:stopSwipe,destroy(){ac.abort();stopSwipe();fingers.clear();}};
}
