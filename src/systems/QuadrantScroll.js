// Desktop: acompanha a geometria real do conteúdo a cada quadro, sem saltos de scroll anchoring.
export function openScrollTarget({top,bottom,viewport,current,offset=84}){
 const usableBottom=viewport-24;
 if(bottom<=usableBottom&&top>=offset)return current;
 if(top<offset)return Math.max(0,current+top-offset);
 // Para conteúdo curto, desloca só o necessário; longo: mantém o cabeçalho legível.
 return Math.max(0,current+Math.min(Math.max(0,bottom-usableBottom),top-offset));
}
export const QUADRANT_DURATION=700;
export const scrollEase=t=>{const u=Math.max(0,Math.min(1,t));return u*u*(3-2*u);};
let cancel=()=>{};
export function stopQuadrantScroll(){cancel();}
export function followQuadrant(card,{opening,record,motion,detail,mobile=false}){
 if(mobile)return followMobileQuadrant(card,{opening,record,motion,detail});
 stopQuadrantScroll();if(!card?.isConnected)return;
 const root=document.documentElement,initial=scrollY,offset=Math.max(84,(document.querySelector('#nav')?.getBoundingClientRect().bottom||0)+12);
 // Guarda a posição anterior em relação ao cartão, não um número global de pixels.
 const previousOffset=record?.offset??offset;
 let raf=0,dead=false,start=null,last=null,prev=initial;const duration=motion?QUADRANT_DURATION+230:0;
 root.classList.add('quadrant-follow');
 const abort=()=>{if(dead)return;dead=true;cancelAnimationFrame(raf);root.classList.remove('quadrant-follow');window.removeEventListener('wheel',abort,true);window.removeEventListener('touchstart',abort,true);window.removeEventListener('keydown',key,true);document.removeEventListener('fearness:tab',abort);};
 const key=e=>{if(['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(e.key))abort();};
 window.addEventListener('wheel',abort,{capture:true,passive:true});window.addEventListener('touchstart',abort,{capture:true,passive:true});window.addEventListener('keydown',key,true);document.addEventListener('fearness:tab',abort);cancel=abort;
 const tick=now=>{if(dead||!card.isConnected||!card.closest('section.on'))return abort();start??=now;const dt=last===null?16.7:Math.min(50,Math.max(1,now-last));last=now;
  const r=card.getBoundingClientRect(),d=detail?.isConnected?detail.getBoundingClientRect():null;
  const absoluteTop=r.top+scrollY,absoluteBottom=Math.max(r.bottom,d?.bottom??r.bottom)+scrollY;
  const target=opening?openScrollTarget({top:absoluteTop-initial,bottom:absoluteBottom-initial,viewport:innerHeight,current:initial,offset}):Math.max(0,absoluteTop-previousOffset);
  const u=duration?Math.min(1,(now-start)/duration):1;
  const max=Math.max(0,document.scrollingElement.scrollHeight-innerHeight),goal=Math.min(max,target);
  // A abertura CSS fornece o deslocamento real. O filtro suaviza também a acomodação de imagens.
  const next=u===1?goal:opening?prev+(goal-prev)*(1-Math.exp(-dt/65)):initial+(goal-initial)*scrollEase(u);
  prev=Math.max(0,Math.min(max,next));scrollTo({top:prev,behavior:'instant'});
  if(u<1)raf=requestAnimationFrame(tick);else abort();
 };
 raf=requestAnimationFrame(tick);
}

// Mobile: acompanha a expansão real, preserva o início do cartão e respeita a navegação sticky.
export function mobileScrollTarget({top,bottom,viewport,current,offset,opening,previousOffset}) {
 if(opening)return openScrollTarget({top,bottom,viewport,current,offset});
 return Math.max(0,current+top-Math.max(offset,previousOffset??offset));
}
function followMobileQuadrant(card,{opening,record,motion,detail}){
 stopQuadrantScroll();if(!card?.isConnected)return;
 const root=document.documentElement,nav=document.querySelector('#nav'),initial=scrollY;
 let raf=0,dead=false,start=null,last=null,prev=initial;
 root.classList.add('quadrant-follow');
 const abort=()=>{if(dead)return;dead=true;cancelAnimationFrame(raf);root.classList.remove('quadrant-follow');window.removeEventListener('touchstart',abort,true);window.removeEventListener('pointerdown',abort,true);window.removeEventListener('wheel',abort,true);window.removeEventListener('keydown',key,true);document.removeEventListener('fearness:tab',abort);document.removeEventListener('visibilitychange',abort);};
 const key=e=>{if(['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(e.key))abort();};
 window.addEventListener('touchstart',abort,{capture:true,passive:true});window.addEventListener('pointerdown',abort,{capture:true,passive:true});window.addEventListener('wheel',abort,{capture:true,passive:true});window.addEventListener('keydown',key,true);document.addEventListener('fearness:tab',abort);document.addEventListener('visibilitychange',abort);cancel=abort;
 const tick=now=>{
  if(dead||!card.isConnected||!card.closest('section.on')||root.classList.contains('nav-swiping'))return abort();
  // Pinch zoom pertence ao usuário, não à rolagem assistida.
  if(window.visualViewport&&Math.abs(window.visualViewport.scale-1)>.01)return abort();
  start??=now;const dt=last===null?16.7:Math.min(50,Math.max(1,now-last));last=now;
  const viewport=window.visualViewport?.height||innerHeight;
  const stickyTop=nav?Math.max(0,parseFloat(getComputedStyle(nav).top)||0):0;
  const offset=nav?stickyTop+nav.offsetHeight+12:12;
  const r=card.getBoundingClientRect(),d=detail?.isConnected?detail.getBoundingClientRect():null;
  const top=r.top+scrollY-initial,bottom=Math.max(r.bottom,d?.bottom??r.bottom)+scrollY-initial;
  const max=Math.max(0,document.scrollingElement.scrollHeight-innerHeight);
  const goal=Math.min(max,mobileScrollTarget({top,bottom,viewport,current:initial,offset,opening,previousOffset:record?.offset}));
  const elapsed=now-start;
  // Filtro temporal independente do FPS; sem salto forçado no fim da expansão.
  const next=motion?prev+(goal-prev)*(1-Math.exp(-dt/65)):goal;
  prev=Math.max(0,Math.min(max,next));
  if(Math.abs(prev-scrollY)>.5)scrollTo({top:prev,behavior:'instant'});
  if(motion&&(elapsed<QUADRANT_DURATION+230||(elapsed<QUADRANT_DURATION+700&&Math.abs(goal-prev)>1)))raf=requestAnimationFrame(tick);else abort();
 };
 raf=requestAnimationFrame(tick);
}
