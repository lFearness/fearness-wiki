import {interactionBusy,INTERACTION_EVENT} from './interactionBudget.js';
import {motionAllowed,getPreferences,activeQuality,SETTINGS_EVENT} from './preferences.js';
import {resolveMedia} from './mediaPolicy.js';
import {route} from './stageRoutes.js';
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
 const body=media.bodyVideos.filter(u=>!/-normal-sobrecarga|-sobrecarga-normal/.test(u)),poster=media.mainBodies.map(b=>b.poster);
 const clips=Object.values(combinedUrls).flat();
 return [...new Set([...body,...poster,...imageGroups,...interaction.filter(u=>/\.webp/.test(u)),...interaction.filter(u=>/\.mp4/.test(u)),...clips,...order.flatMap(i=>media.mediaGroups[i]||[])])];
}
// A fonte de verdade é o manifesto do layout, não os exports legados de stage.js.
// Índices ausentes (módulo novo, sem clipes convencionais) não geram requisições.
export function nearbyBodyClips(media,stage){
 const urls=media.bodyVideos||[], indices=media.bodyIndices;
 const byIndex=new Map(urls.map((url,i)=>[indices?.[i]??i,url]));
 const next=stage===2?[6,7]:stage===6?[2,7]:stage===7?[6,2]:stage===1?[0,2]:stage===3?[0,5,1]:[3,4,1];
 return [...new Set([stage,...next].flatMap(n=>route(stage,n).flatMap(e=>[e.clip,e.to])).filter(i=>Number.isInteger(i)&&i>=8).map(i=>byIndex.get(i)).filter(Boolean))];
}
const isBody=(media,url)=>media.bodyVideos.includes(url);
const isClip=u=>/\/video\/(olhos|mascara|selo)-/.test(u);
function waitNative(v,url,signal,ready=2){return new Promise((res,rej)=>{
 let timer;const clean=()=>{clearTimeout(timer);['loadedmetadata','loadeddata','canplay','error'].forEach(e=>v.removeEventListener(e,check));signal.removeEventListener('abort',abort)};
 const end=(ok)=>{clean();ok?res():rej(Error('Mídia indisponível'))};const abort=()=>end(false);const check=()=>{if(v.error)end(false);else if(v.readyState>=ready)end(true)};
 ['loadedmetadata','loadeddata','canplay','error'].forEach(e=>v.addEventListener(e,check));signal.addEventListener('abort',abort,{once:true});timer=setTimeout(abort,6500);
 if(!v.hasAttribute('src')){v.preload=ready===2?'auto':'metadata';v.src=url}check();
})}
export function installPreloadQueue(media,{mobile=false}={}){
 bodyReady=false;let timer=0,dead=false,job=null,anticipated=-1,until=0;const done=new Set(),retry=new Map(),ac=new AbortController();
 const listen=(el,e,fn,o={})=>el.addEventListener(e,fn,{...o,signal:ac.signal});
 const schedule=(ms=400)=>{if(dead)return;clearTimeout(timer);if(warmAllowed()&&!interactionBusy())timer=setTimeout(step,ms)};
 const native=url=>{const k=media.bodyIndices?.[media.bodyVideos.indexOf(url)]??media.bodyVideos.indexOf(url);return document.querySelector(mobile?`section.on video.bv[data-v="${k}"]`:`video.sv.is-visible[data-k="${k}"]`)};
 const reset=()=>{if(!warmAllowed())job?.abort();schedule(0)};
 async function step(){
  if(dead||job||!warmAllowed())return;
  if(foreground||interactionBusy()||Date.now()<pauseUntil||document.querySelector('section.on [aria-busy="true"],#stagefig[aria-busy="true"],.face-zoom-open')){schedule(450);return}
  const tab=Number(document.body.dataset.t)||0;
  const stage=Number(document.body.dataset.st)||0;
  const near=mobile?media.mainBodies.filter(b=>b.tab===tab).map(b=>b.video).filter(Boolean):nearbyBodyClips(media,stage);
  const order=[...new Set([...media.mainBodies.filter(b=>b.tab===tab).map(b=>b.poster),...(media.exposedMedia[tab]||[]),...near,...(media.interactionMedia[tab]||[]),...priorityList(media,tab).filter(u=>/\.webp(?:\?|$)/.test(u))])];
  const principal=media.bodyVideos.filter(u=>!/-normal-sobrecarga|-sobrecarga-normal/.test(u));
  if(!motionAllowed())principal.forEach(u=>done.add(u));
  const modular=document.querySelector(mobile?'section.on [data-modular-ready]':'#stagefig[data-modular-ready]');
  const bodyNode=document.querySelector(mobile?'section.on video.bv':'video.sv.is-visible');bodyReady=modular?modular.dataset.modularReady==='true':(bodyNode?.readyState||0)>=2||(mobile&&!bodyNode)||!motionAllowed();
  // As três/quatro mídias de corpo principal precedem imagens e clipes. A aba prevista só reordena recursos secundários.
  if(anticipated>=0&&Date.now()<until&&bodyReady){const predicted=media.exposedMedia[anticipated]||[];order.splice(Math.min(3,order.length),0,...predicted)}
  const eligible=u=>(!modular||!/\/video\/(corpo|rupture|zoom-rosto)-/.test(u))&&(bodyReady||!/\.mp4(?:\?|$)/.test(u))&&!done.has(u)&&(!retry.has(u)||retry.get(u)<Date.now())&&(fullWarmAllowed()||!isClip(u))&&(!mobile||/\.webp(?:\?|$)/.test(u));
  const url=order.find(eligible);if(!url){if(!bodyReady)schedule(500);else if(retry.size)schedule(15000);return}
  if(isBody(media,url)&&!motionAllowed()){done.add(url);schedule(0);return}
  const controller=new AbortController();job=controller;const timeout=setTimeout(()=>controller.abort(),20000);
  try{
   const v=isBody(media,url)?native(url):null;
   if(isBody(media,url)&&native(url)?.readyState>=2){/* mídia já visível */}
   else if((isBody(media,url)||/\/video\/(corpo|rupture)-/.test(url))&&fullWarmAllowed()&&motionAllowed()){const r=await fetch(resolveMedia(url),{signal:controller.signal,priority:'low'});if(!r.ok)throw Error('Mídia indisponível');const size=Number(r.headers.get('content-length'));if(size>0&&size<=8*1024*1024)await r.arrayBuffer();else await r.body?.cancel();}
   else if(/\/video\/(corpo|rupture)-/.test(url)){done.add(url);return;}
   else if(isClip(url)){if(!motionAllowed()){done.add(url);return}if(!hasClip(url))await getClip(url)}
   else if(/\.webp(?:\?|$)/.test(url)){if(mobile){const r=await fetch(resolveMedia(url),{signal:controller.signal,priority:'low'});if(!r.ok)throw Error('Imagem indisponível');await r.arrayBuffer();}else await decodedImage(url);}
   else if(fullWarmAllowed()&&!/zoom-rosto/.test(url)){const r=await fetch(resolveMedia(url),{signal:controller.signal,priority:'low'});if(!r.ok||r.headers.get('content-type')?.includes('text/html'))throw Error('Recurso indisponível');await r.arrayBuffer()}
   else {done.add(url);return}
   done.add(url);retry.delete(url);
  }catch(_){if(!controller.signal.aborted)retry.set(url,Date.now()+30000)}finally{clearTimeout(timeout);if(job===controller)job=null;schedule(140)}
 }
 const api={schedule,interrupt(){job?.abort()},anticipate(i){if(i<0||i>=media.mediaGroups.length)return;anticipated=i;until=Date.now()+4500;schedule(0)},destroy(){dead=true;clearTimeout(timer);job?.abort();ac.abort();if(running===api)running=null;bodyReady=false}};running=api;
 listen(document,INTERACTION_EVENT,e=>{if(e.detail){job?.abort();clearTimeout(timer);}else{yieldWarm(350);schedule(350);}});
 listen(document,SETTINGS_EVENT,()=>{done.clear();retry.clear();reset()});listen(document,'visibilitychange',reset);listen(window,'online',reset);listen(window,'offline',reset);if(navigator.connection?.addEventListener)listen(navigator.connection,'change',reset);
 listen(document,'pointerdown',e=>{if(e.target.closest('button,.badge,.q'))yieldWarm(650)},{capture:true,passive:true});listen(document,'fearness:tab',()=>{yieldWarm(250);schedule()});listen(document,'fearness:state',()=>{yieldWarm(350);schedule()});listen(document,'pointerover',e=>{const b=e.target.closest?.('#nav button');if(b)api.anticipate([...b.parentElement.children].indexOf(b))},{passive:true});
 schedule(250);return api;
}
