import assert from 'node:assert/strict';
import {initialVisualState as I,reduce as R,deriveStageTarget as T,deriveMobileTargets as M} from '../../src/systems/visualState.js';
import {route,reverseEdge,reverseTime,edges,clipRate,entryBlend,exitBlend,seamInfo,seamEntry,seamExitPhase} from '../../src/systems/stageRoutes.js';
let count=0;for(const removed of [false,true])for(const surplus of [false,true])for(let energy=0;energy<3;energy++)for(let maskEnergy=0;maskEnergy<3;maskEnergy++){
 const s=R(I(),{energy,maskEnergy,seals:{removed,surplus}});const expected=removed&&surplus?[2,6,7][maskEnergy]:energy===2?1:removed?[4,5][energy]:[0,3][energy];
 for(let activeTab=0;activeTab<3;activeTab++)assert.equal(T({...s,activeTab}),expected);assert.deepEqual(M(s),{character:[0,3,1][energy],rupture:[2,6,7][maskEnergy]});count++;
}
for(let from=0;from<8;from++)for(let to=0;to<8;to++){const r=route(from,to);if(from===to){assert.equal(r.length,0);continue;}assert(r.length);assert.equal(r[0].from,from);assert.equal(r.at(-1).to,to);for(let i=0;i<r.length;i++){const e=r[i];assert(e);if(i)assert.equal(r[i-1].to,e.from);if(e.clip!=null){const rev=reverseEdge(e);assert(rev);for(let f=0;f<e.frames;f++)assert(Math.abs(reverseTime(rev,reverseTime(e,f/60))-f/60)<1e-9);}}}
assert.deepEqual(route(0,2).map(e=>e.to),[4,2]);assert.deepEqual(route(3,2).map(e=>e.to),[5,2]);assert.deepEqual(route(7,0).map(e=>e.to),[2,4,0]);
console.log(`${count} combinações × 3 abas, 36 seleções mobile, 56 rotas e inversões validadas.`);

// As rotas internas existentes permanecem; a escala será revisada à parte.
for(const [a,b,k] of [[6,7,18],[7,6,19],[2,7,16],[7,2,17]])assert.equal(route(a,b)[0].clip,k);
for(const e of edges.filter(e=>e.clip>=10&&e.clip<=15)){
 const rev=reverseEdge(e);assert.equal(entryBlend(e),exitBlend(rev));assert.equal(exitBlend(e),entryBlend(rev));
 let peak=0;for(let f=0;f<e.frames;f++){const t=f/60,r=clipRate(e,t);assert(r>=1/0.88-1e-9&&r<=1.35*1.55+1e-9);assert(Math.abs(r-clipRate(rev,reverseTime(e,t)))<1e-9);peak=Math.max(peak,r);}assert(peak>1.3*1.5);
}
console.log('Transições internas preservadas; ritmo localizado e sobreposições espelhadas validados.');

// A emenda aprovada está gravada nos seis clipes; o controle só entrega os loops.
for(const e of edges.filter(e=>e.clip>=10&&e.clip<=15)){
 const m=seamInfo(e);assert(m);assert.equal(m.n,e.frames);assert.equal(entryBlend(e),90);assert.equal(exitBlend(e),90);
 for(let t=0;t<20;t+=.1){const at=seamEntry(e,t);assert(at>=e.entry&&at<=e.entry+(e.clip%2===0?4:5)/60+1e-9);}
 if(e.clip%2===0){assert(Math.abs(seamExitPhase(e,e.stop)-m.endphase)<1e-9);assert(Math.abs(seamExitPhase(e,m.begin/60)-m.phase)<1e-9);}
 else {assert(Math.abs(seamExitPhase(e,e.stop)-m.reverseEndPhase)<1e-9);}
}
console.log('Emendas: fases, janela de entrada, duração e entrega espelhada validadas.');

// O excedente controla somente a condição de ativação; os olhos definem a Sobrecarga.
let s=I();
s=R(s,{seals:{surplus:true}});assert.equal(s.stage,0);
s=R(s,{energy:1});assert.equal(s.stage,3);
s=R(s,{energy:2});assert.equal(s.stage,1);
s=R(s,{energy:1,seals:{removed:true}});assert.equal(s.stage,2);
s=R(s,{maskEnergy:1});assert.equal(s.stage,6);
s=R(s,{maskEnergy:2});assert.equal(s.stage,7);
s=R(s,{seals:{removed:false}});assert.equal(s.stage,3);
s=R(s,{seals:{surplus:false}});assert.equal(s.stage,3);
console.log('Excedente isolado, seleção ocular e ativação/desativação da Rupture validados.');
