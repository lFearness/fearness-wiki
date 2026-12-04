import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MAP} from '../../public/modular-v15/sincronizacao.mjs';
const read=path=>readFileSync(new URL('../../'+path,import.meta.url),'utf8');
const stage=read('src/components/ModularStage.jsx');
const css=read('src/styles/mobile.css');
const desktop=read('src/styles/desktop.css');
test('rosto modular oculto quando fechado; sem miniatura nem fallback visível',()=>{
 assert.match(stage,/face:open\?'full':'hidden'/);
 assert.match(stage,/visible&&open&&\(staticFallback\|\|faceFailed\|\|!ready\|\|!faceMatches\)&&<img/);assert.doesNotMatch(stage,/<video/);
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
test('contingência mobile mantém o botão modular e o poster facial atual',()=>{
 assert.match(stage,/className=\{'modular-mobile-hotspot'\+\(open\?' enlarged':''\)\}/);
 assert.match(stage,/staticFallback\|\|faceFailed\|\|!ready\|\|!faceMatches/);
 assert.match(stage,/src=\{FACE_POSTERS\[faceIndex\]\}/);
 assert.doesNotMatch(read('src/layouts/mobile/MobileBody.jsx'),/LegacyMobileBody/);
});
test('os oito estados continuam associados às seis mídias; ambas as abas têm o corpo interativo',()=>{
 assert.equal(Object.keys(MAP).length,8);
 assert.equal(new Set(Object.values(MAP)).size,6);
 assert.equal(MAP.normal,MAP['sem-selo']);assert.equal(MAP.reserva,MAP['reserva-sem-selo']);
 assert.match(stage,/target:NAMES\[index\]/);assert.match(stage,/src=\{FACE_POSTERS\[faceIndex\]\}/);
 const layout=read('src/layouts/mobile/MobileLayout.jsx');
 assert.match(layout,/<MobileBody index=\{bodies.character\} primary\/>/);assert.match(layout,/<MobileBody index=\{bodies.rupture\}\/>/);
});
