import assert from 'node:assert/strict';
import {test} from 'node:test';
import {edges,route,reverseEdge,reverseTime,redirectEdge,internalInfo,internalExitPhase,entryBlend,exitBlend,seamEntry} from '../../src/systems/stageRoutes.js';
import {stageFraming,drawAlignedFrame} from '../../src/systems/stageFraming.js';
import {overlayFrames,isSyncedOverlay,overlayPhase,overlayClock,overlayError,overlayRate,overlayDuration} from '../../src/systems/overlayTiming.js';
const overlayPairs=[[0,3],[4,5],[2,6],[0,4],[3,5]];
test('sobreposições têm fase contínua por quadro, incluindo volta do loop',()=>{
 for(const pair of overlayPairs)for(const [a,b] of [pair,[...pair].reverse()]){
  assert(isSyncedOverlay(a,b));const na=overlayFrames[a],nb=overlayFrames[b];
  for(let i=0;i<na;i++){
   const phase=overlayPhase(a,b,i/60);assert(phase>=0&&phase<nb/60);
   if(na===nb)assert(Math.abs(phase-i/60)<1e-9);
   const clock=overlayClock(a,b,i/60,3/60),actual=(i+3)%na/60;
   assert(Math.abs(overlayError(clock,actual,clock.target))<1e-9);
   assert(Math.abs(overlayError(clock,(actual+2/60)%(na/60),(clock.target+2/60)%(nb/60)))<1e-9);
  }
  assert(overlayDuration(a,b)<=145);
 }
 assert(!isSyncedOverlay(4,1));assert(!isSyncedOverlay(2,7));assert.equal(overlayRate(0),1);assert.equal(overlayRate(1),1.12);assert.equal(overlayRate(-1),.88);
});
const internal=edges.filter(internalInfo);
test('quatro rotas internas usam a mídia inteira na faixa correta e geometria nativa',()=>{
 assert.equal(internal.length,4);
 for(const e of internal){const r=reverseEdge(e);assert.equal(e.frames,93);assert(Math.abs(reverseTime(e,e.entry)-r.stop)<1e-9);assert(Math.abs(reverseTime(e,e.stop)-r.entry)<1e-9);assert.equal(entryBlend(e),exitBlend(r));assert.equal(exitBlend(e),entryBlend(r));for(let i=0;i<93;i++){assert.deepEqual(stageFraming(e.clip,i/60),{sx:1,sy:1,dx:0,dy:0});const calls=[];drawAlignedFrame({drawImage:(...a)=>calls.push(a)},{videoWidth:1440,videoHeight:2560},e.clip,i/60,0,0,360,640);assert.equal(calls.length,1);}}
});
test('entrada acompanha a fase do loop sem saltar mais de três quadros; saída tem fase medida',()=>{
 for(const e of internal){for(let i=0;i<600;i++){const at=seamEntry(e,i/60);assert(at>=e.entry-1e-9&&at<=e.entry+3/60+1e-9);}const m=internalInfo(e);assert(Math.abs(internalExitPhase(e,e.stop)-m.endPhase)<1e-9);assert(internalExitPhase(e,e.stop-(m.exitFrames-1)/60)>=0);}
});
test('redirecionamentos internos não pulam para fora da faixa válida',()=>{
 for(const e of internal)for(let i=Math.ceil(e.entry*60);i<=Math.floor(e.stop*60+1e-6);i++)for(const target of [2,6,7]){const t=i/60,r=redirectEdge(e,target,t);if(r?.edge){assert.equal(r.edge.to,target);assert(r.time>=r.edge.entry-1e-9&&r.time<=r.edge.stop+1e-9);assert(Math.abs(r.time-(r.edge.from===e.from?t:reverseTime(e,t)))<1e-9);}else if(r?.settle!==undefined){assert.equal(r.settle,target);assert(r.time>=0&&r.time<10);}}
 assert.equal(redirectEdge(route(2,7)[0],6,.1).settle,6);assert.equal(redirectEdge(route(2,7)[0],6,.8).edge.clip,19);assert.equal(redirectEdge(route(7,6)[0],2,.5).edge.clip,17);
});

// Exercita o controlador real com relógio e elementos de mídia simulados.
// Não substitui teste visual/decodificação no navegador.
import {readFileSync} from 'node:fs';
const systems=new URL('../../src/systems/',import.meta.url);
const code=readFileSync(new URL('StageController.js',systems),'utf8').replace(/import (\w+) from '(\.\/[^']+\.json)';/g,(_,n,p)=>`const ${n}=${readFileSync(new URL(p,systems),'utf8')};`).replace(/from '(\.\/[^']+\.js)'/g,(_,p)=>`from '${new URL(p,systems).href}'`);
const {StageController}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
test('controlador mantém a intenção mais recente, incluindo reversão durante entrada e clipe',async()=>{
 const original={document:globalThis.document,raf:globalThis.requestAnimationFrame,performance:globalThis.performance};
 let clock=0, videos=[], controller, trace=[], onTick=()=>{};
 globalThis.document=new EventTarget();document.hidden=false;
 Object.defineProperty(globalThis,'performance',{configurable:true,value:{now:()=>clock}});
 globalThis.requestAnimationFrame=fn=>setImmediate(()=>{clock+=1000/60;for(const v of videos)v.tick(1/60);onTick();fn(clock)});
 class Video extends EventTarget {
  constructor(k){super();this.k=k;this.duration=overlayFrames[k]?overlayFrames[k]/60:k<8?10:k>=16?93/60:3;this._time=0;this.paused=true;this.playbackRate=1;this.readyState=2;this.style={};this.attrs=new Set();this.classes=new Set();this.classList={contains:x=>this.classes.has(x),add:x=>this.classes.add(x),remove:x=>this.classes.delete(x),toggle:(x,on)=>on?this.classes.add(x):this.classes.delete(x)};this.seeking=false;}
  set src(s){this.attrs.add('src');} hasAttribute(x){return this.attrs.has(x)} setAttribute(x){this.attrs.add(x)} removeAttribute(x){this.attrs.delete(x)}
  get currentTime(){return this._time} set currentTime(t){this._time=t;this.seeking=true;queueMicrotask(()=>{if(this.seekDelay){clock+=this.seekDelay*1000;for(const v of videos)v.tick(this.seekDelay);}this.seeking=false;this.dispatchEvent(new Event('seeked'))})}
  get ended(){return !this.loop&&this._time>=this.duration} play(){this.paused=false;return Promise.resolve()} pause(){this.paused=true} load(){this._time=0;this.paused=true}
  tick(dt){if(!this.paused){this._time+=dt*this.playbackRate;if(this.loop)this._time%=this.duration;else if(this._time>=this.duration){this._time=this.duration;this.paused=true}}}
 }
 const settle=async(target)=>{for(let i=0;i<3000;i++){if(!controller.working&&controller.current===target){assert.deepEqual(videos.filter(v=>v.classList.contains('is-visible')).map(v=>v.k),[target]);assert(!videos[target].paused);return;}await new Promise(r=>setImmediate(r));}assert.fail(`não chegou a ${target}: ${controller.current}, ${controller.target}`)};
 try{
  videos=Array.from({length:20},(_,k)=>new Video(k));controller=new StageController(videos,videos.map(v=>String(v.k)),{onCurrent:n=>trace.push(n)});
  // Começa no loop Rupture, sem mexer na lógica externa já coberta pelos testes existentes.
  videos[0].style.opacity='0';videos[0].classList.remove('is-visible');controller.current=controller.target=2;videos[2].classList.add('is-visible');videos[2].style.opacity='1';videos[2].src='2';videos[2]._time=4.06;await videos[2].play();
  for(const target of [7,2,6,7,6,2]){controller.setTarget(target);await settle(target);}
  // Reversão depois de a transição estar visível e antes da saída.
  let fired=false;onTick=()=>{if(!fired&&controller.current===16&&videos[16].currentTime>.55){fired=true;controller.setTarget(2)}};controller.setTarget(7);await settle(2);assert(fired);
  // Redirecionamento Normal→Sobrecarga para Reserva durante o clipe.
  fired=false;onTick=()=>{if(!fired&&controller.current===16&&videos[16].currentTime>.65){fired=true;controller.setTarget(6)}};controller.setTarget(7);await settle(6);assert(fired);
  // Clique durante a sobreposição de entrada.
  fired=false;onTick=()=>{if(!fired&&Number(videos[18].style.opacity)>.1&&controller.current===6){fired=true;controller.setTarget(6)}};controller.setTarget(7);await settle(6);assert(fired);
  onTick=()=>{};controller.setTarget(7);await settle(7);controller.setTarget(2);await settle(2);
  // Cada uma das dez direções de sobreposição: busca lenta e volta do loop.
  controller.destroy();
  for(const pair of overlayPairs)for(const [a,b] of [pair,[...pair].reverse()]){
   videos=Array.from({length:20},(_,k)=>new Video(k));
   controller=new StageController(videos,videos.map(v=>String(v.k)),{initial:a});
   videos[a].src=String(a);videos[a]._time=videos[a].duration-.035;await videos[a].play();
   let lastDrift=Infinity;onTick=()=>{if(!videos[a].paused&&!videos[b].paused)lastDrift=Math.abs(overlayError(overlayClock(a,b,videos[a].currentTime),videos[a].currentTime,videos[b].currentTime))};
   videos[b].seekDelay=.085;controller.setTarget(b);await settle(b);
   assert.equal(videos[b].playbackRate,1);assert.equal(videos.filter(v=>!v.paused).length,1);
   if(overlayFrames[a]===overlayFrames[b])assert(lastDrift<.04,`fase ${a}-${b}: ${lastDrift}`);
   // Reverter durante a mistura sem deixar dois vídeos visíveis ou em reprodução.
   fired=false;onTick=()=>{if(!fired&&Number(videos[a].style.opacity)>.1){fired=true;controller.setTarget(b)}};
   controller.setTarget(a);await settle(b);assert(fired);assert.equal(videos[b].playbackRate,1);
   onTick=()=>{};controller.destroy();
  }
 }finally{onTick=()=>{};controller?.destroy();globalThis.document=original.document;globalThis.requestAnimationFrame=original.raf;Object.defineProperty(globalThis,'performance',{configurable:true,value:original.performance});}
});
