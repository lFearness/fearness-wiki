import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync,existsSync} from 'node:fs';
import {elementPath,isElementPair,canonicalPair,direction,frameIndex,wrapFrame,advance} from '../../src/systems/elementRoutes.js';
const root=new URL('../../',import.meta.url),assets=new URL('public/assets/elements/',root);
const read=n=>JSON.parse(readFileSync(new URL(n,assets),'utf8'));
const counts={0:1196,1:570,2:243,3:1196,4:460,5:460,6:243,7:243};
const eyes=read('eyes.json'),shadowMaps=read('maps.json'),rt=read('rupture-tracks.json'),meta=read('rupture-elements.json');
const pairs=[[3,1],[5,1],[6,7],[5,2],[1,2]];
test('rotas por elementos e intermediários preservam destino e passagem pela Reserva',()=>{
 for(let a=0;a<8;a++)for(let b=0;b<8;b++){const path=elementPath(a,b);assert.equal(path[0],a);assert.equal(path.at(-1),b);assert.equal(new Set(path).size,path.length);for(let i=1;i<path.length;i++){const x=path[i-1],y=path[i];assert(isElementPair(x,y)||[[0,3],[0,4],[3,5],[4,5],[2,6]].some(p=>p.includes(x)&&p.includes(y)));}}
 for(const [a,b,expected] of [[0,1,[0,3,1]],[4,1,[4,5,1]],[2,7,[2,6,7]],[0,2,[0,3,5,2]],[4,2,[4,5,2]],[3,2,[3,5,2]],[1,2,[1,2]],[2,0,[2,5,3,0]]])assert.deepEqual(elementPath(a,b),expected);
 for(const [a,b] of pairs){assert.deepEqual(canonicalPair(a,b),[a,b]);assert.deepEqual(canonicalPair(b,a),[a,b]);assert.equal(direction(a,b,a,.4),-1);assert.equal(direction(a,b,b,.4),1);}
});
test('rastreamento de sombra e olhos cobre os 2712 quadros, incluindo Reserva sem selo',()=>{
 let total=0;for(const k of [1,3,5,6,7]){const masks=read('m'+k+'.json');assert.equal(masks.length,counts[k]);assert.equal(eyes[k].length,counts[k]);for(let i=0;i<counts[k];i++){assert.equal(masks[i].length,2);assert(eyes[k][i][0][0]<eyes[k][i][1][0]);for(const q of eyes[k][i])assert(q.every(Number.isFinite)&&q[0]>=0&&q[0]<=540&&q[1]>=0&&q[1]<=960);assert.equal(frameIndex(i/60,counts[k]),i);assert.equal(frameIndex((i+counts[k])/60,counts[k]),i);}total+=counts[k];}assert.equal(total,2712);
 for(const [a,b] of pairs.slice(0,3))for(const [x,y] of [[a,b],[b,a]]){const map=shadowMaps[`${x}-${y}`];assert.equal(map.length,counts[x]);assert(map.every(f=>Number.isInteger(f)&&f>=0&&f<counts[y]));}
});
test('Rupture: 1273 quadros de pose, 460 rastros regionais e mapas de ida/volta',()=>{
 for(const k of [1,2,5]){assert.equal(rt.counts[k],counts[k]);assert.equal(rt.mesh[k].length,counts[k]);const n=rt.grid[0].length*rt.grid[1].length;for(const row of rt.mesh[k]){assert.equal(row.length,n);assert(row.every(p=>p.length===2&&p.every(x=>Number.isFinite(x)&&Math.abs(x)<=20)));}}
 assert.equal(rt.tracks.length,460);for(const frame of rt.tracks){assert.equal(frame.length,4);for(const M of frame)assert(M.length===2&&M.flat().every(Number.isFinite));}
 for(const [a,b] of [[1,5],[5,1],[1,2],[2,1],[5,2],[2,5]]){const map=rt.maps[`${a}-${b}`];assert.equal(map.length,counts[a]);assert(map.every(f=>Number.isInteger(f)&&f>=0&&f<counts[b]));}
 for(const m of meta.marks)assert(existsSync(new URL('mark-'+m.name+'.webp',assets)));for(let i=0;i<5;i++)assert(existsSync(new URL('mask-'+i+'.webp',assets)));assert(meta.mask.pixelW>0&&meta.mask.pixelH>0);
});
test('progresso reversível em todos os pontos e livre redirecionamento',()=>{
 for(const [a,b] of pairs){const d=b===2?1500:800;for(let i=0;i<=90;i++){let p=i/90;const old=p;const f=advance(p,10,1,d);if(f<1)assert(Math.abs(advance(f,10,-1,d)-old)<1e-9);for(let target=0;target<8;target++)assert([-1,1].includes(direction(a,b,target,p)));}for(let f=0;f<counts[a];f++)assert(wrapFrame(f+counts[a],counts[a])===f);}
});

// Exercise the actual transition runner using deterministic video-frame callbacks.
// The painter is mocked here; this does not claim GPU or browser playback validation.
const systems=new URL('../../src/systems/',import.meta.url);
const source=readFileSync(new URL('ElementTransitions.js',systems),'utf8').replace(/import \{ElementPainter,loadShadow,loadRupture\} from '[^']+';/,`const {ElementPainter,loadShadow,loadRupture,smooth}=globalThis.__elementTest;`).replace(/from '(\.\/[^']+\.js)'/g,(_,p)=>`from '${new URL(p,systems).href}'`);
test('controlador por elementos: ida, volta e reversão em execução com PTS simulado',async()=>{
 const old={document:globalThis.document,HTMLCanvasElement:globalThis.HTMLCanvasElement};globalThis.document={hidden:false};globalThis.HTMLCanvasElement=class{};
 let drawn=[];globalThis.__elementTest={ElementPainter:class{constructor(surface){this.surface=surface}begin(){}prepareRupture(){}hide(){this.surface.owner="base"}destroy(){}shadow(d,v,fs,a,b,p){for(const k of [a,b])assert(fs[k]>=0&&fs[k]<counts[k]);this.surface.owner="elements";drawn.push(p)}rupture(d,v,fs,a,p){for(const k of (a===1?[1,5,2]:[5,2]))assert(fs[k]>=0&&fs[k]<counts[k]);this.surface.owner="elements";drawn.push(p)}},loadShadow:async()=>({eyes,maps:shadowMaps}),loadRupture:async()=>({track:rt}),smooth:x=>Math.max(0,Math.min(1,x))};
 const {ElementTransitions}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
 let h=0;class Video{constructor(k){this.k=k;this.duration=counts[k]/60;this.currentTime=0;this.paused=true;this.videoWidth=1440;this.videoHeight=2560;this.readyState=4;this.style={};this.classList={toggle(){}};this.cb=new Map();}requestVideoFrameCallback(fn){this.cb.set(++h,fn);return h;}cancelVideoFrameCallback(id){this.cb.delete(id)}pause(){this.paused=true}removeAttribute(){}load(){}getAttribute(){return null}}
 try{for(const [a,b] of pairs)for(const [from,to,revert] of [[a,b,false],[b,a,false],[a,b,true],[b,a,true]]){
  drawn=[];const v=Array.from({length:8},(_,k)=>new Video(k));v[from].paused=false;v[from].currentTime=(counts[from]-7)/60;
  const ctl={v,urls:v.map(x=>String(x.k)),current:from,target:to,seq:0,ready:async()=>{},seek:async(x,t)=>{x.currentTime=t},play:async x=>{x.paused=false},onCurrent(){}};
  const runner=new ElementTransitions({}, {available:true,owner:"base"});let settled=false,res;const work=runner.run(ctl,from,to,0).then(r=>{settled=true;res=r});let switched=false;
  for(let i=0;i<400&&!settled;i++){await new Promise(r=>setImmediate(r));for(const x of v){if(x.paused)continue;x.currentTime=(x.currentTime+1/60)%x.duration;const callbacks=[...x.cb.values()];x.cb.clear();for(const fn of callbacks)fn((i+1)*1000/60,{mediaTime:x.currentTime});}
   if(revert&&!switched&&drawn.length>12){switched=true;ctl.target=from;ctl.seq++;}}
  await work;assert.equal(res,true,`${from}-${to}`);assert.equal(ctl.current,revert?from:to);assert.equal(v.filter(x=>!x.paused).length,1);assert(drawn.length>0);if(revert)assert(switched);runner.destroy();
 }}finally{delete globalThis.__elementTest;globalThis.document=old.document;globalThis.HTMLCanvasElement=old.HTMLCanvasElement;}
});

import {planLoopFrames,frameDelta,LOOP_FRAMES} from '../../src/systems/elementPhasePlan.js';
import {meshVertices,meshPoint} from '../../src/systems/ElementMesh.js';
test('todos os quadros iniciais têm emendas válidas, nos dois sentidos e nos pontos de troca corretos',()=>{
 let checked=0;
 for(const [a,b] of pairs)for(const origin of [a,b])for(let i=0;i<LOOP_FRAMES[origin];i++){
  const maps=b===2?rt.maps:shadowMaps,plan=planLoopFrames(a,b,origin,i,maps);
  assert.equal(plan[origin],i);
  const joined=(x,y,at)=>assert.equal(wrapFrame(plan[y]+at,counts[y]),maps[`${x}-${y}`][wrapFrame(plan[x]+at,counts[x])]);
  if(a===1&&b===2){if(origin===1){joined(1,5,38);joined(5,2,81);}else{joined(2,5,8);joined(5,1,51);}}else joined(origin,origin===a?b:a,b===2?(origin===a?81:8):24);
  for(const [k,v] of Object.entries(plan))assert(Number.isInteger(v)&&v>=0&&v<counts[k]);checked++;
 }
 assert.equal(checked,4798);
 for(const n of Object.values(counts)){assert.equal(frameDelta(0,n-1,n),1);assert.equal(frameDelta(n-1,0,n),-1);}
});
test('malhas: limites fixos, triângulos sem inversão, extremos exatos e reversão espacial',()=>{
 const grid=rt.grid, m=rt.mesh;
 for(const [a,b] of [[3,1],[5,1],[1,5],[5,2]]){
  const map=(a===5&&b===2||a===1&&b===5?rt.maps:shadowMaps)[`${a}-${b}`];
  assert.equal(m[a].length,counts[a]);assert.equal(m[b].length,counts[b]);
  for(let i=0;i<map.length;i++){
   const A=m[a][i],B=m[b][map[i]];
   for(const f of [0,.25,.5,.75,1]){
    const v=meshVertices(grid,A,B,f),r=meshVertices(grid,B,A,1-f);
    for(let k=0;k<v.length;k+=18){const [x,y,,, , ,x2,y2,,,,,x3,y3]=v.slice(k,k+18);assert((x2-x)*(y3-y)-(y2-y)*(x3-x)>0,'triângulo invertido');}
    for(let k=0;k<v.length;k+=6){assert(Math.abs(v[k]-r[k])<1e-9&&Math.abs(v[k+1]-r[k+1])<1e-9);if(f===0)assert(v[k]===v[k+2]&&v[k+1]===v[k+3]);if(f===1)assert(v[k]===v[k+4]&&v[k+1]===v[k+5]);}
   }
  }
 }
 const support=read('mark-support.json');assert.equal(support.length,counts[5]);for(const a of support)assert(a.length&&a.every(p=>p.length>=6&&p.length%2===0));
});

test('rastreio dos globos usa a mesma malha da pele e volta ao ponto original',()=>{
 for(const [a,b,map] of [[3,1,shadowMaps],[5,1,shadowMaps],[1,5,rt.maps]])for(let f=0;f<counts[a];f++){
  const A=rt.mesh[a][f],B=rt.mesh[b][map[`${a}-${b}`][f]];
  for(const pt of eyes[a][f]){const mid=meshPoint(rt.grid,A,B,pt,.5),end=meshPoint(rt.grid,A,B,pt),back=meshPoint(rt.grid,B,A,end);assert(pt.every((x,i)=>Math.abs(x-back[i])<1e-6&&Math.abs(mid[i]-(x+end[i])/2)<1e-6));}
 }
});
