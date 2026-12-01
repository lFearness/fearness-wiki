import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync,existsSync} from 'node:fs';
import {STAGES,routeTarget} from '../../public/modular-v15/site-state.mjs';
import {makeEngine} from '../../public/modular-v15/corpo/motor-fase9.mjs';
import {ruptureReady,stableControls} from '../../public/modular-v15/corpo/coreografia-fase8.mjs';
import {MAP,createSync} from '../../public/modular-v15/sincronizacao.mjs';
import {initialVisualState,reduce} from '../../src/systems/visualState.js';
import {openScrollTarget} from '../../src/systems/QuadrantScroll.js';
test('8 x 8 estados: autoridade do site, destino intermediário da Rupture Sobrecarga e estados faciais',()=>{
 for(const from of STAGES)for(const to of STAGES){const engine=makeEngine(from);let moves=0;while(engine.state!==to||engine.active){if(!engine.active){const next=routeTarget(to,ruptureReady(engine.controls));assert(!engine.request(next).blocked,`${from}->${to} via ${next}`);}engine.advance(.05);assert(++moves<300);}
 assert.equal(engine.state,to);const sync=createSync();sync.state(to,false,engine.controls);assert.equal(sync.snapshot().face,MAP[to]);}
 for(const removed of [false,true])for(const surplus of [false,true])for(let energy=0;energy<3;energy++)for(let maskEnergy=0;maskEnergy<3;maskEnergy++){const s=reduce(initialVisualState(),{energy,maskEnergy,seals:{removed,surplus}});assert(STAGES[s.stage]);if(STAGES[s.stage]==='rupture-sobrecarga')assert(removed&&surplus);}
});
test('mobile troca direta sem percurso e conserva correspondência facial',()=>{for(const name of STAGES){const e=makeEngine();e.manual(stableControls(name));assert.equal(e.state,name);assert(!e.active);const b=createSync();b.state(name,false,e.controls);assert.equal(b.snapshot().face,MAP[name]);}});
test('rolagem desktop: preserva painel que já cabe, aproxima os longos e respeita o limite superior',()=>{assert.equal(openScrollTarget({top:120,bottom:400,viewport:800,current:500}),500);assert.equal(openScrollTarget({top:550,bottom:1500,viewport:800,current:500}),966);assert.equal(openScrollTarget({top:-50,bottom:900,viewport:800,current:0}),0);});
test('arquivos de execução modular, CSS mobile e entrada condicional presentes',()=>{const root=new URL('../../',import.meta.url),r=n=>readFileSync(new URL(n,root),'utf8');for(const n of ['corpo/index.html','corpo/site-embed.mjs','corpo/dados/malha-corporal.i16.gz','corpo/midia/normal.mp4','rosto/integrado.html','rosto/dados/face-base.i16.gz','rosto/midia/rosto-normal.mp4'])assert(existsSync(new URL('public/modular-v15/'+n,root)));assert.match(r('src/styles/mobile.css'),/white-space:nowrap;overflow-wrap:normal/);assert.match(r('index.html'),/mobile \? 680 : 560/);assert.match(r('src/components/ModularStage.jsx'),/modular-v15\/corpo\/index.html/);});
