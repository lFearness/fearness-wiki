// Desktop: acompanha a geometria real do conteúdo a cada quadro, sem saltos de scroll anchoring.
export function openScrollTarget({top,bottom,viewport,current,offset=84}){
 const usableBottom=viewport-24;
 if(bottom<=usableBottom&&top>=offset)return current;
 if(top<offset)return Math.max(0,current+top-offset);
 // Para conteúdo curto, desloca só o necessário; longo: mantém o cabeçalho legível.
 return Math.max(0,current+Math.min(Math.max(0,bottom-usableBottom),top-offset));
}
export const scrollEase=t=>1-Math.pow(1-Math.max(0,Math.min(1,t)),3);
let cancel=()=>{};
export function stopQuadrantScroll(){cancel();}
export function followQuadrant(card,{opening,record,motion,detail}){
 stopQuadrantScroll();if(!card?.isConnected)return;
 const root=document.documentElement,initial=scrollY,offset=Math.max(84,(document.querySelector('#nav')?.getBoundingClientRect().bottom||0)+12);
 // Guarda a posição anterior em relação ao cartão, não um número global de pixels.
 const previousOffset=record?.offset??offset;
 let raf=0,dead=false,start=null,prev=initial;const duration=motion?780:0;
 root.classList.add('quadrant-follow');
 const abort=()=>{if(dead)return;dead=true;cancelAnimationFrame(raf);root.classList.remove('quadrant-follow');window.removeEventListener('wheel',abort,true);window.removeEventListener('touchstart',abort,true);window.removeEventListener('keydown',key,true);document.removeEventListener('fearness:tab',abort);};
 const key=e=>{if(['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(e.key))abort();};
 window.addEventListener('wheel',abort,{capture:true,passive:true});window.addEventListener('touchstart',abort,{capture:true,passive:true});window.addEventListener('keydown',key,true);document.addEventListener('fearness:tab',abort);cancel=abort;
 const tick=now=>{if(dead||!card.isConnected||!card.closest('section.on'))return abort();start??=now;
  const r=card.getBoundingClientRect(),d=detail?.isConnected?detail.getBoundingClientRect():null;
  const absoluteTop=r.top+scrollY,absoluteBottom=Math.max(r.bottom,d?.bottom??r.bottom)+scrollY;
  const target=opening?openScrollTarget({top:absoluteTop-initial,bottom:absoluteBottom-initial,viewport:innerHeight,current:initial,offset}):Math.max(0,absoluteTop-previousOffset);
  const u=duration?Math.min(1,(now-start)/duration):1;
  const max=Math.max(0,document.scrollingElement.scrollHeight-innerHeight),goal=Math.min(max,target);
  // A abertura CSS fornece o deslocamento real. O filtro suaviza também a acomodação de imagens.
  const next=u===1?goal:opening?prev+(goal-prev)*.22:initial+(goal-initial)*scrollEase(u);
  prev=Math.max(0,Math.min(max,next));scrollTo({top:prev,behavior:'instant'});
  if(u<1)raf=requestAnimationFrame(tick);else abort();
 };
 raf=requestAnimationFrame(tick);
}
