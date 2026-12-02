import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stageZoom} from '../../src/content/stage.js';
const read=path=>readFileSync(new URL('../../'+path,import.meta.url),'utf8');
const stage=read('src/components/ModularStage.jsx');
const legacy=read('src/layouts/mobile/LegacyMobileBody.jsx');
const css=read('src/styles/mobile.css');
const desktop=read('src/styles/desktop.css');
test('rosto modular oculto quando fechado; sem miniatura nem fallback visível',()=>{
 assert.match(stage,/face:open\?'full':'hidden'/);
 assert.match(stage,/visible&&faceFailed&&open&&<video/);
 assert.doesNotMatch(stage,/face:open\?'full':mobile\?'badge'/);
});
test('o toque alterna o zoom sem propagar o clique e Escape o fecha',()=>{
 assert.match(stage,/mobile\?<button type="button" className=\{'modular-mobile-hotspot'\+\(open\?' enlarged':''\)\}[\s\S]*?aria-expanded=\{open\} onClick=\{e=>\{e.stopPropagation\(\);toggle\(\)\}\} onKeyDown=\{onKeyDown\}/);
 assert.match(stage,/const toggle=\(\)=>\{setFacePresented\(null\);setOpen\(v=>!v\)/);
 assert.match(stage,/if\(e.key==='Escape'\)\{close\(\)/);
});
test('círculo invisível coincide com o rosto desktop; modo aberto coincide com painel de zoom',()=>{
 const base=css.match(/html\[data-layout=mobile\] \.modular-frame > \.modular-mobile-hotspot\{([^}]+)\}/)[1];
 for(const rule of ['left:50%','top:13.3%','width:23%','aspect-ratio:1','border-radius:50%','background:transparent','border:0','touch-action:manipulation']) assert.ok(base.includes(rule),rule);
 assert.match(desktop,/\.face-hotspot\{[^}]*left:50%;top:13\.3%;width:23%/);
 assert.match(css,/\.modular-mobile-hotspot\.enlarged\{left:8%;right:auto;top:2%;width:84%;transform:none/);
});
test('contingência mobile usa mesmo botão, sem badge permanente',()=>{
 assert.match(legacy,/className=\{'modular-mobile-hotspot'\+\(open\?' enlarged':''\)\}/);
 assert.match(legacy,/e.stopPropagation\(\);change\(!open\)/);
 assert.doesNotMatch(legacy,/className=\{'badge'/);
 assert.match(legacy,/\{open&&<img src=\{face.img\}/);
});
test('os oito estados continuam associados às seis mídias; ambas as abas têm o corpo interativo',()=>{
 assert.equal(stageZoom.length,8);
 assert.equal(new Set(stageZoom.map(x=>x.vid)).size,6);
 assert.equal(stageZoom[0].vid,stageZoom[4].vid);assert.equal(stageZoom[3].vid,stageZoom[5].vid);
 assert.match(stage,/target:NAMES\[index\]/);assert.match(stage,/stageZoom\[presented\]\.vid/);
 const layout=read('src/layouts/mobile/MobileLayout.jsx');
 assert.match(layout,/<MobileBody index=\{bodies.character\} primary\/>/);assert.match(layout,/<MobileBody index=\{bodies.rupture\}\/>/);
});
