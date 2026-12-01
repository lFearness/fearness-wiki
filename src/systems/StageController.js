// Controlador do palco (corpo inteiro). Independente do React: opera sobre elementos
// <video> recebidos por referência e usa só APIs nativas de mídia.
// Índices dos vídeos: 0 Normal · 1 Sobrecarga · 2 Rupture · 3 Reserva ·
//                     4 Normal→Sobrecarga · 5 Sobrecarga→Normal (84 quadros a 60 fps).
// Os três corpos ficam empilhados no mesmo lugar; a troca é uma sobreposição em que o
// vídeo novo entra no quadro escolhido por tabela de correspondência (continuidade do movimento).
import frameMap from './data/stageFrameMap.json';
import { LOOP_COUNT,route,reverseEdge,reverseTime,shouldReverse,redirectEdge,clipRate,entryBlend,exitBlend,seamInfo,seamEntry,seamExitPhase,internalInfo,internalExitPhase } from './stageRoutes.js';
import {clearVideo} from './MediaLoader.js';
import {playbackHealth,boundedPlay} from './playbackHealth.js';
import {intentWarmKeys,intentWait,firstElementHop} from './stageWarm.js';
import {resolveMedia} from './mediaPolicy.js';
import overlayMap from './data/bodyOverlayMap.json';
import endpoints from './data/stageEndpoints.json';
import {elementPath,isElementPair} from './elementRoutes.js';
import {isSyncedOverlay,overlayPhase,overlayDuration,overlayClock,overlayError,overlayRate} from './overlayTiming.js';

const ez = x => x * x * (3 - 2 * x);
const RUPTURE = new Set([2,6,7]);

export class StageController {
  /**
   * @param {HTMLVideoElement[]} videos  seis elementos, na ordem dos índices acima
   * @param {string[]} urls              url de cada vídeo
   * @param {object} hooks
   *   motion(): bool                    false = sem animação (apenas trocar o quadro)
   *   onBusy(bool)                      indica que há uma troca em andamento (aria-busy)
   *   onSource(video,url,mode)          opcional: o carregador decide como definir o src
   */
  constructor(videos, urls, hooks = {}) {
    this.v = videos; this.urls = urls;
    this.motion = hooks.motion || (() => true);
    this.onBusy = hooks.onBusy || (() => {}); this.onCurrent=hooks.onCurrent||(()=>{}); this.edge=null; this.prepared=null;
    this.onSource = hooks.onSource || ((v, url, mode) => { if (v.preload !== mode) v.preload = mode; if (!v.hasAttribute('src')) v.src = resolveMedia(url); });
    this.elements=hooks.elements||null;this.elementsFailed=false;
    this.target = hooks.initial ?? 0; this.current = this.target; this.seq = 0; this.working = false; this.failed = false;
    this.playing = new WeakMap(); this.loading=new WeakMap(); this.seeking=new WeakMap(); this.intent=new AbortController();
    this.warmBudget=hooks.warmBudget||(()=>0);this.warmTimer=0;this.warmJob=null;this.warmRetry=new Map();this.requestAt=null;this.onLatency=hooks.onLatency||(()=>{});this.onElementTiming=hooks.onElementTiming||(()=>{});
    this.health=playbackHealth();this.healthJob=null;this.lastRecoveryPoll=0;this.recoveryTimer=0;this.recoveryRetries=0;this.watch = 0; this.destroyed = false; this.overlayLead = new Map();
    this._onVis = () => {
      if (document.hidden) { this.seq++;this.intent.abort();this.intent=new AbortController();clearTimeout(this.warmTimer);this.v.forEach(v => v.pause());if(!this.working)this.pruneWarm(); }
      else {this.health.reset();this.recoveryRetries=0;this.resume();this.scheduleWarm();}
    };
    document.addEventListener('visibilitychange', this._onVis);
    this._onWake=()=>{if(!document.hidden){this.health.reset();this.recoveryRetries=0;this.resume();this.scheduleWarm();}};
    globalThis.window?.addEventListener('pageshow',this._onWake);globalThis.window?.addEventListener('online',this._onWake);document.addEventListener('resume',this._onWake);
    this._configure();
  }

  _configure() {
    this.v.forEach((v, k) => {
      v.muted = true; v.defaultMuted = true; v.volume = 0; v.loop = k < LOOP_COUNT;
      v.playsInline = true; v.disablePictureInPicture = true; v.disableRemotePlayback = true;
      v.tabIndex = -1; v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
      v.style.opacity = k === this.current ? '1' : '0';
      v.style.zIndex = k === this.current ? '1' : '0';
      v.classList.toggle('is-visible', k === this.current);
      v.setAttribute('data-stage-ready', '');
      v.autoplay = k === this.current && this.motion();
      v.setAttribute('preload', k === this.current ? 'auto' : 'none');
    });
  }

  // ---------- primitivas de mídia ----------
  ready(v, url) {
    this.onSource(v, url, 'auto');
    if (v.readyState >= 2) return Promise.resolve();
    const src=v.getAttribute('src'), existing=this.loading.get(v);
    if(existing?.src===src)return existing.task;
    let cancel;const task=new Promise((res, rej) => {
      let timer;
      const clean = () => { clearTimeout(timer); v.removeEventListener('loadeddata', ok); v.removeEventListener('canplay', ok); v.removeEventListener('error', bad); };
      const ok = () => { if (v.readyState >= 2) { clean(); res(); } };
      const bad = () => { clean(); const current=v.getAttribute?.('src');if(current&&current!==url&&current===resolveMedia(url)&&!this.destroyed){this.loading.delete(v);clearVideo(v);v.preload='auto';v.src=url;this.ready(v,url).then(res,rej);return;}rej(Error('Mídia indisponível')); };
      cancel=()=>{clean();rej(Error('Mídia liberada'));};
      v.addEventListener('loadeddata', ok); v.addEventListener('canplay', ok); v.addEventListener('error', bad);
      timer = setTimeout(bad, 10000); ok();
    });
    const record={src,task,cancel};this.loading.set(v,record);const done=()=>{if(this.loading.get(v)===record)this.loading.delete(v)};task.then(done,done);return task;
  }

  noteTransitionFrame(){if(this.requestAt!==null){const ms=performance.now()-this.requestAt;this.requestAt=null;this.onLatency(ms);}}
  waitIntent(task,seq){if(seq!==this.seq){Promise.resolve(task).catch(()=>{});return Promise.reject(Error('Intenção substituída'));}return intentWait(task,this.intent.signal);}
  warmList(){return this.destroyed||document.hidden||!this.motion()?[]:intentWarmKeys(this.current,this.target,this.warmBudget());}
  clearSource(v){this.seeking.get(v)?.cancel();const pending=this.loading.get(v);this.loading.delete(v);pending?.cancel();clearVideo(v);}
  releaseMedia(k){const v=this.v[k];if(!v||k===this.current)return;v.pause();v.autoplay=false;if(!this.warmList().includes(k))this.clearSource(v);}
  pruneWarm(){if(this.elements?.pending)return;this.v.forEach((v,k)=>{if(k!==this.current&&!v.classList.contains('is-visible')&&v.hasAttribute('src'))this.releaseMedia(k);});}
  scheduleWarm(ms=80){clearTimeout(this.warmTimer);if(this.destroyed||this.working||this.elements?.pending||document.hidden)return;this.warmTimer=setTimeout(()=>this.warmNext(),ms);}
  async warmNext(){if(this.destroyed||this.working||this.elements?.pending||this.warmJob||document.hidden||this.v[this.current]?.readyState<2)return;this.pruneWarm();if(this.warmList().length)this.elements?.warm(this.current,()=>!this.working&&!this.destroyed&&!document.hidden&&this.warmBudget()>0,this.warmBudget()>1);const k=this.warmList().find(k=>this.v[k].readyState<2&&(this.warmRetry.get(k)||0)<=Date.now());if(k===undefined)return;const job=this.warmJob={k};try{await this.ready(this.v[k],this.urls[k]);this.warmRetry.delete(k);}catch(_){this.warmRetry.set(k,Date.now()+10000);}finally{if(this.warmJob===job)this.warmJob=null;if(!this.destroyed&&!this.working){this.pruneWarm();this.scheduleWarm();}}}


  // A new intent can stop waiting for an old seek, without discarding the
  // decoder. A different seek supersedes the old listener and cannot resolve
  // against its stale seeked event. Shared requests for the same frame coalesce.
  seek(v, t) {
    t = Math.max(0, Math.min((Number.isFinite(v.duration) ? v.duration : 999) - 1/120, t));
    const existing=this.seeking.get(v);
    if(existing&&Math.abs(existing.time-t)<.006)return existing.task;
    existing?.cancel();
    if (!v.seeking && Math.abs(v.currentTime - t) < .012 && v.readyState >= 2) return Promise.resolve();
    let cancel;const task=new Promise((res, rej) => {
      let timer;
      const events=['seeked','loadeddata','canplay'];
      const clean = () => { clearTimeout(timer);for(const e of events)v.removeEventListener(e,ok);v.removeEventListener('error',bad); };
      const ok = () => { if(!v.seeking&&v.readyState>=2&&Math.abs(v.currentTime-t)<.017){clean();res();} };
      const bad = () => { clean(); rej(Error('Busca de quadro indisponível')); };
      cancel=()=>{clean();rej(Error('Busca de quadro substituída'));};
      for(const e of events)v.addEventListener(e,ok);v.addEventListener('error',bad);
      timer = setTimeout(bad, 3000);
      try { v.currentTime = t;ok(); } catch (_) { bad(); }
    });
    const record={time:t,task,cancel};this.seeking.set(v,record);
    const done=()=>{if(this.seeking.get(v)===record)this.seeking.delete(v)};task.then(done,done);return task;
  }

  // Called only during an intermediate overlay, after its incoming frame is
  // decoded. No speculative video is played or sought. Keep within the same
  // three-neighbor budget; the foreground hop never awaits this work.
  primeFollowing(from,next){
    if(this.destroyed||document.hidden||this.warmBudget()<2||this.target===next)return;
    const candidates=this.warmList().filter(k=>k!==next);
    const k=candidates.find(k=>this.v[k].readyState<2&&!this.loading.has(this.v[k]));
    if(k===undefined||this.warmJob)return;
    const job=this.warmJob={k};this.ready(this.v[k],this.urls[k]).catch(()=>{}).finally(()=>{if(this.warmJob===job)this.warmJob=null;if(!this.destroyed&&!this.working)this.scheduleWarm();});
  }

  play(v) {
    if (document.hidden || !this.motion()) return Promise.resolve();
    if (!v.paused && !this.playing.has(v)) return Promise.resolve();
    if (this.playing.has(v)) return this.playing.get(v);
    try {
      const p = boundedPlay(v).finally(() => {if(this.playing.get(v)===p)this.playing.delete(v);});
      this.playing.set(v, p); return p;
    } catch (e) { return Promise.reject(e); }
  }

  painted(v) { // espera o primeiro quadro apresentado (ou 160 ms)
    return new Promise(res => {
      let done = false; let handle=0,timer=0; const fin = () => { if (!done) { done = true; clearTimeout(timer); if(handle)v.cancelVideoFrameCallback?.(handle);res(); } };
      if (v.requestVideoFrameCallback) handle=v.requestVideoFrameCallback(fin);
      timer=setTimeout(fin, 160);
    });
  }

  // Quadro de entrada que preserva a pose: converte o tempo do vídeo atual no do novo.
  match(kind, from, to, time) {
    if(kind==='body'&&isSyncedOverlay(from,to))return this.loopTime(to,overlayPhase(from,to,time));
    if(kind==='body'&&overlayMap[from+'-'+to]){const a=overlayMap[from+'-'+to];return this.loopTime(to,a[Math.max(0,Math.min(a.length-1,Math.round(time*10)))]/10);}
    const mapIndex=n=>n===8?4:n===9?5:n;
    const a = (kind==='body'&&overlayMap[from+'-'+to])||((kind==='body'&&(from===4||from===5||to===4||to===5||from===6||to===6||from===7||to===7))?null:frameMap[kind]?.[mapIndex(from)+'-'+mapIndex(to)]);
    if (!a?.length) return time % (Number.isFinite(this.v[to]?.duration)?this.v[to].duration:999);
    return a[Math.max(0, Math.min(a.length - 1, Math.round(time * 10)))] / 10;
  }

  loopTime(k,t){const d=this.v[k]?.duration;return Number.isFinite(d)&&d>0?((t%d)+d)%d:Math.max(0,t);}

  // Prepare the exact exit frame BEFORE showing the animated clip. The loop is
  // decoded but paused, leaving only the current body + one incoming video playing.
  exitPlan(e){
    const rate=clipRate(e,e.stop), lead=internalInfo(e)?(internalInfo(e).exitFrames-1)/60:(exitBlend(e)+(seamInfo(e)?15:35))/1000;
    const at=Math.max(e.entry||0,e.stop-rate*lead);
    const forward=e.clip%2===0?e.clip:e.clip-1, measured=endpoints[forward];
    const resume=(e.to===3?measured?.reserveStart:e.clip%2===0?(measured?.cleanEnd??measured?.end):measured?.start)??e.resume??this.match('body',e.clip,e.to,e.stop);
    return {edge:e,at,phase:this.loopTime(e.to,internalExitPhase(e,at)??seamExitPhase(e,at)??(resume-(e.stop-at)/rate))};
  }
  async prepareExit(e,seq=this.seq){
    const v=this.v[e.to];
    await this.waitIntent(this.ready(v,this.urls[e.to]),seq);if(seq!==this.seq||this.destroyed)throw Error("Intenção substituída");v.pause();v.playbackRate=1;
    const p=this.exitPlan(e);await this.waitIntent(this.seek(v,p.phase),seq);if(seq!==this.seq||this.destroyed)throw Error("Intenção substituída");this.prepared=p;return p;
  }
  fade(old,v,ms,limit=null,incomingEdge=null,sync=null){
    v.classList.add('is-visible');old.style.zIndex='1';old.style.opacity='1';v.style.zIndex='2';v.style.opacity='0';
    const from=this.v.indexOf(old),to=this.v.indexOf(v),reversible=from<LOOP_COUNT&&to<LOOP_COUNT;
    return new Promise(res=>{let alpha=0,last=performance.now();const step=now=>{
      const dt=Math.min(100,Math.max(0,now-last));last=now;
      this.updateClipRate(old,this.edge);this.updateClipRate(v,incomingEdge);
      if(sync&&v.readyState>=2&&!v.seeking){const rate=overlayRate(overlayError(sync,old.currentTime,v.currentTime));if(Math.abs(v.playbackRate-rate)>.01)v.playbackRate=rate;}
      const back=(reversible||!!seamInfo(incomingEdge)||!!internalInfo(incomingEdge))&&this.target===from;
      // During the final delivery, allow a changed intent to reverse before the handoff.
      // If the clean endpoint is reached, complete the handoff and immediately route again.
      const abortExit=!!(seamInfo(this.edge)||internalInfo(this.edge))&&to===this.edge.to&&this.target===this.edge.from&&limit!==null&&old.currentTime<limit-.03;
      const retreat=back||abortExit;
      alpha=Math.max(0,Math.min(1,alpha+(retreat?-1:1)*dt/Math.max(1,ms)));
      // Nunca mostrar a cauda antiga, incorporada nos clipes externos, se a renderização atrasar.
      if(limit!==null&&old.currentTime>=limit)alpha=1;
      v.style.opacity=String(ez(alpha));if(alpha>0)this.noteTransitionFrame();
      if(this.destroyed){if(sync)v.playbackRate=1;res(false);return;}
      if((retreat&&alpha<=0)||document.hidden&&retreat){v.style.opacity='0';v.classList.remove('is-visible');v.pause();if(sync)v.playbackRate=1;res(false);return;}
      if(alpha>=1||document.hidden){v.style.opacity='1';v.style.zIndex='1';old.style.opacity='0';old.style.zIndex='0';old.classList.remove('is-visible');old.autoplay=false;v.autoplay=v.loop;old.pause();if(sync)v.playbackRate=1;res(true);return;}
      requestAnimationFrame(step);
    };if(document.hidden)step(last+ms);else requestAnimationFrame(step);});
  }

  updateClipRate(v,e){if(!e||this.v[e.clip]!==v)return;const rate=clipRate(e,v.currentTime);if(Math.abs(v.playbackRate-rate)>.002)v.playbackRate=rate;}

  // ---------- troca de vídeo ----------
  async swap(next, choose, ms, seq, mirror = false, options = {}) {
    const from = this.current, old = this.v[from], v = this.v[next];
    if (next === from) return true;
    try{await this.waitIntent(this.ready(v, this.urls[next]),seq);}catch(e){if(seq!==this.seq){this.releaseMedia(next);return false;}throw e;}
    if (seq !== this.seq || document.hidden || this.destroyed) { if(!this.destroyed)this.releaseMedia(next);return false; }
    v.pause(); v.playbackRate=options.rate||1; v.classList.add('is-visible');
    
    try {
      let sync=null;
      if(options.overlay){
        v.style.opacity='0';
        // O corpo visível continua tocando enquanto o quadro do próximo é buscado.
        // Estima a latência pelo histórico do vídeo, com apenas uma nova tentativa
        // se a primeira busca atrasar muito; nunca espera uma fase futura do loop.
        let lead=this.overlayLead.get(next)??1/60;
        for(let attempt=0;attempt<2;attempt++){
          sync=overlayClock(from,next,old.currentTime,lead);
          const started=performance.now();
          await this.waitIntent(this.seek(v,this.loopTime(next,sync.target)),seq);
          const spent=Math.max(0,Math.min(.35,(performance.now()-started)/1000));
          this.overlayLead.set(next,spent);lead=spent;
          if(seq!==this.seq||document.hidden||this.destroyed)break;
          if(Math.abs(overlayError(sync,old.currentTime,v.currentTime))<=.045||spent<.008)break;
        }
      }else if(!options.prepared)await this.waitIntent(this.seek(v, choose(old.currentTime)),seq);
      if (seq !== this.seq || document.hidden || this.destroyed) { v.classList.remove('is-visible');if(!this.destroyed)this.releaseMedia(next);return false; }
      this.updateClipRate(v,options.edge);
      await this.waitIntent(this.play(v),seq);
      // A seeked, decoded loop already has a valid frame. Waiting for another
      // presented frame here used to consume the remaining tail of the clip.
      if(v.readyState<2)await this.painted(v);
      if (seq !== this.seq || document.hidden || this.destroyed) { v.classList.remove('is-visible');if(!this.destroyed)this.releaseMedia(next);return false; }
      if(options.overlay)this.primeFollowing(from,next);
      if(!await this.fade(old,v,ms,options.limit??null,options.edge,sync)){if(!this.destroyed)this.releaseMedia(next);return false;}
      this.current = next; if(next<LOOP_COUNT){this.prepared=null;this.onCurrent(next);this.v.forEach((x,k)=>{if(k!==next&&!x.classList.contains("is-visible")&&x.hasAttribute("src"))this.releaseMedia(k)})}else if(!this.destroyed)this.clearSource(old); return true;
    } catch (e) {
      v.classList.remove('is-visible'); if (mirror) this.play(old).catch(() => {}); if(seq!==this.seq||this.destroyed){if(!this.destroyed)this.releaseMedia(next);return false;}throw e;
    }
  }

  wait(k, at, seq) {
    return new Promise((res,rej) => {
      let last=this.v[k].currentTime,changed=performance.now(),raf=0,timer=0,done=false;
      const end=error=>{if(done)return;done=true;globalThis.cancelAnimationFrame?.(raf);clearTimeout(timer);error?rej(error):res();};
      const tick = () => {
        if(done)return;const v = this.v[k];this.updateClipRate(v,this.edge);
        if(seq!==this.seq||document.hidden||this.destroyed||v.ended||v.currentTime>=at){end();return;}
        if(Math.abs(v.currentTime-last)>.005){last=v.currentTime;changed=performance.now();}
        if(v.error||performance.now()-changed>5000){end(Error('Clipe sem progresso'));return;}
        raf=requestAnimationFrame(tick);
      };
      // A suspended requestAnimationFrame must not leave the route locked.
      const poll=()=>{if(done)return;if(seq!==this.seq||document.hidden||this.destroyed){end();return;}if(performance.now()-changed>5000){end(Error('Clipe sem progresso'));return;}timer=setTimeout(poll,1000);};
      timer=setTimeout(poll,1000);tick();
    });
  }

  // ---------- fila de trocas: não bloqueia a interação ----------
  async drive() {
    if (this.working || this.healthJob || document.hidden || this.destroyed) return;
    this.working = true;
    try {
      while ((this.current !== this.target || this.elements?.pending) && !document.hidden && !this.destroyed) {
        // An already presented composition is a transaction: recover it before routing again.
        if(this.elements?.pending){
          this.onBusy(true);const seq=this.seq;
          if(await this.elements.recover(this)){this.recoveryRetries=0;clearTimeout(this.recoveryTimer);continue;}
          if(seq!==this.seq)continue;
          // Limited automatic retries. Never route from the old logical state while the surface is held.
          if(!this.destroyed&&!document.hidden&&this.recoveryRetries<2){this.recoveryRetries++;clearTimeout(this.recoveryTimer);this.recoveryTimer=setTimeout(()=>this.drive(),500*this.recoveryRetries);}
          break;
        }
        const from = this.current, to = this.target, seq = this.seq, v = this.v[from];
        this.onBusy(true);
        try {
          if (!this.motion()) {
            await this.ready(this.v[to], this.urls[to]);
            if (seq !== this.seq) continue;
            v.pause(); v.style.opacity = '0'; v.style.zIndex = '0'; v.classList.remove('is-visible'); v.autoplay = false;
            const t = this.v[to]; t.classList.add('is-visible'); t.style.opacity = '1'; t.style.zIndex = '1';
            this.current = to; this.edge=null; this.onCurrent(to); this.clearSource(v); continue;
          }
          if(this.failed){await this.swap(to,t=>this.match('body',from,to,t),200,seq);this.edge=null;continue;}
          if(from>=LOOP_COUNT&&this.edge){
            let e=this.edge;
            const branch=redirectEdge(e,to,v.currentTime);
            if(branch){if(branch.settle!==undefined){if(await this.swap(branch.settle,()=>this.loopTime(branch.settle,branch.time),180,seq)){this.edge=null;this.prepared=null;}continue;}if(branch.same){this.edge=e=branch.edge;this.prepared=null;}else{
              if(await this.swap(branch.edge.clip,t=>Math.max(branch.edge.entry||0,Math.min(branch.edge.stop,internalInfo(e)?(e.from===branch.edge.from?t:reverseTime(e,t)):e.to===branch.edge.from&&e.from!==branch.edge.to?reverseTime(e,t):t)),65,seq,true,{rate:branch.edge.rate,edge:branch.edge})){this.edge=branch.edge;this.prepared=null;}continue;}}
            if(shouldReverse(e,to)){
              const rev=reverseEdge(e);
              if(rev&&await this.swap(rev.clip,t=>Math.max(rev.entry||0,Math.min(rev.stop,reverseTime(e,t))),65,seq,true,{rate:rev.rate,edge:rev})){this.edge=rev;this.prepared=null;}continue;
            }
            // Reutilizar a preparação feita antes de entrar no clipe. Só uma
            // inversão/redirecionamento exige uma nova preparação.
            let plan=this.prepared;
            if(plan?.edge!==e||this.v[e.to].readyState<2){
              try{plan=await this.prepareExit(e);}catch(_){plan=this.exitPlan(e);}
            }
            if(seq!==this.seq||document.hidden)continue;
            await this.wait(from,plan.at,seq);if(seq!==this.seq||document.hidden)continue;
            const already=this.prepared===plan&&this.v[e.to].readyState>=2;
            if(await this.swap(e.to,t=>this.loopTime(e.to,internalExitPhase(e,t)??seamExitPhase(e,t)??plan.phase),exitBlend(e),seq,false,{prepared:already&&(!(seamInfo(e)||internalInfo(e))||Math.abs(v.currentTime-plan.at)<.035),limit:e.stop})){this.edge=null;}continue;
          }
          // New phase-free compositions. Old encoded clips remain a fallback.
          if(this.elements&&!this.elementsFailed&&from<LOOP_COUNT&&this.elements.supported(this)){
            const next=elementPath(from,to)[1];
            if(next!==undefined&&isElementPair(from,next)){
              const ok=await this.elements.run(this,from,next,seq);
              if(ok)continue;
              if(seq!==this.seq||document.hidden||this.destroyed)continue;
              this.elementsFailed=true;
            }else if(next!==undefined&&isSyncedOverlay(from,next)){
              await this.swap(next,t=>this.match('body',from,next,t),overlayDuration(from,next),seq,false,{overlay:true});continue;
            }
          }
          const e=route(from,to)[0];
          if(!e)break;
          if(e.clip==null){const overlay=isSyncedOverlay(from,e.to);await this.swap(e.to,t=>this.match('body',from,e.to,t+.05),overlay?overlayDuration(from,e.to):200,seq,false,{overlay});continue;}
          // Prepare primeiro a saída e o clipe, com o corpo atual em movimento.
          // Isso evita buscar o quadro final quando a transformação já terminou.
          const out=this.v[e.to];
          await Promise.allSettled([this.prepareExit(e,seq),this.waitIntent(this.ready(this.v[e.clip],this.urls[e.clip]),seq)]);
          if(seq!==this.seq||document.hidden||this.destroyed){if(!this.destroyed){if(e.to!==this.current)this.releaseMedia(e.to);if(e.clip!==this.current)this.releaseMedia(e.clip);}this.prepared=null;continue;}
          if(await this.swap(e.clip,t=>seamEntry(e,t),entryBlend(e),seq,false,{rate:e.rate,edge:e})){this.edge=e;}else if(!this.destroyed&&e.to!==this.current){this.releaseMedia(e.to);this.prepared=null;}


        } catch (e) {
          if (seq !== this.seq) continue;
          // Falha numa transição intermediária: tenta uma vez a troca direta.
          if (!this.failed) { this.failed = true; continue; }
          console.warn('Palco:', e); break;
        }
      }
    } finally { this.working = false; this.onBusy(false); if(!this.elements?.pending&&this.current===this.target&&this.current<LOOP_COUNT){this.prepared=null;this.v.forEach((v,k)=>{if(k!==this.current&&!v.classList.contains("is-visible")&&v.hasAttribute("src"))this.releaseMedia(k)});this.scheduleWarm();} }
  }

  // ---------- API pública ----------
  setTarget(n) {
    if (n === this.target) {if(this.elements?.pending){this.recoveryRetries=0;clearTimeout(this.recoveryTimer);this.drive();}return;}
    this.target = n; this.seq++;this.recoveryRetries=0;clearTimeout(this.recoveryTimer);this.requestAt=performance.now();this.intent.abort();this.intent=new AbortController();clearTimeout(this.warmTimer); this.failed = false; this.elementsFailed=false;
    // Start decoding the exact graphical family while the first intermediate
    // loop is being prepared. This never changes the displayed state.
    const pair=firstElementHop(this.current,n);
    if(!this.working&&!this.elements?.pending)this.pruneWarm();
    if(pair&&!this.destroyed&&this.warmBudget()>0&&this.motion()&&!document.hidden)this.elements?.primePair?.(...pair)?.catch(()=>{});
    // Prepare the overload destination as soon as the full intent is known,
    // rather than waiting for the reserve intermediary's first decoded frame.
    if(!this.destroyed&&!document.hidden&&this.motion()&&this.warmBudget()>=2&&this.current<LOOP_COUNT){
      const path=elementPath(this.current,n);
      if(path.length>2&&(n===1||this.current===1)&&path.every(k=>[0,1,3,4,5].includes(k))&&this.warmList().includes(n))this.ready(this.v[n],this.urls[n]).catch(()=>{});
    }
    this.drive();
  }

  resume() {
    if (document.hidden || !this.motion() || this.destroyed) return;
    const v = this.v[this.current];
    if (!this.working&&!this.elements?.pending) {
      v.classList.add('is-visible'); v.autoplay = v.loop;
      if (!v.hasAttribute('src')) this.onSource(v, this.urls[this.current], 'auto');
      if (v.paused && !v.ended && !v.error && !this.healthJob) this.play(v).catch(() => {});
    }
    this.drive();
  }

  // The watchdog is installed before the first load, and remains active if
  // startup fails. Never touch a decoder owned by an in-flight composition.
  checkHealth(now=performance.now()) {
    if(this.destroyed||document.hidden||!this.motion()){this.health.reset();return;}
    if(this.working||this.healthJob){this.health.reset();return;}
    if(this.elements?.pending){
      if(now-this.lastRecoveryPoll>=5000){this.lastRecoveryPoll=now;this.recoveryRetries=0;this.drive();}return;
    }
    const k=this.current,v=this.v[k],action=this.health.check(v,now);
    if(!action){if(this.current!==this.target&&now-this.lastRecoveryPoll>=5000){this.lastRecoveryPoll=now;this.failed=false;this.elementsFailed=false;this.drive();}return;}
    const phase=Number.isFinite(v.currentTime)?v.currentTime:0;
    const job=Promise.resolve().then(async()=>{
      if(this.destroyed||document.hidden||this.current!==k||this.working)return;
      if(action==='reload'){
        this.clearSource(v);await this.ready(v,this.urls[k]);
        if(this.destroyed||document.hidden||this.current!==k)return;
        if(phase>0)await this.seek(v,k<LOOP_COUNT?this.loopTime(k,phase):phase);
      }else if(v.ended&&k<LOOP_COUNT){await this.seek(v,0);}
      else if(!v.hasAttribute('src')||v.readyState<2){await this.ready(v,this.urls[k]);}
      if(this.destroyed||document.hidden||this.current!==k)return;
      // A stalled but technically playing decoder needs an actual pause/play.
      v.pause();await this.play(v);
    });this.healthJob=job;
    job.catch(()=>{}).finally(()=>{if(this.healthJob!==job)return;this.healthJob=null;if(!this.destroyed&&!document.hidden){if(this.current!==this.target){this.failed=false;this.elementsFailed=false;this.drive();}else this.scheduleWarm();}});
  }

  async start() {
    if(this.destroyed)return;
    if(!this.watch)this.watch=setInterval(()=>this.checkHealth(),1000);
    try { await this.ready(this.v[this.current], this.urls[this.current]); } catch (_) { return; }
    if(this.destroyed)return;this.play(this.v[this.current]).catch(() => {});
    this.scheduleWarm(100);
  }

  destroy() {
    this.destroyed = true; this.seq++;this.intent.abort();clearTimeout(this.recoveryTimer);clearTimeout(this.warmTimer); clearInterval(this.watch);this.elements?.destroy();
    document.removeEventListener('visibilitychange', this._onVis);document.removeEventListener('resume',this._onWake);globalThis.window?.removeEventListener('pageshow',this._onWake);globalThis.window?.removeEventListener('online',this._onWake);
    this.v.forEach(v=>this.clearSource(v));
  }
}
