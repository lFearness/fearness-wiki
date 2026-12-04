import {stageZoom} from '../content/stage-legacy.js';
import {playbackHealth} from './playbackHealth.js';
import {clearVideo} from './MediaLoader.js';
import {yieldWarm} from './PreloadQueue.js';
// Um único decodificador facial, sem imagens estáticas nem vídeos ocultos no desktop.
export function installStageZoom({badge,frame,figure,controller,motion}){
 const ac=new AbortController(),listen=(el,e,fn,o={})=>el.addEventListener(e,fn,{...o,signal:ac.signal});
 const box=document.createElement('div');box.className='zv stage-zoom';frame.append(box);
 const v=document.createElement('video');Object.assign(v,{muted:true,defaultMuted:true,loop:true,playsInline:true,preload:'none',disablePictureInPicture:true,disableRemotePlayback:true});v.setAttribute('aria-hidden','true');box.append(v);
 const health=playbackHealth();let shown=false,target=controller.current,rev=0,dead=false,url='',release=0;
 function hide(){shown=false;rev++;box.classList.remove('on');figure.classList.remove('face-zoom-open');badge.setAttribute('aria-expanded','false');v.pause();clearTimeout(release);release=setTimeout(()=>{if(!shown){clearVideo(v);url='';}},240);}
 async function update(){if(!shown||dead||document.hidden)return;const n=target,r=++rev,next=stageZoom[n]?.vid;if(!next)return;yieldWarm(1800);try{
   if(url!==next){box.classList.remove('on');clearVideo(v);url=next;await controller.ready(v,next);}
   if(!shown||dead||r!==rev)return;
   if(motion()){await controller.play(v);await controller.painted(v)}
   if(!shown||dead||r!==rev){if(!shown)v.pause();return;}box.classList.add('on');
 }catch(_){if(r===rev)box.classList.remove('on')}}
 function show(){if(dead||shown)return;clearTimeout(release);shown=true;figure.classList.add('face-zoom-open');badge.setAttribute('aria-expanded','true');update()}
 listen(badge,'mouseenter',show);listen(badge,'mouseleave',hide);listen(badge,'blur',hide);
 listen(badge,'keydown',e=>{if(e.key==='Escape')hide();else if(e.key==='Enter'||e.key===' '){e.preventDefault();shown?hide():show()}});
 listen(badge,'click',()=>{if(!shown)show()});listen(document,'visibilitychange',()=>{if(document.hidden)hide()});
 const watch=setInterval(()=>{const action=health.check(v,performance.now(),shown&&!dead&&!document.hidden&&motion());if(action){if(action==='reload'){clearVideo(v);url='';}else v.pause();update();}},1000);
 return {setTarget(n){if(n===target)return;target=n;if(shown)update()},destroy(){clearInterval(watch);dead=true;hide();clearTimeout(release);clearVideo(v);ac.abort();box.remove()}};
}
