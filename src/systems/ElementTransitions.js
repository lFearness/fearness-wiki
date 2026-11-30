import {ElementPainter,loadShadow,loadRupture,smooth} from './ElementPainter.js';
import {canonicalPair,direction,frameIndex,wrapFrame,advance} from './elementRoutes.js';
import {clearVideo} from './MediaLoader.js';
const counts={0:1196,1:570,2:600,3:1196,4:460,5:460,6:600,7:600};
const shadowPairs=new Set(['3-1','5-1','6-7']);
const midpoint=pts=>[(pts[0][0]+pts[1][0])/2,(pts[0][1]+pts[1][1])/2];
const waitLimit=(promise,ms)=>{let t;return Promise.race([promise,new Promise((_,rej)=>{t=setTimeout(()=>rej(Error('Tempo limite da composição')),ms)})]).finally(()=>clearTimeout(t));};
export class ElementTransitions {
 constructor(frame){this.frame=frame;this.painter=null;this.dead=false;this.running=null;this.warmed=false;}
 supported(ctl){return !this.dead&&new URLSearchParams(globalThis.location?.search||'').get('transicoes')!=='legado'&&!!ctl.v[ctl.current]?.requestVideoFrameCallback&&typeof HTMLCanvasElement!=='undefined';}
 warm(){if(this.warmed||this.dead)return;this.warmed=true;const fn=()=>{if(!this.dead){if(!navigator.connection?.saveData){loadShadow(3,1).catch(()=>{});loadRupture().catch(()=>{})}}};this.warmTimer=setTimeout(fn,1500);}
 async run(ctl,from,to,seq){
  if(!this.supported(ctl))return false;
  const [a,b]=canonicalPair(from,to),shadow=shadowPairs.has(`${a}-${b}`),duration=shadow?800:1500,keys=shadow||a===5?[a,b]:[1,5,2],v=ctl.v;
  let data,success=false;const original=from,other=keys.filter(k=>k!==original);let state=null;
  const clean=(keep)=>{for(const k of keys){const x=v[k];x.playbackRate=1;x.style.opacity=k===keep?'1':'0';x.style.zIndex=k===keep?'1':'0';x.classList.toggle('is-visible',k===keep);x.autoplay=k===keep;if(k!==keep)clearVideo(x)}this.painter?.hide();};
  const aborted=()=>this.dead||ctl.destroyed||document.hidden;
  try{
   [data]=await waitLimit(Promise.all([shadow?loadShadow(a,b):loadRupture(),...keys.map(k=>ctl.ready(v[k],ctl.urls[k]))]),10000);
   if(aborted()||seq!==ctl.seq)return false;
   // Only the exact full-resolution 60-fps loop may be used with its tracking data.
   for(const k of keys){if(v[k].videoWidth!==1440||v[k].videoHeight!==2560||Math.abs(v[k].duration*60-counts[k])>1)throw Error('Loop não corresponde ao rastreamento: '+k);}
   const maps=shadow?data.maps:data.track.maps;
   const match=(x,y,f)=>maps[`${x}-${y}`]?.[wrapFrame(f,counts[x])];
   const join=shadow?24:74;const lead=original===a?join:shadow?24:0;
   const locate=(k,originFrame)=>{
    const future=wrapFrame(originFrame+lead,counts[original]);let found=original===1&&k===2?match(5,2,match(1,5,future)):match(original,k,future);
    if(found===undefined){const mid=match(original,5,future);if(mid!==undefined)found=match(5,k,mid)}
    if(found===undefined)throw Error('Mapa de emenda ausente');return wrapFrame(found-lead,counts[k]);
   };
   // Source remains playing while incoming loops seek. Predict decode latency, then correct once if needed.
   for(let attempt=0;attempt<2;attempt++){
    const start=frameIndex(v[original].currentTime,counts[original]),prediction=attempt?4:1;
    await Promise.all(other.map(k=>{v[k].pause();return ctl.seek(v[k],(locate(k,start+prediction)+.12)/60)}));
    if(aborted()||seq!==ctl.seq)return false;
    const now=frameIndex(v[original].currentTime,counts[original]);if(Math.abs(now-start-prediction)<=4)break;
   }
   if(aborted()||seq!==ctl.seq)return false;
   this.painter??=new ElementPainter(this.frame);if(!shadow)this.painter.prepareRupture();this.painter.begin();
   const latest=Object.fromEntries(keys.map(k=>[k,frameIndex(v[k].currentTime,counts[k])]));
   const callbacks=new Map();let p=original===a?0:1,last=0,side=original,offset=[0,0],switched=0,settled=false;
   const cancel=()=>{for(const [k,h] of callbacks)v[k].cancelVideoFrameCallback?.(h);callbacks.clear();};
   const result=await new Promise((resolve,reject)=>{
    let watchdog;
    const end=(value,error)=>{if(settled)return;settled=true;clearTimeout(watchdog);cancel();this.running=null;if(error)reject(error);else resolve(value);};
    const watch=()=>{clearTimeout(watchdog);watchdog=setTimeout(()=>end(null,Error('Quadro da composição indisponível')),2000)};
    this.running={cancel:()=>end(null,Error('Composição interrompida'))};
    const listen=k=>{callbacks.set(k,v[k].requestVideoFrameCallback((now,meta)=>{
     callbacks.delete(k);if(settled)return;if(aborted()){end(null,Error('Palco indisponível'));return;}
     latest[k]=frameIndex(meta.mediaTime,counts[k]);
     // The active source frame drives progress. All overlays use that frame's PTS.
     const driving=shadow?(p<.5?a:b):p<74/89?(a===1&&p<.16?1:5):2;
     if(k===driving){try{watch();const dir=direction(a,b,ctl.target,p);const dt=last?Math.min(50,Math.max(0,now-last)):0;last=now;p=advance(p,dt,dir,duration);
       if(shadow){const s=p<.5?a:b;if(s!==side){const old=midpoint(data.eyes[side][latest[side]]),next=midpoint(data.eyes[s][latest[s]]);offset=[old[0]-next[0],old[1]-next[1]];switched=now;side=s}const f=1-smooth((now-switched)/(8*1000/60));this.painter.shadow(data,v[s],s,latest[s],p,offset.map(x=>x*f));}
       else this.painter.rupture(data,v,latest,a,p);
       if((p===0&&dir<0)||(p===1&&dir>0)){end(p===0?a:b);return;}
      }catch(e){end(null,e);return;}}
     if(!settled)listen(k);
    }));};
    watch();keys.forEach(listen);
    // Both loops play only for the short transformation. The overload→Rupture
    // route also uses the unsealed reserve loop to reveal the skin under the seals.
    Promise.all(keys.map(k=>ctl.play(v[k]))).catch(e=>end(null,e));
   });
   if(result==null||aborted())return false;
   clean(result);ctl.current=result;ctl.edge=null;ctl.prepared=null;ctl.onCurrent(result);await ctl.play(v[result]);success=true;return true;
  }catch(e){if(!aborted())console.warn('Composição por elementos, usando transição de segurança:',e);return false;}
  finally{this.running=null;if(!success&&!this.dead&&!ctl.destroyed){clean(original);if(!document.hidden)ctl.play(v[original]).catch(()=>{});}else if(this.dead||ctl.destroyed)this.painter?.hide();}
 }
 destroy(){this.dead=true;clearTimeout(this.warmTimer);this.running?.cancel();this.painter?.destroy();}
}
