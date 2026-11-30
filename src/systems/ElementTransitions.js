import {ElementPainter,loadShadow,loadRupture} from './ElementPainter.js';
import {canonicalPair,direction,frameIndex,wrapFrame,advance} from './elementRoutes.js';
import {clearVideo} from './MediaLoader.js';
import {LOOP_FRAMES as counts,planLoopFrames,frameDelta} from './elementPhasePlan.js';
const shadowPairs=new Set(['3-1','5-1','6-7']);
const waitLimit=(promise,ms)=>{let t;return Promise.race([promise,new Promise((_,rej)=>{t=setTimeout(()=>rej(Error('Tempo limite da composição')),ms)})]).finally(()=>clearTimeout(t));};
export class ElementTransitions {
 constructor(frame,surface){this.frame=frame;this.surface=surface;this.painter=null;this.dead=false;this.running=null;this.warmed=false;this.seekLead=new Map();}
 supported(ctl){return !this.dead&&this.surface?.available&&new URLSearchParams(globalThis.location?.search||'').get('transicoes')!=='legado'&&!!ctl.v[ctl.current]?.requestVideoFrameCallback&&typeof HTMLCanvasElement!=='undefined';}
 warm(current=0,canPrepare=()=>true,prepareGraphics=true){if(this.dead||globalThis.navigator?.connection?.saveData)return;const jobs=current===1?[()=>loadShadow(3,1),()=>loadRupture(),()=>loadShadow(5,1)]:[2,6,7].includes(current)?[()=>loadShadow(6,7),()=>loadRupture()]:[()=>loadShadow(3,1),()=>loadShadow(5,1),()=>loadRupture()];
  if(this.warmed)return;this.warmed=true;this.warmTimer=setTimeout(async()=>{for(const job of jobs){if(this.dead||document.hidden||!canPrepare())break;try{await job()}catch(_){}}if(prepareGraphics&&!this.dead&&!document.hidden&&canPrepare()){try{this.painter??=new ElementPainter(this.surface);this.painter.prepareRupture();}catch(_){}}this.warmed=false;},120);}
 async run(ctl,from,to,seq){
  if(!this.supported(ctl))return false;
  const [a,b]=canonicalPair(from,to),shadow=shadowPairs.has(`${a}-${b}`),duration=shadow?800:1500,keys=shadow||a===5?[a,b]:[1,5,2],v=ctl.v;
  let data,success=false;const original=from,other=keys.filter(k=>k!==original);let state=null;
  const clean=(keep)=>{for(const k of keys){const x=v[k];x.playbackRate=1;x.style.opacity=k===keep?'1':'0';x.style.zIndex=k===keep?'1':'0';x.classList.toggle('is-visible',k===keep);x.autoplay=k===keep;if(k!==keep){if(ctl.releaseMedia)ctl.releaseMedia(k);else clearVideo(x)}}this.painter?.hide();};
  const aborted=()=>this.dead||ctl.destroyed||document.hidden;
  try{
   const preparation=waitLimit(Promise.all([shadow?loadShadow(a,b):loadRupture(),...keys.map(k=>ctl.ready(v[k],ctl.urls[k]))]),10000);
   [data]=await (ctl.waitIntent?ctl.waitIntent(preparation,seq):preparation);
   if(aborted()||seq!==ctl.seq)return false;
   // Only the exact full-resolution 60-fps loop may be used with its tracking data.
   for(const k of keys){if(v[k].videoWidth!==1440||v[k].videoHeight!==2560||Math.abs(v[k].duration*60-counts[k])>1)throw Error('Loop não corresponde ao rastreamento: '+k);}
   const maps=shadow?data.maps:data.track.maps;
   // Source remains playing while incoming loops seek. Predict decode latency, then correct once if needed.
   let startPlan;const key=other.join('-');let lead=this.seekLead.get(key)??1;
   for(let attempt=0;attempt<2;attempt++){
    const start=frameIndex(v[original].currentTime,counts[original]),prediction=lead;const started=performance.now();
    const plan=startPlan=planLoopFrames(a,b,original,start+prediction,maps);
    await Promise.all(other.map(k=>{v[k].pause();return ctl.seek(v[k],(plan[k]+.12)/60)}));
    if(aborted()||seq!==ctl.seq)return false;
    lead=Math.max(0,Math.min(21,Math.round((performance.now()-started)*.06)));this.seekLead.set(key,lead);
    const now=frameIndex(v[original].currentTime,counts[original]);if(Math.abs(frameDelta(now,start+prediction,counts[original]))<=4||lead===0)break;
   }
   if(aborted()||seq!==ctl.seq)return false;
   this.painter??=new ElementPainter(this.surface);this.painter.prepareRupture();this.painter.begin();
   const latest=Object.fromEntries(keys.map(k=>[k,frameIndex(v[k].currentTime,counts[k])]));
   let previous=latest[original],elapsed=frameDelta(previous,startPlan[original],counts[original]);
   const callbacks=new Map();let p=original===a?0:1,last=0,settled=false;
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
     const driving=original;
     if(k===driving){try{watch();if(keys.some(key=>v[key].seeking||v[key].readyState<2)){listen(k);return;}elapsed+=frameDelta(latest[original],previous,counts[original]);previous=latest[original];for(const x of other){const error=frameDelta(startPlan[x]+elapsed,latest[x],counts[x]);const rate=1+Math.max(-.08,Math.min(.08,error*.025));if(Math.abs(v[x].playbackRate-rate)>.01)v[x].playbackRate=rate;}const dir=direction(a,b,ctl.target,p);const dt=last?Math.min(50,Math.max(0,now-last)):0;last=now;p=advance(p,dt,dir,duration);
       if(shadow)this.painter.shadow(data,v,latest,a,b,p);
       else this.painter.rupture(data,v,latest,a,p);
       if(dt>0)ctl.noteTransitionFrame?.();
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
   ctl.current=result;clean(result);ctl.edge=null;ctl.prepared=null;ctl.onCurrent(result);await ctl.play(v[result]);success=true;return true;
  }catch(e){if(!aborted()&&seq===ctl.seq)console.warn('Composição por elementos, usando transição de segurança:',e);return false;}
  finally{this.running=null;if(!success&&!this.dead&&!ctl.destroyed){clean(original);if(!document.hidden)ctl.play(v[original]).catch(()=>{});}else if(this.dead||ctl.destroyed)this.painter?.hide();}
 }
 destroy(){this.dead=true;clearTimeout(this.warmTimer);this.running?.cancel();this.painter?.destroy();}
}
