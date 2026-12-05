import './interaction-budget.test.mjs';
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
test('arquivos de execução modular, CSS mobile e entrada condicional presentes',()=>{const root=new URL('../../',import.meta.url),r=n=>readFileSync(new URL(n,root),'utf8');for(const n of ['corpo/index.html','corpo/site-embed.mjs','corpo/dados/malha-corporal.i16.gz','corpo/midia/normal.mp4','rosto/integrado.html','rosto/dados/face-base.i16.gz','rosto/midia/rosto-normal.mp4'])assert(existsSync(new URL('public/modular-v15/'+n,root)));assert.match(r('src/styles/mobile.css'),/white-space:nowrap;overflow-wrap:normal/);const startup=r('index.html');assert.match(startup,/mobileLimit\s*=\s*5000/);assert.match(startup,/mobileHandoff\s*=\s*1200/);assert.match(startup,/desktopHandoff\s*=\s*1200/);assert.match(startup,/Math\.min\(mobileHandoff, deadline - performance\.now\(\)\)/);assert.match(startup,/mobileBoot \? 400 : 1200/);const stage=r('src/components/ModularStage.jsx');const entry=stage.match(/modular-v15\/corpo\/v6\/index\.html\?v=(15\.51\.10)&attempt=\$\{attempt\}/);assert(entry,'Entrada corporal V6 versionada ausente');const base='public/modular-v15/corpo/v6/';const html=r(base+'index.html');for(const file of ['app.mjs','site-embed.mjs']){assert(html.includes(`src="${file}?v=${entry[1]}"`),`Script ${file} sem a versão do módulo`);assert(existsSync(new URL(base+file,root)));}const renderer=r(base+'app.mjs');assert.match(renderer,/createSync\(\)/);assert.match(renderer,/requestDesired\(\)/);assert.match(renderer,/window\.modularBody=\{configure,snapshot:/);assert.match(renderer,/config\.coat===false\?1:0/);assert.match(renderer,/coatPos\+dt\/\.34/);assert.match(stage,/let coatVisible=true/);assert.match(stage,/stage-coat-toggle/);assert.match(stage,/coat\};send\(\)/);const assets=[...['0','1'].flatMap(i=>['base','bare','marked','over','rup','skin','arm-under','arm-front'].map(n=>`${i}-${n}.png`)),'mask.png','reserve.png','iris.png','over.png','socket.png','weights.png','motion-guards.png','arms-sealed-pm.png','arms-bare-pm.png','arms-marked-pm.png','flames.png','malha-corporal.i16.gz','modulacao-respiracao.f32','ancoragem-facial.f32','motor-fase9.mjs','coreografia-fase9.mjs','modulacao.mjs','lower-body-pm.png','coat-center-pm.png','coat-left-pm.png','coat-right-pm.png','malha-caudas.i16.gz','modulacao-caudas.f32'];for(const name of assets)assert(existsSync(new URL(base+'assets/'+name,root)),`Elemento V6 ausente: ${name}`);for(const name of assets.filter(n=>n.endsWith('.png')&&n!=='flames.png')){const png=readFileSync(new URL(base+'assets/hd/'+name,root));assert.equal(png.readUInt32BE(16),1080,`Largura HD: ${name}`);assert.equal(png.readUInt32BE(20),1920,`Altura HD: ${name}`);}for(const coat of ['com-sobretudo','sem-sobretudo'])for(const name of STAGES)assert(existsSync(new URL(base+`posters/${coat}/${name}.webp`,root)));});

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

test('zoom facial respeita vestimenta e seis estados, inclusive fallback estático',()=>{
 const root=new URL('../../',import.meta.url),r=n=>readFileSync(new URL(n,root),'utf8');
 const stage=r('src/components/ModularStage.jsx'),embed=r('public/modular-v15/corpo/v6/site-embed.mjs'),face=r('public/modular-v15/rosto/renderizador-integrado.mjs');
 assert.match(stage,/facePoster=coat\?FACE_POSTERS\[faceIndex\]:FACE_POSTERS\[faceIndex\]\.replace/);
 assert.match(embed,/lastDrawCoat===\(config.coat!==false\)/);
 assert.match(embed,/isCoatVisible:\(\)=>config.coat!==false/);
 assert.match(face,/gl.uniform1f\(coatU,hasCoat\?0:1\)/);
 assert.match(face,/pack\(resp,bufR\)/);
 const base='public/modular-v15/rosto/';
 for(const name of new Set(Object.values(MAP)))assert(existsSync(new URL(base+'posters/sem-sobretudo/'+name+'.webp',root)),name);
 const atlas=readFileSync(new URL(base+'elementos/sem-sobretudo.png',root));assert.equal(atlas.readUInt32BE(16),2880);assert.equal(atlas.readUInt32BE(20),1440);
});
