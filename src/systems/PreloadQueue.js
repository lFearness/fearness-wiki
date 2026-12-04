import {motionAllowed,getPreferences,activeQuality,SETTINGS_EVENT} from './preferences.js';
import {resolveMedia} from './mediaPolicy.js';
import { decodedImage,getClip,hasClip } from './MediaLoader.js';
import { combinedUrls } from './data/media.shared.js';
// Uma fila especulativa por layout; foreground continua direto e nunca depende dela.
let running=null,bodyReady=false,foreground=0,pauseUntil=0;
export {motionAllowed};
export function warmAllowed(){const c=navigator.connection;return getPreferences().preload&&!document.hidden&&navigator.onLine!==false&&!(c&&(c.saveData||/^(slow-2g|2g)$/.test(c.effectiveType||'')||c.downlink===0||(c.downlink>0&&c.downlink<.8)))}
export function fullWarmAllowed(){const c=navigator.connection;return warmAllowed()&&activeQuality()!=='performance'&&!(c&&(c.effectiveType==='3g'||(c.downlink>0&&c.downlink<2)))}
export function yieldWarm(ms=700){pauseUntil=Math.max(pauseUntil,Date.now()+ms);running?.interrupt();running?.schedule(ms)}
export function foregroundTask(p){foreground++;const done=()=>{foreground--;running?.schedule()};p.then(done,done);return p}
export const transitionDeps={motion:motionAllowed,foreground:foregroundTask,bgYield:yieldWarm,bgSchedule:()=>running?.schedule(),warmAllowed:()=>bodyReady&&warmAllowed()&&motionAllowed()&&!foreground&&Date.now()>=pauseUntil,fullWarm:()=>bodyReady&&fullWarmAllowed()};
export function priorityList(media,tab){
 const order=[tab,...media.mediaGroups.map((_,i)=>i).filter(i=>i!==tab)];
 const imageGroups=order.flatMap(i=>media.exposedMedia[i]||[]);
 const interaction=order.flatMap(i=>media.interactionMedia[i]||[]);
 const poster=media.mainBodies.map(b=>b.poster);
 const clips=Object.values(combinedUrls).flat();
 return [...new Set([...poster,...imageGroups,...interaction.filter(u=>/\.webp/.test(u)),...interaction.filter(u=>/\.mp4/.test(u)),...clips,...order.flatMap(i=>media.mediaGroups[i]||[])])];
}
const isClip=u=>/\/video\/(olhos|mascara|selo)-/.test(u);
export function installPreloadQueue(media,{mobile=false}={}){
 bodyReady=false;let timer=0,dead=false,job=null,anticipated=-1,until=0;const done=new Set(),retry=new Map(),ac=new AbortController();
 const listen=(el,e,fn,o={})=>el.addEventListener(e,fn,{...o,signal:ac.signal});
 const schedule=(ms=400)=>{if(dead)return;clearTimeout(timer);if(warmAllowed())timer=setTimeout(step,ms)};
 const reset=()=>{if(!warmAllowed())job?.abort();schedule(0)};
 async function step(){
  if(dead||job||!warmAllowed())return;
  if(foreground||Date.now()<pauseUntil||document.querySelector('section.on [aria-busy="true"],#stagefig[aria-busy="true"],.face-zoom-open')){schedule(450);return}
  const tab=Number(document.body.dataset.t)||0;
  const order=[...new Set([...media.mainBodies.filter(b=>b.tab===tab).map(b=>b.poster),...(media.exposedMedia[tab]||[]),...(media.interactionMedia[tab]||[]),...priorityList(media,tab).filter(u=>/\.webp(?:\?|$)/.test(u))])];
  const modular=document.querySelector(mobile?'section.on [data-modular-ready]':'#stagefig[data-modular-ready]');
  bodyReady=modular?(modular.dataset.modularReady==='true'||modular.dataset.staticFallback==='true'||!motionAllowed()):mobile||!motionAllowed();
  // Os posters atuais precedem clipes de interação; a aba prevista reordena recursos secundários.
  if(anticipated>=0&&Date.now()<until&&bodyReady){const predicted=media.exposedMedia[anticipated]||[];order.splice(Math.min(3,order.length),0,...predicted)}
  const eligible=u=>(bodyReady||!/\.mp4(?:\?|$)/.test(u))&&!done.has(u)&&(!retry.has(u)||retry.get(u)<Date.now())&&(fullWarmAllowed()||!isClip(u));
  const url=order.find(eligible);if(!url){if(!bodyReady)schedule(500);else if(retry.size)schedule(15000);return}
  const controller=new AbortController();job=controller;const timeout=setTimeout(()=>controller.abort(),20000);
  try{
   if(isClip(url)){if(!motionAllowed()){done.add(url);return}if(!hasClip(url))await getClip(url)}
   else if(/\.webp(?:\?|$)/.test(url))await decodedImage(url);
   else if(fullWarmAllowed()){const r=await fetch(resolveMedia(url),{signal:controller.signal,priority:'low'});if(!r.ok||r.headers.get('content-type')?.includes('text/html'))throw Error('Recurso indisponível');await r.arrayBuffer()}
   else {done.add(url);return}
   done.add(url);retry.delete(url);
  }catch(_){retry.set(url,Date.now()+30000)}finally{clearTimeout(timeout);if(job===controller)job=null;schedule(140)}
 }
 const api={schedule,interrupt(){job?.abort()},anticipate(i){if(i<0||i>=media.mediaGroups.length)return;anticipated=i;until=Date.now()+4500;schedule(0)},destroy(){dead=true;clearTimeout(timer);job?.abort();ac.abort();if(running===api)running=null;bodyReady=false}};running=api;
 listen(document,SETTINGS_EVENT,()=>{done.clear();retry.clear();reset()});listen(document,'visibilitychange',reset);listen(window,'online',reset);listen(window,'offline',reset);if(navigator.connection?.addEventListener)listen(navigator.connection,'change',reset);
 listen(document,'pointerdown',e=>{if(e.target.closest('button,.badge,.q'))yieldWarm(650)},{capture:true,passive:true});listen(document,'fearness:tab',()=>{yieldWarm(250);schedule()});listen(document,'fearness:state',()=>{yieldWarm(350);schedule()});listen(document,'pointerover',e=>{const b=e.target.closest?.('#nav button');if(b)api.anticipate([...b.parentElement.children].indexOf(b))},{passive:true});
 schedule(250);return api;
}
