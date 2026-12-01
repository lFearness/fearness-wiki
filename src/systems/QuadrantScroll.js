// Desktop only: reveal an expanded reading panel and restore the initiating card on close.
export function openScrollTarget({top,bottom,viewport,current,offset=84}){
 if(bottom<=viewport-20&&top>=offset)return current;
 return Math.max(0,current+top-offset);
}
let cancel=()=>{};
export function stopQuadrantScroll(){cancel();}
export function followQuadrant(card,{opening,record,motion,detail}){
 stopQuadrantScroll();
 if(!card?.isConnected)return;
 const initial=scrollY,rect=card.getBoundingClientRect(),offset=84;
 let target=opening?null:Math.max(0,initial+rect.top-(record?.offset??offset));
 if(opening){
  const d=detail?.getBoundingClientRect();
  const expandedHeight=detail?.querySelector('.desk-copy')?.scrollHeight||detail?.scrollHeight||0;
  target=openScrollTarget({top:rect.top,bottom:Math.max(rect.bottom,(d?.top??rect.bottom)+expandedHeight+44),viewport:innerHeight,current:initial,offset});
 }
 if(Math.abs(target-initial)<2)return;
 let raf=0,dead=false;const start=performance.now(),duration=motion?560:0;
 const abort=()=>{dead=true;cancelAnimationFrame(raf);window.removeEventListener('wheel',abort,true);window.removeEventListener('touchstart',abort,true);window.removeEventListener('keydown',key,true);document.removeEventListener('fearness:tab',abort);};
 const key=e=>{if(['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(e.key))abort();};
 window.addEventListener('wheel',abort,{capture:true,passive:true});window.addEventListener('touchstart',abort,{capture:true,passive:true});window.addEventListener('keydown',key,true);document.addEventListener('fearness:tab',abort);
 cancel=abort;
 const tick=now=>{if(dead||!card.isConnected)return abort();const u=duration?Math.min(1,(now-start)/duration):1,t=u*u*(3-2*u);scrollTo({top:initial+(target-initial)*t,behavior:'instant'});if(u<1)raf=requestAnimationFrame(tick);else abort();};
 raf=requestAnimationFrame(tick);
}
