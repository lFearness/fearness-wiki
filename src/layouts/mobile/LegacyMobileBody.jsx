import {motionAllowed,SETTINGS_EVENT} from '../../systems/preferences.js';
import {resolveMedia} from '../../systems/mediaPolicy.js';
import ProtectedText from '../../components/ProtectedText.jsx';
import { useEffect, useRef, useState } from 'react';
import { stageZoom, stageCaptions,bodyUrls,bodyPosters } from '../../content/stage-legacy.js';
import {playbackHealth,boundedPlay} from '../../systems/playbackHealth.js';
import { clearVideo } from '../../systems/MediaLoader.js';
const motion=motionAllowed;
const visible=el=>{const r=el.getBoundingClientRect();return !document.hidden&&el.closest('section.on')&&r.width&&r.height&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth};
export default function MobileBody({index,primary=false}){
 const fig=useRef(null),body=useRef(null),zoom=useRef(null),opened=useRef(false),releaseRef=useRef(0),[open,setOpen]=useState(false);
 const data={video:bodyUrls[index],poster:bodyPosters[index]},face=stageZoom[index];
 useEffect(()=>{
  const b=body.current,z=zoom.current,f=fig.current,ac=new AbortController(),listen=(el,e,fn,opts={})=>el.addEventListener(e,fn,{...opts,signal:ac.signal});let pending=false,blocked=false,bodyRelease=0;const health=playbackHealth(),faceHealth=playbackHealth();
  const sync=(gesture=false)=>{if(visible(b)&&motion()){clearTimeout(bodyRelease);bodyRelease=0;if(!b.hasAttribute('src')){b.preload='auto';b.src=resolveMedia(data.video)}if(b.paused&&!pending&&(!blocked||gesture===true)){pending=true;boundedPlay(b).then(()=>{blocked=false;if(!visible(b)||!motion())b.pause()},e=>{blocked=e?.name==='NotAllowedError'}).finally(()=>pending=false)}}else {b.pause();if(!bodyRelease&&b.hasAttribute('src'))bodyRelease=setTimeout(()=>{bodyRelease=0;if(!visible(b)||!motion())clearVideo(b)},12000)}};
  const close=()=>{opened.current=false;setOpen(false);z.pause();clearTimeout(releaseRef.current);releaseRef.current=setTimeout(()=>{if(!opened.current)clearVideo(z)},30000)};
  const io=new IntersectionObserver(()=>{sync();if(!visible(f)&&opened.current)close()},{threshold:[0,.01]});io.observe(b);io.observe(f);
  const update=()=>{sync();if(!visible(f)&&opened.current)close()};listen(document,SETTINGS_EVENT,()=>{update();if(!motion())z.pause();else if(opened.current)z.play().catch(()=>{})});
  listen(b,'error',()=>{if(b.getAttribute('src')!==data.video&&b.getAttribute('src')===resolveMedia(data.video)){b.src=data.video;sync(true)}});listen(document,'fearness:tab',update);listen(document,'visibilitychange',update);listen(window,'scroll',update,{passive:true});listen(window,'resize',update,{passive:true});listen(document,'pointerdown',()=>sync(true),{capture:true,passive:true});listen(document,'keydown',()=>sync(true),{capture:true});
  const watch=setInterval(()=>{
   const active=visible(b)&&motion();const a=health.check(b,performance.now(),active&&!pending&&!blocked);
   if(a){if(a==='reload'){const t=b.currentTime;clearVideo(b);b.src=resolveMedia(data.video);try{b.currentTime=t}catch(_){}}b.pause();sync();}
   const fa=faceHealth.check(z,performance.now(),opened.current&&visible(f)&&motion());
   if(fa){if(fa==='reload'){clearVideo(z);z.src=resolveMedia(face.vid);}z.pause();boundedPlay(z).catch(()=>{});}
  },1000);listen(window,'pageshow',update);listen(window,'online',update);listen(document,'resume',update);
  sync();return()=>{clearInterval(watch);ac.abort();io.disconnect();clearTimeout(bodyRelease);clearTimeout(releaseRef.current);clearVideo(b);clearVideo(z)};
 },[index]);
 useEffect(()=>{const v=zoom.current;clearTimeout(releaseRef.current);if(open&&motion()){if(!v.hasAttribute('src'))v.src=resolveMedia(face.vid);try{v.currentTime=0}catch(_){}v.play().catch(()=>{})}else {v.pause();if(!open&&v.hasAttribute("src"))releaseRef.current=setTimeout(()=>{if(!opened.current)clearVideo(v)},30000)}},[open,face]);
 const change=v=>{opened.current=v;setOpen(v)};const touch=()=>matchMedia('(hover:none)').matches;
 return <figure className={'z'+(primary?' big':'')} id={primary?'bigf':undefined} ref={fig} data-state={index} onClick={()=>{if(touch())change(false)}}>
  <div className="fr"><video ref={body} className={primary?'m1 bv':'bv'} data-v={index} poster={data.poster} muted loop playsInline preload="none" disablePictureInPicture aria-label={primary?'Frente':stageCaptions[index]+', corpo inteiro'}/><div className={'zv'+(open?' on':'')}><img src={face.img} loading="lazy" decoding="async" alt="Rosto"/><video ref={zoom} poster={face.img} muted loop playsInline preload="none" disablePictureInPicture aria-hidden="true" style={{display:open&&motion()?'block':'none'}}/></div></div>
  <div className={'badge'+(open?' on':'')} role="button" tabIndex={0} aria-label="Ampliar rosto" aria-expanded={open} onClick={e=>{e.stopPropagation();if(touch())change(!open);else change(true)}} onMouseEnter={()=>{if(!touch())change(true)}} onMouseLeave={()=>{if(!touch())change(false)}} onBlur={()=>change(false)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();change(!open)}else if(e.key==='Escape')change(false)}}><img loading={primary?'eager':'lazy'} decoding="async" src={face.img} alt="Rosto"/></div>
  {(!primary||index!==0||open)&&<figcaption><ProtectedText>{open?'Rosto':stageCaptions[index]}</ProtectedText></figcaption>}
 </figure>
}
