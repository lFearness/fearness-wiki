import {SETTINGS_EVENT} from './preferences.js';
import {drawAlignedFrame,applyNativeFraming} from './stageFraming.js';
// Uma única superfície na resolução física, com desenho disparado pelo quadro apresentado.
// Sem leitura de pixels, sem rerender React e sem consultar contadores a cada RAF.
export function createStageHqRenderer(frame,videos){
 const canvas=document.createElement('canvas');canvas.className='stage-hq';canvas.setAttribute('aria-hidden','true');frame.append(canvas);
 const ctx=canvas.getContext('2d',{alpha:false});if(!ctx){canvas.remove();const update=v=>applyNativeFraming(v,Number(v.dataset.k));const handlers=videos.map(v=>{const fn=()=>update(v);for(const e of ['timeupdate','seeked','loadeddata'])v.addEventListener(e,fn);fn();return [v,fn]});return ()=>handlers.forEach(([v,fn])=>['timeupdate','seeked','loadeddata'].forEach(e=>v.removeEventListener(e,fn)))};
 let raf=0,dead=false,dirtySize=true,draws=0;const pending=new Map(),frameTimes=new WeakMap(),listeners=new AbortController();
 const visible=()=>videos.filter(v=>v.classList.contains('is-visible')&&Number(v.style.opacity)>0).sort((a,b)=>Number(a.style.zIndex)-Number(b.style.zIndex));
 function wake(){if(!raf&&!dead&&!document.hidden)raf=requestAnimationFrame(render)}
 function arm(v){if(pending.has(v)||!v.requestVideoFrameCallback||v.paused||v.ended)return;pending.set(v,v.requestVideoFrameCallback((_,meta)=>{pending.delete(v);frameTimes.set(v,meta.mediaTime);wake()}))}
 function render(){raf=0;if(dead||document.hidden||frame.dataset.elementsActive)return;const layers=visible();if(!layers.length)return;
  for(const [v,h] of pending)if(!layers.includes(v)){v.cancelVideoFrameCallback?.(h);pending.delete(v)}
  if(dirtySize){const d=2*Math.max(1,devicePixelRatio||1),w=frame.clientWidth,h=frame.clientHeight,s=Math.min(d,1440/Math.max(1,w),2560/Math.max(1,h));const cw=Math.max(1,Math.round(w*s)),ch=Math.max(1,Math.round(h*s));if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}dirtySize=false}
  if(layers[0].readyState>=2&&layers[0].videoWidth){try{const w=canvas.width,h=canvas.height;ctx.globalAlpha=1;ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';for(const v of layers){if(v.readyState<2||!v.videoWidth)continue;const s=Math.min(w/v.videoWidth,h/v.videoHeight),vw=v.videoWidth*s,vh=v.videoHeight*s;ctx.globalAlpha=Math.max(0,Math.min(1,Number(v.style.opacity)));const time=frameTimes.get(v)??v.currentTime;drawAlignedFrame(ctx,v,Number(v.dataset.k??videos.indexOf(v)),time,(w-vw)/2,(h-vh)/2,vw,vh)}ctx.globalAlpha=1;canvas.classList.add('painted');canvas.dataset.frames=String(++draws)}catch(_){canvas.classList.remove('painted');for(const v of layers)applyNativeFraming(v,Number(v.dataset.k??videos.indexOf(v)))}}
  for(const v of layers){arm(v);if(!v.requestVideoFrameCallback&&!v.paused&&!v.ended)wake()}
 }
 const resize=()=>{dirtySize=true;wake()};const ro=new ResizeObserver(resize);ro.observe(frame);const mo=new MutationObserver(wake);mo.observe(frame,{attributes:true,attributeFilter:["data-elements-active"]});
 for(const v of videos){mo.observe(v,{attributes:true,attributeFilter:['class','style']});for(const e of ['loadeddata','playing','seeked','pause','ended'])v.addEventListener(e,()=>{if(e==='seeked'||e==='loadeddata')frameTimes.delete(v);wake()},{signal:listeners.signal})}
 const vis=()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;for(const [v,h] of pending)v.cancelVideoFrameCallback?.(h);pending.clear()}else resize()};
 document.addEventListener(SETTINGS_EVENT,resize,{signal:listeners.signal});document.addEventListener('visibilitychange',vis,{signal:listeners.signal});addEventListener('resize',resize,{signal:listeners.signal});wake();
 return()=>{dead=true;cancelAnimationFrame(raf);for(const [v,h] of pending)v.cancelVideoFrameCallback?.(h);pending.clear();ro.disconnect();mo.disconnect();listeners.abort();canvas.remove()};
}
