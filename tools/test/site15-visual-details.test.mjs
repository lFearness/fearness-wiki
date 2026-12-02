import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isVisualQuadrant} from '../../src/systems/QuadrantGroup.js';
import {quadrants} from '../../src/content/quadrants.js';
import media from '../../src/systems/data/media.desktop.js';
const root=new URL('../../',import.meta.url),read=n=>readFileSync(new URL(n,root),'utf8');
test('somente vestimenta tem abertura independente; transformação recupera painel largo',()=>{
 assert.deepEqual(Object.keys(quadrants).filter(isVisualQuadrant),['q0b']);
 assert.equal(quadrants.q0b[0][0],'Vestimenta base');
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
 assert.match(js,/class="quadrant-inline-clip"/);assert.match(js,/function animateInline\(b, opening\)/);assert.match(js,/opening \? d\.scrollHeight : 0/);assert.match(js,/d\.style\.height = `\$\{target\}px`/);
 for(const layout of ['desktop','mobile']){const css=read('src/styles/'+layout+'.css');assert.match(css,/\.qg > \.q:not\(\.open\) > \.d:not\(\[data-height-animating\]\) \{ height:0!important; \}/);assert.match(css,/transition:height var\(--quadrant-duration\) var\(--quadrant-ease\)/);assert.match(css,/--quadrant-duration:550ms/);}
});
