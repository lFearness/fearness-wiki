import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isVisualQuadrant} from '../../src/systems/QuadrantGroup.js';
import {quadrants} from '../../src/content/quadrants.js';
import media from '../../src/systems/data/media.desktop.js';
const root=new URL('../../',import.meta.url),read=n=>readFileSync(new URL(n,root),'utf8');
test('somente os dois grupos ilustrativos têm abertura independente, com proporção intrínseca',()=>{
 assert.deepEqual(Object.keys(quadrants).filter(isVisualQuadrant),['q0b','q3b']);
 assert.equal(quadrants.q0b[0][0],'Vestimenta base');
 assert.equal(quadrants.q0b.length,6);assert.equal(quadrants.q3b.length,3);
 for(const id of ['q0b','q3b'])for(const item of quadrants[id])assert(media.imageSizes[item[3]]||media.imageSizes[item[3].split('?')[0]]);
 const s=read('src/systems/QuadrantGroup.js');assert.match(s,/if \(visual\) \{ if \(o\) qClose\(b, true\); \}/);assert.match(s,/else g\.querySelectorAll\('\.q'\)\.forEach/);
 assert.match(s,/const WIDE = new Set\(\['q0', 'q1', 'q2', 'q3'\]\)/);assert.match(s,/visual-detail-copy[\s\S]*?copy \+ '<\/div>' \+ img/);
});
test('expansão de altura sem limite e largura constante em ambos os layouts',()=>{
 for(const layout of ['desktop','mobile']){const css=read('src/styles/'+layout+'.css');assert.match(css,/grid-template-rows:0fr; max-height:none/);assert.match(css,/\.visual-quadrants>\.q\.open>\.d \{ grid-template-rows:1fr/);assert.match(css,/width:100%; max-width:none; height:auto; max-height:none/);assert.match(css,/grid-column:auto; align-self:start/);}
});
