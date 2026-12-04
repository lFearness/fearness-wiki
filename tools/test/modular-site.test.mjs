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
test('arquivos de execução modular, CSS mobile e entrada condicional presentes',()=>{const root=new URL('../../',import.meta.url),r=n=>readFileSync(new URL(n,root),'utf8');for(const n of ['corpo/index.html','corpo/site-embed.mjs','corpo/dados/malha-corporal.i16.gz','corpo/midia/normal.mp4','rosto/integrado.html','rosto/dados/face-base.i16.gz','rosto/midia/rosto-normal.mp4'])assert(existsSync(new URL('public/modular-v15/'+n,root)));assert.match(r('src/styles/mobile.css'),/white-space:nowrap;overflow-wrap:normal/);const startup=r('index.html');assert.match(startup,/mobileLimit\s*=\s*5000/);assert.match(startup,/mobileHandoff\s*=\s*1200/);assert.match(startup,/desktopHandoff\s*=\s*1200/);assert.match(startup,/Math\.min\(mobileHandoff, deadline - performance\.now\(\)\)/);assert.match(startup,/mobileBoot \? 400 : 1200/);const stage=r('src/components/ModularStage.jsx');const entry=stage.match(/modular-v15\/corpo\/site-(\d+\.\d+(?:\.\d+)?)\.html\?v=15\.47\.2&attempt=\$\{attempt\}/);assert(entry,'Entrada corporal versionada ausente ou revisão divergente');const version=entry[1],base='public/modular-v15/corpo/';const html=r(base+`site-${version}.html`);assert(html.includes(`src="modular-fase${version}.mjs?v=15.47.2"`),'HTML não aponta ao renderizador da mesma revisão');const renderer=r(base+`modular-fase${version}.mjs`);assert(!/vestimenta-v9|vestimenta-controle|wardrobeComposite|coatProgress/.test(renderer),'Renderizador ainda depende da roupa alternativa');assert.match(renderer,/dados\/anatomia-uv\.f32/);assert.match(renderer,/dados\/ancoragem-facial\.f32/);assert.match(renderer,/8\.\/959\./);for(const name of ['normal','reserva','sobrecarga','sem-selo','reserva-sem-selo','rupture','rupture-reserva','rupture-sobrecarga'])assert(existsSync(new URL(base+`posters/${name}.webp`,root)));assert(!/stage-coat-toggle|sem-sobretudo|coatVisible/.test(stage));});

// O modo de segurança nunca importa o antigo controlador nem busca clipes excluídos.
test('15.47.4: recuperação esgotada conserva posters atuais nos oito estados, inclusive no zoom',()=>{
 const r=n=>readFileSync(new URL('../../'+n,import.meta.url),'utf8');
 const s=r('src/components/ModularStage.jsx');
 for(const layout of ['desktop/StageView.jsx','mobile/MobileBody.jsx']){
  const src=r('src/layouts/'+layout);assert.match(src,/<ModularStage/);assert.doesNotMatch(src,/LegacyStageView|LegacyMobileBody/);
 }
 assert.match(s,/retries.current<2/);assert.match(s,/setStaticFallback\(true\);setReady\(false\);setLoaded\(false\)/);
 assert.match(s,/const shownIndex=staticFallback\?index:presented/);assert.match(s,/!staticFallback&&!showBody/);
 assert.match(s,/loaded&&!staticFallback&&<iframe/);assert.match(s,/visible&&open&&\(staticFallback\|\|faceFailed\|\|!ready\|\|!faceMatches\)&&<img/);
 assert.doesNotMatch(s,/<video|stageZoom|assets\/video\//);
});
