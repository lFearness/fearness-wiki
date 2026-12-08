import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {QUADRANT_DURATION} from '../../src/systems/QuadrantScroll.js';
import {isVisualQuadrant} from '../../src/systems/QuadrantGroup.js';
import {quadrants} from '../../src/content/quadrants.js';
import media from '../../src/systems/data/media.desktop.js';
const root=new URL('../../',import.meta.url),read=n=>readFileSync(new URL(n,root),'utf8');
test('somente vestimenta tem abertura independente; transformação recupera painel largo',()=>{
 assert.deepEqual(Object.keys(quadrants).filter(isVisualQuadrant),['q0b']);
 assert.equal(quadrants.q0b[0][0],'Vestimenta base');
 assert.deepEqual(quadrants.q0b.slice(2,4).map(q=>q[0]),['Selos','Acessório de obsidiana']);
 assert.equal(quadrants.q0b.length,6);assert.equal(quadrants.q3b.length,3);
 for(const id of ['q0b','q3b'])for(const item of quadrants[id])assert(media.imageSizes[item[3]]||media.imageSizes[item[3].split('?')[0]]);
 const s=read('src/systems/QuadrantGroup.js');assert.match(s,/if \(visual\) \{ if \(o\) qClose\(b, true\); \}/);assert.match(s,/else g\.querySelectorAll\('\.q'\)\.forEach/);
 assert.match(s,/const WIDE = new Set\(\['q0', 'q1', 'q2', 'q3', 'q3b'\]\)/);assert.match(s,/visual-detail-copy[\s\S]*?copy \+ '<\/div>' \+ img/);
});
test('expansão de altura sem limite e largura constante em ambos os layouts',()=>{
 for(const layout of ['desktop','mobile']){const css=read('src/styles/'+layout+'.css');assert.match(css,/grid-template-rows:0fr; max-height:none/);assert.match(css,/\.visual-quadrants>\.q\.open>\.d \{ grid-template-rows:1fr/);assert.match(css,/width:100%; max-width:none; height:auto; max-height:none/);assert.match(css,/grid-column:auto; align-self:start/);}
});
test('contrato CSS/JS: detalhes inline fechados não reservam altura; transição usa altura medida',()=>{
 const js=read('src/systems/QuadrantGroup.js');
 assert.match(js,/class="quadrant-inline-clip"/);assert.match(js,/function animateInline\(b, opening\)/);assert.match(js,/opening \? Math\.max\(d\.scrollHeight,natural\) : 0/);assert.match(js,/d\.style\.height = `\$\{target\}px`/);
 for(const layout of ['desktop','mobile']){const css=read('src/styles/'+layout+'.css');assert.match(css,/\.qg > \.q:not\(\.open\) > \.d:not\(\[data-height-animating\]\) \{ height:0!important; \}/);assert.match(css,/transition:height var\(--quadrant-duration\) var\(--quadrant-ease\)/);assert.match(css,new RegExp(`--quadrant-duration:${QUADRANT_DURATION}ms`));assert.match(css,/--quadrant-ease:cubic-bezier\(\.42,0,\.58,1\)/);}
});

test('desktop fecha detalhes por imagem estática e preserva controles internos',()=>{
 const js=read('src/systems/QuadrantGroup.js');
 const guard=js.match(/if \(env\.isDesktop\(\)\) \{\s*\/\/ Imagens estáticas[^\n]*\n\s*if \(e\.target\.closest\('([^']+)'\)/);
 assert(guard);const selectors=guard[1].split(',');assert(!selectors.includes('img'));
 for(const control of ['video[controls]','a','button:not(.q)','input','select','textarea','[role=button]','.hs','.ref','.abtn'])assert(selectors.includes(control));
 assert.match(js,/else if \(!canCloseMobileDetail\(e, detail\)\) return;\s*qClose\(b, true\);/);
});

test("tempos de expansão, fechamento e rolagem permanecem sincronizados",()=>{
 assert.equal(QUADRANT_DURATION,600);const js=read("src/systems/QuadrantGroup.js"),scroll=read("src/systems/QuadrantScroll.js");
 assert.match(js,/setTimeout\(settle, QUADRANT_DURATION \+ 40\)/);assert.match(js,/performance.now\(\) \+ QUADRANT_DURATION \+ 130/);assert.match(js,/env.motion\(\) \? QUADRANT_DURATION \+ 40 : 0/);assert.match(scroll,/duration=motion\?QUADRANT_DURATION\+230:0/);assert.match(scroll,/elapsed<QUADRANT_DURATION\+230/);assert.match(scroll,/elapsed<QUADRANT_DURATION\+700/);for(const layout of ["desktop","mobile"])assert.match(read("src/styles/"+layout+".css"),/--quadrant-fade:290ms/);
});


test('Rupture é o nome de uso; nome completo reservado à apresentação e à origem',async()=>{
 const {ruptureIntro,ruptureBarNote}=await import('../../src/content/sections.js');
 const {stageCaptions}=await import('../../src/content/stage.js');
 const {REFERENCES}=await import('../../src/systems/navigation.js');
 const count=s=>(s.match(/Forsaken Rupture/g)||[]).length;
 assert.equal(count(ruptureIntro),1);
 assert.equal(count(ruptureBarNote),0);
 assert.equal(count(JSON.stringify(quadrants)),1);
 assert.equal(count(quadrants.qor[0][2]),1);
 assert.equal(quadrants.qor[0][0],'Origem da Rupture');
 assert.equal(count(JSON.stringify(stageCaptions)),0);
 assert.deepEqual([stageCaptions[2],stageCaptions[6],stageCaptions[7]],['Fearness em Rupture','Rupture Reserva','Rupture Sobrecarga']);
 assert.equal(REFERENCES.rupture.label,'Rupture');
 for(const path of ['src/layouts/desktop/Section2.jsx','src/layouts/mobile/MobileLayout.jsx']){
   const source=read(path);assert.match(source,/<h2 translate="no">Rupture<\/h2>/);assert.match(source,/<ProtectedText>\{ruptureIntro\}<\/ProtectedText>/);assert.equal(count(source),0);
 }
 assert.match(read('src/layouts/desktop/Section1.jsx'),/<h2 translate="no">Forsaken<\/h2>/);
 assert.equal(count(read('src/layouts/desktop/SealPanel.jsx')),0);
 assert.match(read('src/layouts/desktop/SealPanel.jsx'),/id="c3"[^>]*>Rupture<\/span>/);
 assert.equal(count(read('index.html')),0);
});


test('navegação horizontal mantém a mesma geometria no encaixe dos dois layouts',async()=>{
 const {TAB_SLIDE_MS}=await import('../../src/systems/MobileSwipe.js');assert.equal(TAB_SLIDE_MS,450);
 const engine=read('src/systems/MobileSwipe.js');assert.match(engine,/render\(\{tab\},next>tab\?-1:1,next\);settle\(true,next\)/);assert.match(engine,/targetY:v.targetY/);assert.match(engine,/if\(commitFrame\)\{queued=next/);assert.match(engine,/v\.out\.style\.clipPath=clip\(v\.out,move,v\.outTop\)/);
 for(const layout of ['desktop','mobile']){const css=read('src/styles/'+layout+'.css');assert.match(css,/main>section\.on\{display:flow-root\}/);assert.match(css,/clip-path var\(--swipe-ms,280ms\) cubic-bezier/);assert.match(css,/section\.on\.nav-returning>\*.*animation:none/s);}
 assert.match(read('src/layouts/desktop/DesktopLayout.jsx'),/slide\.current\?slide\.current\.navigate\(i\)/);assert.match(read('src/layouts/mobile/MobileLayout.jsx'),/swipe\.current\?swipe\.current\.navigate\(i\)/);
 assert.match(read('src/systems/TouchZoom.js'),/fearness:tab-preview/);
});


test('15.28: seleção antecipada e animação desktop explícita, sem mudar a duração das abas',()=>{
 const js=read('src/systems/MobileSwipe.js');
 assert.match(js,/if\(commit\)\{previewSelection\(next\)/);
 assert.match(js,/nativeDesktop=desktop&&v\.click/);assert.match(js,/desktopFrame=requestAnimationFrame\(step\)/);
 assert.match(js,/place\(v,startMove\+\(endMove-startMove\)\*e\)/);
 assert.match(js,/clearSelection\(\);for\(const animation of visual\.animations/);
 for(const layout of ['desktop','mobile']){const css=read('src/styles/'+layout+'.css');assert.match(css,/--quadrant-duration:600ms/);assert.match(css,/--quadrant-fade:290ms/);assert.match(css,/#nav\[data-slide-selection\] > button\.nav-slide-target/);}
});


test('15.29: toque em cápsula e renderização facial dimensionada à tela',()=>{const css=read('src/styles/mobile.css'),face=read('public/modular-v15/rosto/renderizador-integrado.mjs'),body=read('public/modular-v15/corpo/v6/app.mjs');assert.match(css,/border-radius:999px;-webkit-tap-highlight-color:transparent/);assert.match(css,/button:not\(\.on\):not\(\.nav-slide-target\):hover/);assert.match(face,/getBoundingClientRect\(\).width/);assert.match(face,/cv.width=size;cv.height=size/);assert.match(face,/slowFrames>=24/);assert.match(body,/const running=\(\)=>config.visible&&!document.hidden&&config.motion/);assert.match(body,/if\(running\(\)\)wake\(\)/);});

test('desktop slide moves both live panels and restores styles',async()=>{const {DESKTOP_SLIDE_MS}=await import('../../src/systems/DesktopSlide.js');assert.equal(DESKTOP_SLIDE_MS,450);const s=read('src/systems/DesktopSlide.js'),hook=read('src/hooks/useTabs.js');assert.match(s,/out\.animate\(/);assert.match(s,/panel\.animate\(/);assert.match(s,/animations\[1\]\.finished/);assert.match(s,/set\(host,'overflow-x','clip'\)/);assert.match(s,/set\(host,'overflow-y','visible'\)/);assert.match(s,/set\(host,'clip-path'/);assert.match(s,/animation.startTime=start/);assert.match(s,/cubic-bezier\(\.25,\.46,\.45,\.94\)/);assert.match(hook,/outgoing\?\.getBoundingClientRect/);assert.match(hook,/animateDesktopPanel\(panelRefs\[i\]\.current, i > old \? 1 : -1, outgoing, outgoingRect\)/);});
test('15.30: body posters are modular, shown until first draw; live V6 transitions remain visible and mobile keeps renderer temporarily',()=>{const s=read('src/components/ModularStage.jsx');assert.match(s,/MODULAR_BODY_POSTERS=NAMES.map/);assert.match(s,/bodyMatches=bodyPresented!==null/);assert.match(s,/showBody=!staticFallback&&ready&&bodyMatches/);assert.match(s,/visibility:showBody\?'hidden':'visible'/);assert.match(s,/45000/);assert.match(s,/node.closest\('section.on'\)/);assert.match(read('src/styles/experience.css'),/modular-iframe\{opacity:1;z-index:0;transition:none\}/);});
test('15.30: optimized facial video preserves the original as a selectable source',()=>{const s=read('public/modular-v15/rosto/renderizador-integrado.mjs');assert.match(s,/liteSource\?'midia-otimizada\/rosto-normal-960.mp4':v.dataset.src/);assert.match(read('public/modular-v15/rosto/integrado.html'),/data-src="midia\/rosto-normal.mp4"/);});

test('15.51.1: both outfits use current V6 posters and wait for first body draw',()=>{const s=read('src/components/ModularStage.jsx'),b=read('public/modular-v15/corpo/v6/app.mjs'),e=read('public/modular-v15/corpo/v6/site-embed.mjs'),h=read('index.html');assert.match(s,/bodyMatches=bodyPresented!==null/);assert.match(s,/showBody=!staticFallback&&ready&&bodyMatches/);assert.match(s,/MODULAR_BODY_POSTERS=NAMES.map\(name=>`modular-v15\/corpo\/v6\/posters\/com-sobretudo\/\$\{name\}\.webp`\)/);assert.match(s,/bodyPoster=coat\?MODULAR_BODY_POSTERS\[posterIndex\]:`modular-v15\/corpo\/v6\/posters\/sem-sobretudo/);assert.match(b,/gl\.drawArrays\(gl\.TRIANGLES,0,3\);[\s\S]*window\.fearnessBodyDrawn=true;painted=true;window\.siteEmbed\?\.drawn\(\)/);assert.match(e,/if\(!firstDraw\)\{firstDraw=true;send\('ready'\)/);assert.match(e,/!s\.active&&reportedBody!==s\.body/);assert.match(h,/poster.src = mobileBoot \? '\.\/modular-v15\/corpo\/posters\/normal.webp' : '\.\/modular-v15\/corpo\/posters\/normal-desktop.png'/);});


test('15.35.1: perfis energéticos seguem os oito estados em ambos os layouts',async()=>{
 const {backgroundProfileForStage,resolveBackgroundStage}=await import('../../src/systems/BackgroundFx.js');
 assert.deepEqual(Array.from({length:8},(_,i)=>backgroundProfileForStage(i)),[0,2,3,1,0,1,4,5]);
 for(let stage=0;stage<8;stage++)for(let tab=0;tab<3;tab++){
  assert.equal(resolveBackgroundStage({tab,desktopStage:stage}),stage);
  assert.equal(resolveBackgroundStage({mobile:true,tab,characterStage:stage,ruptureStage:stage}),stage);
 }
 assert.equal(resolveBackgroundStage({mobile:true,tab:1,characterStage:0,ruptureStage:7}),0);
 assert.equal(resolveBackgroundStage({mobile:true,tab:2,characterStage:1,ruptureStage:6}),6);
 const s=read('src/systems/BackgroundFx.js');assert.match(s,/max:0,flame:false/);assert.match(s,/if\(!mode\)\{/);assert.match(s,/previous\.flame!==p\.flame/);assert.match(s,/const softMotion=\(\)=>reduced.matches/);
 assert.match(read('src/styles/experience.css'),/html #fx\[data-fx-animated\]\{display:block!important/);
});

test('15.35.4: cadência desktop ampliada, celular preservado e proteção espacial',async()=>{
 const {backgroundCadenceMs}=await import('../../src/systems/BackgroundFx.js');
 assert.deepEqual(Array.from({length:6},(_,i)=>backgroundCadenceMs(i)),[0,1250,950,1700,1250,950]);
 assert.deepEqual(Array.from({length:6},(_,i)=>backgroundCadenceMs(i,{mobile:true})),[0,533,410,779,533,410]);
 assert.equal(backgroundCadenceMs(1,{mobile:true}),533);
 assert.equal(backgroundCadenceMs(3,{mobile:true,soft:true}),974);
 const s=read('src/systems/BackgroundFx.js');
 assert.match(s,/\(\(!wide&&!bolts.length\)\|\|t>=next\)&&bolts.length<max/);
 assert.match(s,/next=t\+backgroundCadenceMs/);
 assert.match(s,/if\(!bolt&&\(!bolts.length\|\|wide\)\).*mk\(mode,true\)/);
 assert.match(s,/if\(bolts.some\(b=>bounds\[0\]<b.bounds\[2\]/);
 assert.doesNotMatch(s,/rand\(\.\.\.p.gap\)/);
 assert.match(s,/DESKTOP_CAPS=\[0,3,4,2,3,4\]/);
 assert.match(s,/const wide=!mobile/);
 assert.match(s,/wide\?1\.12:1/);
 assert.match(s,/Math.random\(\)<\.76/);
 assert.match(s,/const opposite=\(bolt.side\+2\)%4/);
 assert.match(s,/if\(wide&&!soft&&bolts.length<max\)/);
});

test('Dissipação sem Reset e expressão completa destacada no encerramento',async()=>{
 const {quadrants}=await import('../../src/content/quadrants.js');
 const {highlight}=await import('../../src/content/highlightRegex.js');
 assert.equal(quadrants.q1[3][0],'Dissipação');
 assert.doesNotMatch(JSON.stringify(quadrants.q1[3]),/\bReset\b/i);
 assert.match(highlight('Fearness encerra a transformação dissipando o excedente que a sustenta.'),/<span class="k">dissipando o excedente<\/span>/);
});

test('vídeos ilustrativos sem controles não bloqueiam o fechamento do detalhe',async()=>{
 const {canCloseMobileDetail}=await import('../../src/systems/QuadrantGroup.js');
 const detail={contains:()=>true};
 const target={closest:selector=>selector.includes('video[controls]')&&!selector.split(',').includes('video')?null:target};
 assert.equal(canCloseMobileDetail({target,button:0,defaultPrevented:false},detail,null),true);
 const code=read('src/systems/QuadrantGroup.js');
 assert.match(code,/e\.target\.closest\('video\[controls\],a,/);
 assert.match(code,/else if \(!canCloseMobileDetail\(e, detail\)\) return;\s*qClose\(b, true\)/);
});

test("desktop preserves navigation position on tab changes",()=>{const s=read("src/hooks/useTabs.js");assert.match(s,/desktopTarget = desktopChange/);assert.match(s,/else if \(desktopChange\) scrollTo\(\{top:desktopTarget/);});
