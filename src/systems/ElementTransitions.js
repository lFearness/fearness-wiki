import {ElementPainter,loadShadow,loadRupture} from './ElementPainter.js';
import {canonicalPair,direction,frameIndex,wrapFrame,advance} from './elementRoutes.js';
import {clearVideo} from './MediaLoader.js';
import {LOOP_FRAMES as counts,planLoopFrames,frameDelta} from './elementPhasePlan.js';
const shadowPairs=new Set(['3-1','5-1','6-7']);
const waitLimit=(promise,ms)=>{let t;return Promise.race([promise,new Promise((_,rej)=>{t=setTimeout(()=>rej(Error('Tempo limite da composição')),ms)})]).finally(()=>clearTimeout(t));};
export class ElementTransitions {
 constructor(frame,surface,deps={}){this.frame=frame;this.surface=surface;this.painter=null;this.dead=false;this.running=null;this.warmed=false;this.seekLead=new Map();this.preparedPairs=new Map();this.recovery=null;this.loadShadow=deps.loadShadow||loadShadow;this.loadRupture=deps.loadRupture||loadRupture;this.createPainter=deps.createPainter||(()=>new ElementPainter(this.surface));this.stallMs=deps.stallMs??2000;}
 // A visible transformation owns the surface until a valid endpoint replaces it.
 get pending(){return this.recovery!==null;}
 finish(ctl,keys,k){
  ctl.current=k;ctl.edge=null;ctl.prepared=null;
  for(const j of keys){const x=ctl.v[j];x.playbackRate=1;x.style.opacity=j===k?'1':'0';x.style.zIndex=j===k?'1':'0';x.classList.toggle('is-visible',j===k);x.autoplay=j===k;if(j!==k){if(ctl.releaseMedia)ctl.releaseMedia(j);else clearVideo(x)}}
  this.recovery=null;this.painter?.hide();ctl.onCurrent(k);
  // A rejected play after a valid endpoint must not undo the completed handoff.
  Promise.resolve().then(()=>ctl.play(ctl.v[k])).catch(()=>{});
 }
 async recover(ctl){
  const r=this.recovery;if(!r)return true;if(this.dead||ctl.destroyed||document.hidden)return false;
  const {a,b,keys,progress}=r;const seq=ctl.seq;
  const k=direction(a,b,ctl.target,progress)<0?a:b,v=ctl.v[k];
  try{
   await waitLimit(ctl.ready(v,ctl.urls[k]),5000);
   if(this.dead||ctl.destroyed||document.hidden||seq!==ctl.seq)return false;
   // Use the last decoded phase, not frame zero or an unrelated encoded clip.
   v.pause();await ctl.seek(v,(r.latest[k]+.12)/60);
   if(this.dead||ctl.destroyed||document.hidden||seq!==ctl.seq||v.seeking||v.readyState<2)return false;
   if(!this.surface.present(v,'elements'))return false;
   this.finish(ctl,keys,k);return true;
  }catch(e){if(!this.dead&&!ctl.destroyed&&!document.hidden){if(v.error)ctl.clearSource?.(v);console.warn('Recuperação de transformação pendente:',e);}return false;}
 }
 supported(ctl){return !this.dead&&this.surface?.available&&new URLSearchParams(globalThis.location?.search||'').get('transicoes')!=='legado'&&!!ctl.v[ctl.current]?.requestVideoFrameCallback&&typeof HTMLCanvasElement!=='undefined';}
 warm(current=0,canPrepare=()=>true,prepareGraphics=true){if(this.dead||globalThis.navigator?.connection?.saveData)return;const jobs=current===1?[()=>this.primePair(3,1),()=>this.primePair(5,1),()=>this.primePair(5,2)]:[2,6,7].includes(current)?[()=>this.primePair(6,7),()=>this.primePair(5,2)]:[()=>this.primePair(current===4||current===5?5:3,1),()=>this.primePair(5,2)];
  if(this.warmed)return;this.warmed=true;this.warmTimer=setTimeout(async()=>{if(prepareGraphics&&!this.dead&&!document.hidden&&canPrepare()){try{this.painter??=this.createPainter();this.painter.prepareRupture();}catch(_){}}for(const job of jobs){if(this.dead||document.hidden||!canPrepare())break;try{await job()}catch(_){}}this.warmed=false;},120);}
 // Pair-specific warm-up shares its in-flight promise with run(). Other
 // effects are not awaited before the exact requested family is ready.
 primePair(a,b){const key=`${a}-${b}`;if(this.dead)return Promise.reject(Error('Palco encerrado'));
  if(!this.preparedPairs.has(key)){const task=waitLimit(Promise.resolve().then(()=>shadowPairs.has(key)?this.loadShadow(a,b):this.loadRupture()),15000).catch(e=>{if(this.preparedPairs.get(key)===task)this.preparedPairs.delete(key);throw e});this.preparedPairs.set(key,task);task.catch(()=>{});}
  return this.preparedPairs.get(key);
 }
 async run(ctl,from,to,seq){
  if(!this.supported(ctl))return false;
  const [a,b]=canonicalPair(from,to),shadow=shadowPairs.has(`${a}-${b}`),duration=shadow?800:1500,keys=shadow||a===5?[a,b]:[1,5,2],v=ctl.v;
  let data,success=false,committed=false,progress=from===a?0:1,latest=null,lastGood=null;const original=from,other=keys.filter(k=>k!==original);
  const clean=(keep)=>{for(const k of keys){const x=v[k];x.playbackRate=1;x.style.opacity=k===keep?'1':'0';x.style.zIndex=k===keep?'1':'0';x.classList.toggle('is-visible',k===keep);x.autoplay=k===keep;if(k!==keep){if(ctl.releaseMedia)ctl.releaseMedia(k);else clearVideo(x)}}this.painter?.hide();};
  const aborted=()=>this.dead||ctl.destroyed||document.hidden;
  const timing={from,to,seq,prepareMs:null,graphicsMs:null,seekMs:0,seeks:0,firstFrameMs:null,outcome:'cancelled'},startedAt=performance.now();
  const report=()=>{try{ctl.onElementTiming?.({...timing,totalMs:performance.now()-startedAt});}catch(_){}};
  try{
   const preparation=waitLimit(Promise.all([this.primePair(a,b),...keys.map(k=>ctl.ready(v[k],ctl.urls[k]))]),10000);
   [data]=await (ctl.waitIntent?ctl.waitIntent(preparation,seq):preparation);timing.prepareMs=performance.now()-startedAt;
   if(aborted()||seq!==ctl.seq)return false;
   // Only the exact full-resolution 60-fps loop may be used with its tracking data.
   for(const k of keys){if(v[k].videoWidth!==1440||v[k].videoHeight!==2560||Math.abs(v[k].duration*60-counts[k])>1)throw Error('Loop não corresponde ao rastreamento: '+k);}
   const maps=shadow?data.maps:data.track.maps;
   // Source remains playing while incoming loops seek. Predict decode latency, then correct once if needed.
   let startPlan;const key=`${original}:${other.join('-')}`;let lead=this.seekLead.get(key)??1;
   // Prepare the graphics before the final timed seek, not after it.
   const graphicsAt=performance.now();if(this.painter?.mesh?.gl?.isContextLost?.()){this.painter.destroy();this.painter=null;}this.painter??=this.createPainter();this.painter.prepareRupture();timing.graphicsMs=performance.now()-graphicsAt;
   for(let attempt=0;attempt<2;attempt++){
    const start=frameIndex(v[original].currentTime,counts[original]),prediction=lead;const started=performance.now();
    const plan=startPlan=planLoopFrames(a,b,original,start+prediction,maps);
    const seeks=Promise.all(other.map(k=>{v[k].pause();return ctl.seek(v[k],(plan[k]+.12)/60)}));
    await (ctl.waitIntent?ctl.waitIntent(seeks,seq):seeks);timing.seeks++;timing.seekMs+=performance.now()-started;
    if(aborted()||seq!==ctl.seq)return false;
    lead=Math.max(0,Math.min(21,Math.round((performance.now()-started)*.06)));this.seekLead.set(key,lead);
    const now=frameIndex(v[original].currentTime,counts[original]);
    // Compare the decoded destination with the map for the actual source phase.
    // Near a plateau in the map a second expensive seek would be redundant.
    if(shadow&&b===1){const actual=planLoopFrames(a,b,original,now,maps);if(other.every(k=>Math.abs(frameDelta(frameIndex(v[k].currentTime,counts[k]),actual[k],counts[k]))<=2)){startPlan=actual;break;}}
    if(Math.abs(frameDelta(now,start+prediction,counts[original]))<=4||lead===0)break;
   }
   if(aborted()||seq!==ctl.seq)return false;
   this.painter.begin();
   latest=Object.fromEntries(keys.map(k=>[k,frameIndex(v[k].currentTime,counts[k])]));
   let previous=latest[original],elapsed=frameDelta(previous,startPlan[original],counts[original]);
   const callbacks=new Map();let p=original===a?0:1,last=0,settled=false,paintErrors=0;
   const cancel=()=>{for(const [k,h] of callbacks)v[k].cancelVideoFrameCallback?.(h);callbacks.clear();};
   const result=await new Promise((resolve,reject)=>{
    let watchdog;
    const end=(value,error)=>{if(settled)return;settled=true;clearTimeout(watchdog);cancel();this.running=null;if(error)reject(error);else resolve(value);};
    const watch=()=>{clearTimeout(watchdog);watchdog=setTimeout(()=>end(null,Error('Quadro da composição indisponível')),this.stallMs)};
    this.running={cancel:()=>end(null,Error('Composição interrompida'))};
    const listen=k=>{callbacks.set(k,v[k].requestVideoFrameCallback((now,meta)=>{
     callbacks.delete(k);if(settled)return;if(aborted()){end(null,Error('Palco indisponível'));return;}
     latest[k]=frameIndex(meta.mediaTime,counts[k]);
     // The active source frame drives progress. All overlays use that frame's PTS.
     const driving=original;
     if(k===driving){try{
       // Keep the visual clock stationary while a contributing frame is missing.
       const dt=last?Math.min(50,Math.max(0,now-last)):0;last=now;
       if(keys.some(key=>v[key].seeking||v[key].readyState<2)){listen(k);return;}
       elapsed+=frameDelta(latest[original],previous,counts[original]);previous=latest[original];
       for(const x of other){const error=frameDelta(startPlan[x]+elapsed,latest[x],counts[x]);const rate=1+Math.max(-.08,Math.min(.08,error*.025));if(Math.abs(v[x].playbackRate-rate)>.01)v[x].playbackRate=rate;}
       const dir=direction(a,b,ctl.target,p),next=advance(p,dt,dir,duration);
       // Advance only after a complete frame has actually been presented.
       if(shadow)this.painter.shadow(data,v,latest,a,b,next);
       else this.painter.rupture(data,v,latest,a,next);
       if(this.surface.owner!=='elements')throw Error('Quadro não apresentado');
       p=progress=next;lastGood={...latest};paintErrors=0;
       if(p!==(original===a?0:1)){committed=true;if(timing.firstFrameMs===null)timing.firstFrameMs=performance.now()-startedAt;ctl.noteTransitionFrame?.();}
       watch();
       if((p===0&&dir<0)||(p===1&&dir>0)){end(p===0?a:b);return;}
      }catch(e){
       // Allow a brief graphics failure to recover at the same progress.
       if(committed&&++paintErrors<=2){listen(k);return;}
       end(null,e);return;
      }}
     if(!settled)listen(k);
    }));};
    watch();keys.forEach(listen);
    // Both loops play only for the short transformation. The overload→Rupture
    // route also uses the unsealed reserve loop to reveal the skin under the seals.
    Promise.all(keys.map(k=>ctl.play(v[k]))).catch(e=>end(null,e));
   });
   if(result==null||aborted())throw Error("Entrega interrompida");
   timing.outcome="complete";success=true;this.finish(ctl,keys,result);return true;
   }catch(e){
   if(committed&&!this.dead&&!ctl.destroyed){
    // Never release to the original loop or restart a legacy clip after progress.
    // Retain ownership and try to deliver the requested endpoint on recovery.
    timing.outcome="recovery";this.recovery={a,b,keys,progress,latest:{...lastGood}};for(const k of keys){v[k].pause();v[k].playbackRate=1;}
    if(!document.hidden)console.warn('Transformação preservada; recuperação sem reinício:',e);
    return true;
   }
   if(!aborted()&&seq===ctl.seq)timing.outcome='fallback';if(!aborted()&&seq===ctl.seq)console.warn('Preparação da composição falhou antes do progresso:',e);return false;
  }finally{report();this.running=null;if(!success&&!this.recovery&&!this.dead&&!ctl.destroyed){clean(original);if(!document.hidden)ctl.play(v[original]).catch(()=>{});}else if(this.dead||ctl.destroyed)this.painter?.hide();}
 }
 destroy(){this.dead=true;clearTimeout(this.warmTimer);this.running?.cancel();this.painter?.destroy();this.preparedPairs.clear();}
}
