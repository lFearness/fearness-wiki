import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {ElementTransitions} from '../../src/systems/ElementTransitions.js';
import {LOOP_FRAMES} from '../../src/systems/elementPhasePlan.js';
const assets=new URL('../../public/assets/elements/',import.meta.url);
const maps=JSON.parse(readFileSync(new URL('maps.json',assets)));
const track=JSON.parse(readFileSync(new URL('rupture-tracks.json',assets)));
const systems=new URL('../../src/systems/',import.meta.url);
const code=readFileSync(new URL('StageController.js',systems),'utf8').replace(/import (\w+) from '(\.\/[^']+\.json)';/g,(_,n,p)=>`const ${n}=${readFileSync(new URL(p,systems),'utf8')};`).replace(/from '(\.\/[^']+\.js)'/g,(_,p)=>`from '${new URL(p,systems).href}'`);
const {StageController}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
async function scenario(options={}){
 const oldDoc=globalThis.document,oldCanvas=globalThis.HTMLCanvasElement,oldWarn=console.warn;globalThis.document={hidden:false};globalThis.HTMLCanvasElement=class{};console.warn=()=>{};
 let handle=0,attempts=0,failures=0,clock=0;const progress=[],deliveries=[],releases=[],timings=[];
 const surface={available:true,owner:'base',last:null,present(value,owner){this.last=value;this.owner=owner;return true}};
 class Video{constructor(k){this.k=k;this.duration=LOOP_FRAMES[k]/60;this.currentTime=0;this.videoWidth=1440;this.videoHeight=2560;this.paused=true;this.readyState=4;this.style={};this.classList={toggle(){}};this.callbacks=new Map();}pause(){this.paused=true}requestVideoFrameCallback(fn){this.callbacks.set(++handle,fn);return handle}cancelVideoFrameCallback(h){this.callbacks.delete(h)}}
 const from=options.from??3,to=options.to??1,v=Array.from({length:8},(_,k)=>new Video(k));v[from].paused=false;
 const ctl={v,urls:v.map(x=>String(x.k)),current:from,target:to,seq:0,ready:async x=>{if(options.failPrepare)throw Error('rede');if(options.failRecovery&&runner.pending)throw Error('rede');x.readyState=4},seek:async(x,t)=>{x.currentTime=t},play:async x=>{if(options.failFinalPlay&&deliveries.length)throw Error('play');x.paused=false},releaseMedia:k=>{releases.push(k);v[k].pause()},onCurrent:k=>deliveries.push(k),onElementTiming:t=>timings.push(t)};
 const paint=p=>{attempts++;if(options.failPaint&&progress.length>=8&&failures<options.failPaint){failures++;throw Error('GPU');}surface.present({progress:p},'elements');progress.push(p)};
 const runner=new ElementTransitions({},surface,{loadShadow:async()=>({maps}),loadRupture:async()=>({track}),createPainter:()=>({prepareRupture(){},begin(){},hide(){surface.owner='base'},destroy(){},shadow(d,v,f,a,b,p){paint(p)},rupture(d,v,f,a,p){paint(p)}})});
 try{
  let done=false,result;const work=runner.run(ctl,from,to,0).then(r=>{done=true;result=r});
  for(let i=0;i<400&&!done;i++){
   await new Promise(r=>setImmediate(r));clock+=1000/60;
   if(options.stall&&i===12)v[to].readyState=1;
   if(options.stall&&i===20)v[to].readyState=4;
   if(options.stall&&i>=13&&i<20)assert.equal(progress.length,options.stallAt??progress.length);
   if(options.stall&&i===12)options.stallAt=progress.length;
   for(const x of v){if(x.paused||x.readyState<2)continue;x.currentTime=(x.currentTime+1/60)%x.duration;const c=[...x.callbacks.values()];x.callbacks.clear();for(const fn of c)fn(clock,{mediaTime:x.currentTime});}
  }
  await work;const held=surface.last;const snapshot={result,pending:runner.pending,owner:surface.owner,current:ctl.current,progress:[...progress],releases:[...releases],deliveries:[...deliveries],attempts,failures,timings};
  if(options.recover){assert(runner.pending);if(options.reverseRecovery){ctl.target=from;ctl.seq++;}const recovered=await runner.recover(ctl);snapshot.recovered=recovered;snapshot.after={pending:runner.pending,owner:surface.owner,current:ctl.current,last:surface.last,deliveries:[...deliveries]};if(!recovered)assert.equal(surface.last,held);}
  return snapshot;
 }finally{runner.destroy();globalThis.document=oldDoc;globalThis.HTMLCanvasElement=oldCanvas;console.warn=oldWarn;}
}
const ascending=p=>p.every((x,i)=>i===0||x>=p[i-1]);
test('falha breve de GPU não reinicia o progresso apresentado',async()=>{const r=await scenario({failPaint:2});assert.equal(r.result,true);assert.equal(r.failures,2);assert.equal(r.pending,false);assert.equal(r.current,1);assert(ascending(r.progress));assert.equal(r.progress.at(-1),1);assert.deepEqual(r.deliveries,[1]);});
test('quadros ausentes não fazem a transformação saltar ou retornar ao início',async()=>{const r=await scenario({stall:true});assert.equal(r.result,true);assert.equal(r.current,1);assert(ascending(r.progress));assert(r.progress.every((p,i)=>!i||p-r.progress[i-1]<=.063));assert.equal(r.progress.at(-1),1);});
test('falha persistente depois da entrada na Rupture retém a superfície e entrega o destino sem clipe de segurança',async()=>{const r=await scenario({from:1,to:2,failPaint:99,recover:true});assert.equal(r.result,true);assert(r.pending);assert.equal(r.owner,'elements');assert.equal(r.current,1);assert.deepEqual(r.releases,[]);assert.equal(r.recovered,true);assert.equal(r.after.current,2);assert.equal(r.after.last.k,2);assert.deepEqual(r.after.deliveries,[2]);});
test('recuperação respeita reversão explícita, inclusive depois de falha',async()=>{const r=await scenario({from:1,to:2,failPaint:99,recover:true,reverseRecovery:true});assert(r.pending);assert.equal(r.recovered,true);assert.equal(r.after.current,1);assert.equal(r.after.last.k,1);assert.deepEqual(r.after.deliveries,[1]);});
test('mídia indisponível durante a recuperação conserva o último quadro em vez de voltar à origem',async()=>{const r=await scenario({failPaint:99,recover:true,failRecovery:true});assert(r.pending);assert.equal(r.recovered,false);assert.equal(r.after.owner,'elements');assert(r.after.pending);assert.deepEqual(r.after.deliveries,[]);});
test('falha antes de qualquer progresso ainda permite a alternativa de segurança',async()=>{const r=await scenario({failPrepare:true});assert.equal(r.result,false);assert.equal(r.pending,false);assert.equal(r.owner,'base');assert.equal(r.progress.length,0);assert.equal(r.current,3);});
test('falha de play depois da entrega não desfaz a transformação concluída',async()=>{const r=await scenario({failFinalPlay:true});assert.equal(r.result,true);assert.equal(r.pending,false);assert.equal(r.current,1);assert.deepEqual(r.deliveries,[1]);});
test('fila prioriza a recuperação mesmo quando a intenção retorna ao estado lógico inicial',async()=>{const old=globalThis.document;globalThis.document={hidden:false};let calls=0;const elements={pending:true,async recover(c){calls++;this.pending=false;return true}};const c={current:1,target:1,working:false,destroyed:false,seq:2,elements,v:[],onBusy(){},scheduleWarm(){}};try{await StageController.prototype.drive.call(c);assert.equal(calls,1);assert.equal(c.working,false);}finally{globalThis.document=old}});

test('latência da Sobrecarga mede a entrada por elementos separada do intermediário',async()=>{const r=await scenario();assert.equal(r.timings.length,1);const t=r.timings[0];assert.deepEqual([t.from,t.to,t.outcome],[3,1,'complete']);assert(t.prepareMs>=0&&t.graphicsMs>=0&&t.seekMs>=0&&t.seeks>=1&&t.seeks<=2);assert(t.firstFrameMs>=t.prepareMs&&t.totalMs>=t.firstFrameMs);});
