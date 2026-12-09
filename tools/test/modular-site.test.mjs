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
test('arquivos de execução modular, CSS mobile e entrada condicional presentes',()=>{const root=new URL('../../',import.meta.url),r=n=>readFileSync(new URL(n,root),'utf8');for(const n of ['corpo/index.html','corpo/site-embed.mjs','corpo/dados/malha-corporal.i16.gz','corpo/midia/normal.mp4','rosto/integrado.html','rosto/dados/face-base.i16.gz','rosto/midia/rosto-normal.mp4'])assert(existsSync(new URL('public/modular-v15/'+n,root)));assert.match(r('src/styles/mobile.css'),/white-space:nowrap;overflow-wrap:normal/);const startup=r('index.html');assert.match(startup,/mobileLimit\s*=\s*5000/);assert.match(startup,/mobileHandoff\s*=\s*1200/);assert.match(startup,/desktopHandoff\s*=\s*1200/);assert.match(startup,/Math\.min\(mobileHandoff, deadline - performance\.now\(\)\)/);assert.match(startup,/mobileBoot \? 400 : 1200/);const stage=r('src/components/ModularStage.jsx');const entry=stage.match(/modular-v15\/corpo\/v6\/index\.html\?v=(15\.51\.13)&attempt=\$\{attempt\}/);assert(entry,'Entrada corporal V6 versionada ausente');const base='public/modular-v15/corpo/v6/';const html=r(base+'index.html');for(const file of ['app.mjs','site-embed.mjs']){assert(html.includes(`src="${file}?v=${entry[1]}"`),`Script ${file} sem a versão do módulo`);assert(existsSync(new URL(base+file,root)));}const renderer=r(base+'app.mjs');assert.match(renderer,/createSync\(\)/);assert.match(renderer,/requestDesired\(\)/);assert.match(renderer,/window\.modularBody=\{configure,snapshot:/);assert.match(renderer,/config\.coat===false\?1:0/);assert.match(renderer,/coatPos\+dt\/\.34/);assert.match(stage,/let coatVisible=true/);assert.match(stage,/stage-coat-toggle/);assert.match(stage,/coat\};send\(\)/);const assets=[...['0','1'].flatMap(i=>['base','bare','marked','over','rup','skin','arm-under','arm-front'].map(n=>`${i}-${n}.png`)),'mask.png','reserve.png','iris.png','over.png','socket.png','weights.png','motion-guards.png','arms-sealed-pm.png','arms-bare-pm.png','arms-marked-pm.png','flames.png','malha-corporal.i16.gz','modulacao-respiracao.f32','ancoragem-facial.f32','motor-fase9.mjs','coreografia-fase9.mjs','modulacao.mjs','lower-body-pm.png','coat-center-pm.png','coat-left-pm.png','coat-right-pm.png','malha-caudas.i16.gz','modulacao-caudas.f32'];for(const name of assets)assert(existsSync(new URL(base+'assets/'+name,root)),`Elemento V6 ausente: ${name}`);for(const name of assets.filter(n=>n.endsWith('.png')&&n!=='flames.png')){const png=readFileSync(new URL(base+'assets/hd/'+name,root));assert.equal(png.readUInt32BE(16),1080,`Largura HD: ${name}`);assert.equal(png.readUInt32BE(20),1920,`Altura HD: ${name}`);}for(const coat of ['com-sobretudo','sem-sobretudo'])for(const name of STAGES)assert(existsSync(new URL(base+`posters/${coat}/${name}.webp`,root)));});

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


test('fila de pré-carregamento independe de bodyUrls e respeita os índices do manifesto',async()=>{
 const {nearbyBodyClips}=await import('../../src/systems/PreloadQueue.js');
 assert.deepEqual(nearbyBodyClips({bodyVideos:['loop'],bodyIndices:[0]},2),[]);
 assert.deepEqual(nearbyBodyClips({bodyVideos:['clip-16','clip-18','loop'],bodyIndices:[16,18,2]},2),['clip-16']);
 const source=readFileSync(new URL('../../src/systems/PreloadQueue.js',import.meta.url),'utf8');assert(!source.includes("from '../content/stage.js'"));
});
test('vistas acompanham o controle único de vestimenta e esperam a imagem antes da sobreposição',()=>{
 const read=n=>readFileSync(new URL('../../'+n,import.meta.url),'utf8');
 const c=read('src/components/WardrobeView.jsx'),css=read('src/styles/wardrobe-views.css'),stage=read('src/components/ModularStage.jsx');
 assert.match(c,/useSyncExternalStore\(subscribeCoat,getCoatVisible/);assert.match(stage,/export const getCoatVisible=\(\)=>coatVisible/);
 assert.match(c,/const bare=!coat&&ready/);assert.match(c,/img\?\.complete&&img.naturalWidth>0/);assert.match(c,/img.decode\(\).then\(done/);assert.match(css,/transition:opacity 340ms ease/);assert.match(css,/prefers-reduced-motion:reduce/);
 for(const layout of ['desktop/Section0.jsx','mobile/MobileLayout.jsx']){const s=read('src/layouts/'+layout);assert.match(s,/<WardrobeView name="lado"/);assert.match(s,/<WardrobeView name="costas"/);}
 for(const name of ['lado','costas'])assert(existsSync(new URL('../../public/assets/img/'+name+'-sem-sobretudo.webp',import.meta.url)));
});

// Test the V6 engine actually used by the current site, not the historical engine.
import {makeEngine as makeV6} from '../../public/modular-v15/corpo/v6/assets/motor-fase9.mjs';
import {stableControls as stableV6,buildTransition as planV6,ruptureReady as readyV6} from '../../public/modular-v15/corpo/v6/assets/coreografia-fase9.mjs';
test('V6: entrada pela Sobrecarga mantém sombra até completar máscara e marcas',()=>{
 const e=makeV6('sobrecarga');assert(e.request('rupture').started);
 e.advance(.30);assert.equal(e.controls.seal,1);assert.equal(e.controls.over,1);assert.equal(e.controls.entryRound,0);
 e.advance(.22);assert.equal(e.controls.entryRound,1);assert.equal(e.controls.mask,0);assert.equal(e.controls.over,1);
 e.advance(.70);assert(readyV6(e.controls));assert.equal(e.controls.over,1);
 e.advance(.21);assert(e.controls.over>0&&e.controls.over<1);assert(readyV6(e.controls));
 e.advance(.22);assert.equal(e.state,'rupture');assert(!e.active);assert.equal(e.controls.over,0);
});
test('V6: Normal e Reserva, com ou sem selo, não usam a entrada pela Sobrecarga',()=>{
 for(const from of ['normal','reserva','sem-selo','reserva-sem-selo'])for(const to of ['rupture','rupture-reserva']){
  const p=planV6(from,to,stableV6(from));assert(p.steps.length);assert(p.steps.every(s=>s.to.over===0&&s.to.entryRound===0),`${from} -> ${to}`);
 }
 for(const to of ['normal','reserva','sobrecarga','sem-selo','reserva-sem-selo'])assert(planV6('sobrecarga',to,stableV6('sobrecarga')).steps.every(s=>s.to.entryRound===0));
});
test('V6: reversão da entrada pela Sobrecarga preserva controles e retorna ao estado original',()=>{
 for(const t of [.15,.4,.85,1.4]){const e=makeV6('sobrecarga');e.request('rupture');e.advance(t);const before=e.controls;assert(e.request('sobrecarga').reversed);assert.deepEqual(e.controls,before);e.advance(2);assert.equal(e.state,'sobrecarga');assert(!e.active);assert.equal(e.controls.entryRound,0);assert.equal(e.controls.seal,0);}
});
test('V6: todas as 64 rotas chegam ao destino estável',()=>{
 for(const from of STAGES)for(const to of STAGES){const e=makeV6(from);let moves=0;while(e.state!==to||e.active){if(!e.active){const next=routeTarget(to,readyV6(e.controls));assert(!e.request(next).blocked,`${from}->${to}`);}e.advance(.05);assert(++moves<300,`${from}->${to}`);}for(const [k,v] of Object.entries(e.controls))assert.equal(v,stableV6(to)[k],`${from}->${to}: ${k}`);}
});

test('V6: retorno direto da Rupture à Sobrecarga reproduz a entrada ao contrário, sem Reserva',()=>{
 const forward=makeV6('sobrecarga'),reverse=makeV6('rupture');
 forward.request('rupture');reverse.request('sobrecarga');
 const duration=1.64;
 for(let i=0;i<=164;i++){
  const t=i/100;const a=makeV6('sobrecarga');a.request('rupture');a.advance(duration-t);
  if(i)reverse.advance(.01);
  for(const [k,v] of Object.entries(reverse.controls))assert(Math.abs(v-a.controls[k])<1e-7,`${t}: ${k}`);
  if(reverse.controls.mask<.99999)assert.equal(reverse.controls.over,1);
 }
 assert.equal(reverse.state,'sobrecarga');assert(!reverse.active);
});
test('V6: variantes da Rupture mantêm Sobrecarga durante retirada da máscara e recolocação dos selos',()=>{
 for(const from of ['rupture','rupture-reserva','rupture-sobrecarga']){
  const e=makeV6(from);e.request('sobrecarga');
  for(let i=0;e.active;i++){e.advance(.01);assert(i<200);const c=e.controls;if(c.mask<.99999||c.seal<.99999)assert.equal(c.over,1);}
  assert.equal(e.state,'sobrecarga');
 }
});
test('V6: troca dos antebraços sombreia cada elemento antes de misturar e conserva a amostra de junção',()=>{
 const s=readFileSync(new URL('../../public/modular-v15/corpo/v6/app.mjs',import.meta.url),'utf8');
 assert.match(s,/vec4 sealed=shadeArmLayer\(L\(q,23\),range\(q.y,490\.,580\.\),shade\)/);
 assert.match(s,/vec4 bare=shadeArmLayer\(L\(q,24\),1\.,shade\)/);
 assert.match(s,/vec4 marked=shadeArmLayer\(L\(q,25\),1\.,shade\)/);
 assert.match(s,/return mix\(sealed,mix\(bare,marked,m\),seal\)/);
 assert.match(s,/vec4 below=shadedArmSample\(q\+vec2\(0\.,4\.\)\)/);
 assert.match(s,/return shadedArmSample\(q\)/);
});
