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
test('q3b mantém três cartões por linha no desktop e painel largo; vestimenta independente',()=>{
 assert.equal(isVisualQuadrant('q3b'),false);assert.equal(isVisualQuadrant('q0b'),true);
 const s=read('src/systems/QuadrantGroup.js');
 assert.match(s,/if \(g.id === 'q1'\) return 2/);
 assert.match(s,/if \(g.id === 'q3b'\) return 3/);
 assert.match(s,/const WIDE = new Set\([^;]*'q3b'/);
 assert.match(s,/gridTemplateColumns = `repeat\(\$\{cols\},minmax\(0,1fr\)\)`/);
 assert.match(s,/Math\.floor\(i \/ cols\) \* cols \+ cols - 1/);
 assert.match(s,/end\.after\(panel\)/);
 for(const name of ['desktop','mobile'])assert(!read('src/styles/'+name+'.css').includes('#q3b.visual-quadrants'));
 const css=read('src/styles/desktop.css');
 assert.match(css,/#q3b\s*\{\s*grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
 assert.match(css,/#q3b > \.q:last-of-type:nth-of-type\(odd\)\s*\{\s*grid-column:auto/);
 assert.match(css,/\.qg>\.desk-detail\{grid-column:1\/-1/);
 assert.match(css,/#q0b\.visual-quadrants/);
});
