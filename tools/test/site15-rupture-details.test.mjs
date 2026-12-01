import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {activationState,ruptureMarkerPosition} from '../../src/systems/ReserveBars.js';
import {isVisualQuadrant} from '../../src/systems/QuadrantGroup.js';
const read=n=>readFileSync(new URL('../../'+n,import.meta.url),'utf8');
test('limite acompanha toda a expansão, sem salto na fusão e com marcador dentro da faixa',()=>{
 assert.equal(activationState(3499.999)[1],activationState(3500)[1]);
 assert.equal(activationState(3500)[1],.6);
 let last=.6;
 for(let t=3500;t<=4700;t+=1){const [v,limit,unstable,label,alpha,c]=activationState(t);assert(limit>=last);assert(Math.abs(limit-(.6+.34*c))<1e-9);assert.equal(alpha,1);last=limit;}
 assert.equal(last,.94);assert.equal(activationState(6900)[1],.94);
 assert.equal(ruptureMarkerPosition(.94),'calc(100.00000% - 6.00000px)');
 for(const name of ['desktop','mobile'])assert.match(read('src/styles/'+name+'.css'),/#b3 \.trk > \.mk \{[^}]*z-index:2/);
});
test('q3b restaura painel largo de duas colunas, vestimenta não é alterada',()=>{
 assert.equal(isVisualQuadrant('q3b'),false);assert.equal(isVisualQuadrant('q0b'),true);
 const s=read('src/systems/QuadrantGroup.js');assert.match(s,/if \(g.id === 'q1' \|\| g.id === 'q3b'\) return 2/);
 for(const name of ['desktop','mobile'])assert(!read('src/styles/'+name+'.css').includes('#q3b.visual-quadrants'));
 assert.match(read('src/styles/desktop.css'),/#q3b>\.q:last-of-type:nth-of-type\(odd\)\{grid-column:1\/-1\}/);
});
