// Suave variação de escala durante a rolagem, apenas em interfaces de toque.
export function installTouchZoom(root){
 if(!matchMedia('(hover:none)').matches)return ()=>{};
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),near=new Set(),values=new WeakMap();let frame=0;
 const run=()=>{frame=0;if(reduced.matches||document.hidden||document.documentElement.classList.contains('nav-swiping'))return;const changes=[];for(const el of near){if(!el.closest('section.on'))continue;const r=el.getBoundingClientRect(),vh=innerHeight;if(!r.height||r.bottom<-80||r.top>vh+80)continue;const d=Math.min(1,Math.abs(r.top+r.height/2-vh/2)/(vh/2)),v=Math.round((1.08-.18*d)*100)/100;if(values.get(el)!==v){values.set(el,v);changes.push([el,v])}}for(const [el,v] of changes)el.style.transform=`scale(${v})`;};
 const schedule=()=>{if(!frame)frame=requestAnimationFrame(run)};
 // Prepare the destination scale before it slides in; the first active frame keeps it.
 const preview=e=>{if(reduced.matches||document.hidden)return;for(const el of e.detail?.querySelectorAll?.('.z')||[]){const r=el.getBoundingClientRect(),vh=innerHeight;if(!r.height||r.bottom<-80||r.top>vh+80)continue;const d=Math.min(1,Math.abs(r.top+r.height/2-vh/2)/(vh/2)),v=Math.round((1.08-.18*d)*100)/100;values.set(el,v);el.style.transform=`scale(${v})`}};
 document.addEventListener('fearness:tab-preview',preview);
 const io=new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting){near.add(e.target);e.target.style.willChange='transform'}else{near.delete(e.target);e.target.style.willChange=''}}schedule()},{rootMargin:'80px 0px'});
 const els=[...root.querySelectorAll('.z')];els.forEach(e=>{e.classList.add('t');io.observe(e)});const mq=()=>{if(reduced.matches)els.forEach(e=>{e.style.transform='';values.delete(e)});else schedule()};reduced.addEventListener('change',mq);addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});document.addEventListener('fearness:tab',schedule);
 return()=>{io.disconnect();cancelAnimationFrame(frame);removeEventListener('scroll',schedule);removeEventListener('resize',schedule);document.removeEventListener('fearness:tab',schedule);document.removeEventListener('fearness:tab-preview',preview);reduced.removeEventListener('change',mq);els.forEach(e=>{e.classList.remove('t');e.style.transform='';e.style.willChange=''})};
}
