import {SETTINGS_EVENT} from './preferences.js';
import {drawAlignedFrame,applyNativeFraming,stageFraming} from './stageFraming.js';
import {stageBuffer,STAGE_WIDTH as W,STAGE_HEIGHT as H} from './StageSurface.js';
const drawable=v=>v.readyState>=2&&v.videoWidth>0&&v.videoHeight>0&&!v.seeking;
const identity=f=>f.sx===1&&f.sy===1&&f.dx===0&&f.dy===0;
// A single fixed-resolution surface is shared with ElementPainter. A complete frame
// is committed only when all contributing media are decoded, retaining the last
// good frame across seeks, errors, ownership changes and layout changes.
export function createStageHqRenderer(frame,videos,surface){
 if(!surface?.available){const update=v=>applyNativeFraming(v,Number(v.dataset.k));const handlers=videos.map(v=>{const fn=()=>update(v);for(const e of ['timeupdate','seeked','loadeddata'])v.addEventListener(e,fn);fn();return [v,fn]});return ()=>handlers.forEach(([v,fn])=>['timeupdate','seeked','loadeddata'].forEach(e=>v.removeEventListener(e,fn)))}
 let raf=0,rafAt=0,dead=false,buffer=null,ctx=null,frameTimes=new WeakMap();const pending=new Map(),armedAt=new WeakMap(),listeners=new AbortController();
 const visible=()=>videos.filter(v=>v.classList.contains('is-visible')&&Number(v.style.opacity)>0).sort((a,b)=>Number(a.style.zIndex)-Number(b.style.zIndex));
 function wake(){if(!raf&&!dead&&!document.hidden){rafAt=performance.now();raf=requestAnimationFrame(render)}}
 function cancel(){for(const [v,h] of pending)v.cancelVideoFrameCallback?.(h);pending.clear()}
 function arm(v){if(pending.has(v)||!v.requestVideoFrameCallback||v.paused||v.ended)return;armedAt.set(v,performance.now());const h=v.requestVideoFrameCallback((_,meta)=>{if(pending.get(v)!==h)return;pending.delete(v);frameTimes.set(v,meta.mediaTime);wake()});pending.set(v,h)}
 function render(){raf=0;if(dead||document.hidden)return;if(surface.owner!=='base'){cancel();return}
  let layers=visible();if(!layers.length)return;
  // Opaque top layer completely occludes older layers; do not wait for a cleared source.
  const topOpaque=layers.findLastIndex(v=>Number(v.style.opacity)>=1);if(topOpaque>0)layers=layers.slice(topOpaque);
  for(const [v,h] of pending)if(!layers.includes(v)){v.cancelVideoFrameCallback?.(h);pending.delete(v)}
  try{if(layers.every(drawable)){
   const time=v=>frameTimes.get(v)??v.currentTime;
   const key=v=>Number(v.dataset.k??videos.indexOf(v));
   const v=layers[0];
   if(layers.length===1&&Number(v.style.opacity)>=1&&v.videoWidth/v.videoHeight===W/H&&identity(stageFraming(key(v),time(v)))){
    // The normal loop is copied directly, avoiding a second full-frame buffer pass.
    surface.present(v);
   }else{
    if(!buffer){buffer=stageBuffer();ctx=buffer.getContext('2d',{alpha:false});}
    if(!ctx)throw Error('Composição de palco indisponível');
    ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    for(const x of layers){const s=Math.min(W/x.videoWidth,H/x.videoHeight),w=x.videoWidth*s,h=x.videoHeight*s;ctx.globalAlpha=Math.max(0,Math.min(1,Number(x.style.opacity)));drawAlignedFrame(ctx,x,key(x),time(x),(W-w)/2,(H-h)/2,w,h)}
    ctx.globalAlpha=1;surface.present(buffer);
   }
  }}catch(_){/* Keep the previous complete frame; never expose a partially drawn canvas. */}
  for(const v of layers){arm(v);if(!v.requestVideoFrameCallback&&!v.paused&&!v.ended)wake()}
 }
 const unsub=surface.onRelease(()=>{frameTimes=new WeakMap();wake()});
 const mo=new MutationObserver(wake);
 for(const v of videos){mo.observe(v,{attributes:true,attributeFilter:['class','style']});for(const e of ['loadeddata','playing','seeked','pause','ended'])v.addEventListener(e,()=>{if(e==='seeked'||e==='loadeddata')frameTimes.delete(v);wake()},{signal:listeners.signal})}
 const vis=()=>{cancelAnimationFrame(raf);raf=0;cancel();frameTimes=new WeakMap();if(!document.hidden)wake()};
 // A lost video-frame callback is not evidence that the media stopped. Rearm
 // only stale callbacks, copy the latest decoded frame, never reload the video.
 const watchdog=setInterval(()=>{if(dead||document.hidden||surface.owner!=='base')return;let stale=false;for(const v of visible()){if(v.paused||v.ended)continue;if(!pending.has(v)||performance.now()-(armedAt.get(v)??0)>1500){if(pending.has(v))v.cancelVideoFrameCallback?.(pending.get(v));pending.delete(v);frameTimes.delete(v);stale=true;}}if(stale){if(raf&&performance.now()-rafAt>1500){cancelAnimationFrame(raf);raf=0;}wake()}},1000);
 globalThis.window?.addEventListener('pageshow',vis,{signal:listeners.signal});document.addEventListener('resume',vis,{signal:listeners.signal});
 document.addEventListener(SETTINGS_EVENT,wake,{signal:listeners.signal});document.addEventListener('visibilitychange',vis,{signal:listeners.signal});wake();
 return()=>{dead=true;clearInterval(watchdog);cancelAnimationFrame(raf);cancel();unsub();mo.disconnect();listeners.abort();if(buffer){buffer.width=1;buffer.height=1;}};
}
