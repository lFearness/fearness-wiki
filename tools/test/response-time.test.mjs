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
 const warm2=c.warmNext();v[4].decoded();await warm2;clearTimeout(c.warmTimer);assert.deepEqual(v.filter(x=>x.hasAttribute('src')).map(x=>x.k),[0,3,4]);assert.deepEqual(v.filter(x=>!x.paused).map(x=>x.k),[0]);
 c.current=3;v[0].classList.toggle('is-visible',false);v[3].classList.toggle('is-visible',true);c.pruneWarm();assert(v[0].hasAttribute('src'));assert(!v[4].hasAttribute('src'));
 const loading=c.ready(v[7],'7');c.clearSource(v[7]);await assert.rejects(loading,/liberada/);const fresh=c.ready(v[7],'7');v[7].decoded();await fresh;assert.equal(v[7].loads,2);
 document.hidden=true;c.pruneWarm();assert.deepEqual(v.filter(x=>x.hasAttribute('src')).map(x=>x.k),[3]);
 }finally{c?.destroy();globalThis.document=prev;}
});
test('o caminho frio dos dinamismos não aguarda o download integral',()=>{const s=readFileSync(new URL('InterruptibleMedia.js',systems),'utf8');assert(s.includes('loader.cachedClip(paths[k])'));assert(s.includes('else v.src=resolveMedia(paths[k])'));assert(!s.includes('await loader.getClip(paths[k]'));});
