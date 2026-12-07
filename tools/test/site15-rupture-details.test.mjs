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

test('recolocação dos selos: descarga imediata, Sobrecarga residual e esgotamento sincronizados', async()=>{
 const {resealState}=await import('../../src/systems/ReserveBars.js');
 assert.deepEqual(resealState(0),[.94,.94,false,'Rupture estável',1,1]);
 assert.equal(resealState(1649)[0],.94);
 assert.equal(resealState(1800)[0],.78);
 assert.equal(resealState(1800)[1],.6);
 assert.equal(resealState(1800)[2],true);
 assert.equal(resealState(1800)[5],0);
 let previous=.94;
 for(let t=1650;t<=4500;t+=10){const [v,limit]=resealState(t);assert(v<=previous+1e-9);assert(limit>=.6&&limit<=.94);previous=v;}
 assert.equal(resealState(4499)[2],true);
 assert.equal(resealState(4500)[0],0);assert.equal(resealState(4500)[2],false);
 assert.deepEqual(resealState(6399),resealState(4500));
});
test('quatro encerramentos ordenados, mídia e estado associados corretamente',()=>{
 const s=read('src/systems/ReserveBars.js');
 assert.match(s,/END_SLUGS=\['voluntario','recolocacao-selos','sobrecarga','limite-metabolico'\]/);
 assert.match(s,/\[voluntaryState, resealState, ruptureOverloadState, metabolicState\]\[i\]/);
 assert.match(s,/stableOnly = p.w.id === 'b3' \|\| p.w.id === 'end-bar-0' \|\| p.w.id === 'end-bar-3'/);
 assert.match(s,/Encerramento voluntário', 'Encerramento por recolocação dos selos', 'Encerramento por Sobrecarga', 'Encerramento por limite metabólico'/);
 for(const slug of ['voluntario','recolocacao-selos','sobrecarga','limite-metabolico'])for(const ext of ['mp4','png'])assert(readFileSync(new URL('../../public/assets/video/encerramentos/'+slug+'-v1.'+ext,import.meta.url)).length>0);
 assert(!read('src/content/quadrants.js').includes('A recolocação dos selos encerra a transformação, dissipando imediatamente'));
 assert.match(s,/A recolocação dos selos encerra a Rupture e dissipa imediatamente a energia acima da tolerância máxima convencional/);
});
