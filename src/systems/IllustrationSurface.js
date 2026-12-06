// Superfície opcional de alta qualidade para as demonstrações (não para o corpo principal).
// O MP4 continua sendo o relógio e a fonte; o canvas só controla a reamostragem no desktop.
// Somente as dez demonstrações ilustrativas; o corpo principal não usa estas classes.
function ensureIllustrationDesktopSize() {
  if (document.getElementById('fearness-illustration-desktop-size')) return;
  const style = document.createElement('style');
  style.id = 'fearness-illustration-desktop-size';
  style.textContent = '@media (min-width: 1000px) { .pillar-demo, .end-video { max-width: 640px !important; } }';
  document.head.appendChild(style);
}
export function attachIllustrationSurface(video, { desktop = () => matchMedia('(min-width: 1000px)').matches } = {}) {
  ensureIllustrationDesktopSize();
  const canvas = document.createElement('canvas');
  canvas.className = 'illustration-hq-surface';
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, { display:'none',position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none',borderRadius:'inherit',imageRendering:'auto' });
  const ctx = canvas.getContext('2d', { alpha:false });
  if (!ctx) return { setActive(){}, destroy(){} };
  video.parentElement.appendChild(canvas);
  let active=false, destroyed=false, handle=null, kind='', failed=false, w=0, h=0;
  const controller=new AbortController();
  const listen=(name,fn)=>video.addEventListener(name,fn,{signal:controller.signal});
  const enabled=()=>active&&!destroyed&&!failed&&desktop()&&!document.hidden;
  function cancel(){
    if(handle===null)return;
    if(kind==='video')video.cancelVideoFrameCallback?.(handle);else cancelAnimationFrame(handle);
    handle=null;
  }
  function hide(){canvas.style.display='none';}
  function measure(){
    const rect=video.getBoundingClientRect();
    const dpr=Math.min(3,window.devicePixelRatio||1);
    w=Math.min(video.videoWidth||1920,Math.round(rect.width*dpr));
    h=Math.min(video.videoHeight||1440,Math.round(rect.height*dpr));
  }
  function paint(){
    if(!enabled()||video.readyState<2||!video.videoWidth)return;
    if(!w||!h)measure();if(!w||!h)return;
    try{
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
      ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);
      const scale=Math.min(w/video.videoWidth,h/video.videoHeight);
      const dw=video.videoWidth*scale,dh=video.videoHeight*scale;
      ctx.drawImage(video,(w-dw)/2,(h-dh)/2,dw,dh);
      canvas.style.display='block';
    }catch(_){failed=true;hide();cancel();}
  }
  function schedule(){
    if(handle!==null||!enabled()||video.paused||video.ended)return;
    const next=()=>{handle=null;if(!enabled())return;paint();schedule();};
    if(typeof video.requestVideoFrameCallback==='function'){kind='video';handle=video.requestVideoFrameCallback(next);}
    else{kind='raf';handle=requestAnimationFrame(next);}
  }
  function refresh(){
    if(!enabled()){cancel();hide();return;}
    measure();paint();schedule();
  }
  for(const event of ['loadeddata','playing','seeked'])listen(event,refresh);
  listen('pause',()=>{cancel();if(enabled())paint();});
  for(const event of ['error','emptied'])listen(event,()=>{cancel();hide();w=h=0;});
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(()=>{if(enabled())refresh();}):null;
  observer?.observe(video);
  window.addEventListener('resize',refresh,{passive:true,signal:controller.signal});
  document.addEventListener('visibilitychange',refresh,{signal:controller.signal});
  return {
    setActive(value){const next=!!value;if(next===active){if(!enabled()){cancel();hide();}return;}active=next;refresh();},
    destroy(){destroyed=true;cancel();controller.abort();observer?.disconnect();canvas.remove();}
  };
}
