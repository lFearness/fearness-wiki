import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {warmKeys,intentWait} from '../../src/systems/stageWarm.js';
import {elementPath,isElementPair} from '../../src/systems/elementRoutes.js';
const systems=new URL('../../src/systems/',import.meta.url);
const code=readFileSync(new URL('StageController.js',systems),'utf8').replace(/import (\w+) from '(\.\/[^']+\.json)';/g,(_,n,p)=>`const ${n}=${readFileSync(new URL(p,systems),'utf8')};`).replace(/from '(\.\/[^']+\.js)'/g,(_,p)=>`from '${new URL(p,systems).href}'`);
const {StageController}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
test('preparação limitada aos vizinhos, sem decodificadores duplicados',()=>{
 for(let i=0;i<8;i++)for(const budget of [0,1,3]){const k=warmKeys(i,budget);assert(k.length<=budget);assert.equal(k.length,new Set(k).size);assert(!k.includes(i));for(const j of k)assert(j>=0&&j<8)}
 for(const [a,b] of [[1,2],[2,1]]){assert(warmKeys(a).includes(b));assert(warmKeys(a).includes(5));}
 for(let i=0;i<8;i++)for(let j=0;j<8;j++){const next=elementPath(i,j)[1];if(next!==undefined&&isElementPair(i,next))assert(warmKeys(i).includes(next));}
});
test('pedido novo não espera o carregamento obsoleto e não cancela a mídia compartilhada',async()=>{
 const ac=new AbortController();let complete;const media=new Promise(r=>complete=r);
 const a=intentWait(media,ac.signal),b=intentWait(media,new AbortController().signal);ac.abort();await assert.rejects(a,/substituída/);complete(42);assert.equal(await b,42);
 await assert.rejects(intentWait(Promise.reject(Error('rede')),ac.signal),/substituída/);
});
class Video extends EventTarget{constructor(k){super();this.k=k;this.style={};this.attrs=new Map();this.classes=new Set();this.classList={toggle:(x,b)=>b?this.classes.add(x):this.classes.delete(x),contains:x=>this.classes.has(x)};this.paused=true;this.readyState=0;this.loads=0;}
 set src(x){this.attrs.set('src',x);this.loads++;} getAttribute(x){return this.attrs.get(x)??null} hasAttribute(x){return this.attrs.has(x)} setAttribute(x,v=''){this.attrs.set(x,v)} removeAttribute(x){this.attrs.delete(x)} pause(){this.paused=true} load(){this.readyState=0} decoded(){this.readyState=2;this.dispatchEvent(new Event('loadeddata'));}}
test('controlador reaproveita a preparação, preserva os vizinhos e libera os demais',async()=>{
 const prev=globalThis.document;globalThis.document=new EventTarget();document.hidden=false;let c;
 try{const v=Array.from({length:20},(_,k)=>new Video(k));c=new StageController(v,v.map(x=>String(x.k)),{warmBudget:()=>3});v[0].src='0';v[0].decoded();v[0].paused=false;
 const warming=c.warmNext(),first=c.ready(v[3],'3'),second=c.ready(v[3],'3');assert.equal(first,second);assert.equal(v[3].loads,1);v[3].decoded();await warming;await first;clearTimeout(c.warmTimer);
 const warm2=c.warmNext();v[1].decoded();await warm2;clearTimeout(c.warmTimer);const warm3=c.warmNext();v[4].decoded();await warm3;clearTimeout(c.warmTimer);assert.deepEqual(v.filter(x=>x.hasAttribute('src')).map(x=>x.k),[0,1,3,4]);assert.deepEqual(v.filter(x=>!x.paused).map(x=>x.k),[0]);
 c.current=3;v[0].classList.toggle('is-visible',false);v[3].classList.toggle('is-visible',true);c.pruneWarm();assert(v[0].hasAttribute('src'));assert(!v[4].hasAttribute('src'));
 const loading=c.ready(v[7],'7');c.clearSource(v[7]);await assert.rejects(loading,/liberada/);const fresh=c.ready(v[7],'7');v[7].decoded();await fresh;assert.equal(v[7].loads,2);
 document.hidden=true;c.pruneWarm();assert.deepEqual(v.filter(x=>x.hasAttribute('src')).map(x=>x.k),[3]);
 }finally{c?.destroy();globalThis.document=prev;}
});
test('o caminho frio dos dinamismos não aguarda o download integral',()=>{const s=readFileSync(new URL('InterruptibleMedia.js',systems),'utf8');assert(s.includes('loader.cachedClip(paths[k])'));assert(s.includes('else v.src=resolveMedia(paths[k])'));assert(!s.includes('await loader.getClip(paths[k]'));});

// Second round: actual pending operations, not a timing claim about a browser.
import {intentWarmKeys,firstElementHop} from '../../src/systems/stageWarm.js';
import {ElementTransitions} from '../../src/systems/ElementTransitions.js';
test('pré-carga acompanha a rota pedida e inclui o corpo auxiliar da Rupture',()=>{
 for(let from=0;from<8;from++)for(let to=0;to<8;to++)for(const budget of [0,1,2,3]){
  const keys=intentWarmKeys(from,to,budget);assert(keys.length<=budget);assert.equal(keys.length,new Set(keys).size);assert(!keys.includes(from));
  if(from!==to&&budget)assert.equal(keys[0],elementPath(from,to)[1]);
 }
 assert.deepEqual(intentWarmKeys(0,2,3),[3,5,2]);assert(intentWarmKeys(1,2,3).includes(5));
 assert.deepEqual(firstElementHop(0,1),[3,1]);assert.deepEqual(firstElementHop(0,2),[5,2]);assert.equal(firstElementHop(0,3),null);
});
test('busca de quadro compartilhada e substituída: evento antigo não entrega quadro incorreto',async()=>{
 const c={seeking:new WeakMap()};const v=new EventTarget();Object.assign(v,{duration:10,readyState:2,seeking:false});let time=0;
 Object.defineProperty(v,'currentTime',{get:()=>time,set:t=>{time=t;v.seeking=true;}});
 const seek=t=>StageController.prototype.seek.call(c,v,t);
 const a=seek(1);assert.equal(a,seek(1));const b=seek(2);await assert.rejects(a,/substituída/);let settled=false;b.then(()=>settled=true);
 time=1;v.seeking=false;v.dispatchEvent(new Event('seeked'));await Promise.resolve();assert(!settled);
 time=2;v.readyState=1;v.dispatchEvent(new Event('seeked'));await Promise.resolve();assert(!settled);
 v.readyState=2;v.dispatchEvent(new Event('loadeddata'));await b;assert(settled);
});
test('preparação dos efeitos solicitados compartilha uma única operação e permite nova tentativa',async()=>{
 let calls=0,resolve;const runner=new ElementTransitions({},null,{loadShadow:()=>{calls++;return new Promise(r=>resolve=r)}});
 try{const a=runner.primePair(3,1);assert.equal(a,runner.primePair(3,1));await Promise.resolve();assert.equal(calls,1);resolve(42);assert.equal(await a,42);assert.equal(await runner.primePair(3,1),42);
 runner.loadRupture=async()=>{throw Error('rede')};await assert.rejects(runner.primePair(5,2),/rede/);runner.loadRupture=async()=>7;assert.equal(await runner.primePair(5,2),7);
 }finally{runner.destroy()}
});
test('durante a sobreposição intermediária prepara somente um próximo vídeo sem tocar ou buscar',async()=>{
 const old=globalThis.document;globalThis.document=new EventTarget();document.hidden=false;let c;
 try{const v=Array.from({length:20},(_,k)=>new Video(k));c=new StageController(v,v.map(x=>String(x.k)),{warmBudget:()=>3});c.current=0;c.target=2;c.working=true;v[0].decoded();v[3].decoded();
 c.primeFollowing(0,3);assert.equal(v[5].loads,1);assert.equal(v[2].loads,0);c.primeFollowing(0,3);assert.equal(v[5].loads,1);assert(v[5].paused);v[5].decoded();await new Promise(r=>setImmediate(r));assert.equal(c.warmJob,null);
 }finally{c?.destroy();globalThis.document=old}
});

test('Sobrecarga convencional: destino especulativo precede o intermediário, sem exceder orçamento',()=>{const doc=globalThis.document;globalThis.document={hidden:false};try{for(const [from,to,hop] of [[0,1,3],[4,1,5],[1,0,3],[1,4,5]])for(const budget of [0,1,3]){const calls=[];const c={current:from,target:from,seq:0,intent:new AbortController(),motion:()=>true,warmBudget:()=>budget,v:Array.from({length:8},(_,k)=>({k})),urls:Array.from({length:8},(_,k)=>String(k)),working:false,pruneWarm(){},warmList(){return intentWarmKeys(this.current,this.target,budget)},ready(v){calls.push(v.k);return Promise.resolve()},drive(){calls.push('drive')}};StageController.prototype.setTarget.call(c,to);assert.deepEqual(calls,budget>=2?[to,'drive']:['drive']);if(budget>=2)assert.deepEqual(c.warmList().slice(0,2),[hop,to]);}assert.deepEqual(warmKeys(0),[3,1,4]);assert.deepEqual(warmKeys(4),[5,1,0]);}finally{globalThis.document=doc}});
