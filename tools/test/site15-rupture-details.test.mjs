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

test('recolocação em Reserva conserva toda a energia ao reduzir o limite', async()=>{
 const {resealState,RESEAL_TIMES}=await import('../../src/systems/ReserveBars.js');
 const at=RESEAL_TIMES.reserva;
 assert.deepEqual(resealState(0),[.94,.94,false,'Rupture estável',1,1]);
 assert.equal(resealState(at-1)[0],.94);
 assert.equal(resealState(at)[0],.94);assert.equal(resealState(at)[1],.6);assert.equal(resealState(at)[2],true);
 assert.equal(resealState(at)[5],0);
});
test('recolocação em Sobrecarga vaza desde o início e elimina apenas energia acima da tolerância convencional',async()=>{
 const {resealState,RESEAL_TIMES}=await import('../../src/systems/ReserveBars.js');
 const at=RESEAL_TIMES.sobrecarga, state=t=>resealState(t,'sobrecarga');
 assert.equal(state(0)[0],1);assert.equal(state(0)[1],.94);assert.equal(state(0)[2],true);
 assert(state(at-1)[0]>.94);assert(state(at-1)[0]<1);
 assert.deepEqual(state(at),[.94,.6,true,'Selos recolocados · dissipação imediata',1,0]);
});
test('ambas as barras vazam até zero, sem estabilizar antes de esvaziar',async()=>{
 const {resealState,RESEAL_TIMES}=await import('../../src/systems/ReserveBars.js');
 for(const mode of ['reserva','sobrecarga']){
  let previous=Infinity;
  for(let t=0;t<=6400;t+=5){const [v,limit,unstable]=resealState(t,mode);assert(v<=previous+1e-9);assert(limit===.6||limit===.94);if(t>=RESEAL_TIMES[mode]&&t<RESEAL_TIMES.empty)assert(unstable);previous=v;}
  const empty=RESEAL_TIMES.empty;assert.equal(resealState(empty-1,mode)[2],true);assert.equal(resealState(empty,mode)[0],0);assert.equal(resealState(empty,mode)[2],false);
  assert.deepEqual(resealState(6399,mode),resealState(empty,mode));
 }
});
test('quatro encerramentos ordenados, duas opções no mesmo tópico e mídia sincronizada',async()=>{
 const {RESEAL_MEDIA,RESEAL_DESCRIPTION}=await import('../../src/systems/ReserveBars.js');
 const s=read('src/systems/ReserveBars.js');
 assert.match(s,/END_SLUGS=\['voluntario','recolocacao-selos','sobrecarga','limite-metabolico'\]/);
 assert.match(s,/\[voluntaryState, t=>resealState\(t,p.mode\), ruptureOverloadState, metabolicState\]\[i\]/);
 assert.match(s,/stableOnly = p.w.id === 'b3' \|\| p.w.id === 'end-bar-0' \|\| p.w.id === 'end-bar-3'/);
 assert.match(s,/Encerramento voluntário', 'Encerramento por recolocação dos selos', 'Encerramento por Sobrecarga', 'Encerramento por limite metabólico'/);
 for(const slug of ['voluntario','recolocacao-selos','sobrecarga','limite-metabolico'])for(const ext of ['mp4','png'])assert(readFileSync(new URL('../../public/assets/video/encerramentos/'+slug+'-v1.'+ext,import.meta.url)).length>0);
 for(const media of Object.values(RESEAL_MEDIA))for(const path of Object.values(media))assert(readFileSync(new URL('../../public/'+path,import.meta.url)).length>0);
 assert.match(RESEAL_DESCRIPTION,/Na Rupture sem Sobrecarga, a energia é conservada/);
 assert.match(RESEAL_DESCRIPTION,/Na Rupture em Sobrecarga, dissipa-se imediatamente a energia acima da tolerância máxima da sobrecarga convencional/);
 assert.match(RESEAL_DESCRIPTION,/^A recolocação dos selos encerra a Rupture, submetendo o excedente à Sobrecarga convencional\./);
 assert.match(s,/Na Rupture em Sobrecarga'\?'sobrecarga'/);
 assert.match(s,/pauseMedia\(reseal\);m.revision\+\+/);
 assert.match(s,/c.t=0;paintReserve\(reseal,\.\.\.c.state\(0\)\)/);
 assert.match(s,/c.t=v.currentTime\*1000/);
 assert.match(s,/data-reseal-mode/);
 assert(!read('src/content/quadrants.js').includes('A recolocação dos selos encerra a transformação, dissipando imediatamente'));
});

test('miniabas reservam somente um painel, com gesto local e reprodução exclusiva',()=>{
 const s=read('src/systems/ReserveBars.js'),css=read('src/styles/experience.css');
 assert.match(s,/endLabels=\['Dissipação','Selos','Sobrecarga','Limite'\]/);
 assert.match(s,/topic.hidden=i!==0;topic.inert=i!==0/);
 assert.match(s,/pauseMedia\(old\);visible.delete\(old\)/);
 assert.match(s,/p.topic.hidden=!chosen;p.topic.inert=!chosen/);
 assert.match(s,/if\(enabled&&!p.topic.hidden&&visible.has\(p\)\)playMedia\(p\)/);
 assert.match(s,/selectEnding\(selectedEnd\+\(dx<0\?1:-1\)\)/);
 assert.match(read('src/systems/MobileSwipe.js'),/\.tn,\.end-tabbed/);
 assert.match(css,/\.end-topic\[hidden\]\{display:none!important\}/);
 assert.match(css,/grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
});
