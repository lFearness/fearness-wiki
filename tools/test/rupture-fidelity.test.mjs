import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ruptureEffects,markReveal,socketReference,RUPTURE_FRAMES,SEAM_START} from '../../src/systems/ruptureEffects.js';
import {ElementPainter} from '../../src/systems/ElementPainter.js';
const read=n=>JSON.parse(readFileSync(new URL('../../public/assets/elements/'+n,import.meta.url)));
const meta=read('rupture-elements.json'),track=read('rupture-tracks.json'),eyes=read('eyes.json'),support=read('mark-support.json');
test('cronologia aprovada: selos antes das marcas, máscara completa antes da revelação facial, globos extintos antes da emenda',()=>{
 assert.equal(ruptureEffects(0,true).maskFrame,0);assert.equal(ruptureEffects(15,true).bodyFront,1000);
 assert.equal(ruptureEffects(60,true).bodyFront,-40);assert(Math.abs(ruptureEffects(59.99,true).bodyFront-ruptureEffects(60,true).bodyFront)<.3);
 assert.equal(ruptureEffects(18,true).eyeFade,0);assert.equal(ruptureEffects(33,true).eyeFade,1);
 assert.equal(ruptureEffects(32,true).maskFrame,0);assert.equal(ruptureEffects(68,true).maskFrame,59);
 assert.equal(ruptureEffects(68,true).faceRelease,0);assert.equal(ruptureEffects(74,true).faceRelease,1);
 assert.equal(ruptureEffects(66,true).globe.alpha,0);assert.equal(ruptureEffects(74,true).seam,0);assert.equal(ruptureEffects(89,true).seam,1);
 assert.equal(ruptureEffects(29,true).globe.radius,15);assert.equal(ruptureEffects(64,true).globe.radius,2);
 assert.equal(ruptureEffects(7,false).maskFrame,0);assert.equal(ruptureEffects(66,false).maskFrame,59);
 for(const m of meta.marks){assert.equal(markReveal(m,15,true).p,0);assert.equal(markReveal(m,74,true).p,1);}
});
test('fronte de marcas começa fora da textura e termina sem degrau; reverso reusa a mesma função',()=>{
 for(const overload of [false,true])for(const m of meta.marks){const start=overload?15+m.start*.84:m.start,end=overload?15+m.end*.84:m.end,a=markReveal(m,start,overload),b=markReveal(m,end,overload);assert(a.front-a.feather/2>=m.box[3]-1e-8);assert(b.front+b.feather/2<=m.box[1]+1e-8);assert.equal(a.envelope,0);assert.equal(b.envelope,1);let prev=a.front;for(let t=start;t<=end;t+=.125){const q=markReveal(m,t,overload);assert(q.front<=prev+1e-8);prev=q.front;assert.deepEqual(q,markReveal(m,t,overload));}}
 for(const o of [false,true])for(let t=0;t<=89;t+=.125){const f=ruptureEffects(t,o);assert.deepEqual(f,ruptureEffects(t,o));for(const v of [f.mask,f.seam,f.eyeFade,f.faceRelease,f.globe.alpha,f.globe.travel])assert(v>=0&&v<=1);}
});
test('pintor real: proteção usa olhos rastreados, máscara precede globos, emenda sem mudança residual nos extremos',()=>{
 const old=globalThis.document,log=[];let modeCalls=[];const makeCtx=()=>({save(){},restore(){},setTransform(){},fillRect(){},drawImage(...args){log.push(['draw',args[0].tag]);},beginPath(){},moveTo(){},lineTo(){},closePath(){},clip(){},transform(){},translate(){},scale(){},createRadialGradient(){log.push(['glow',this.globalCompositeOperation]);return {addColorStop(){}};}});
 globalThis.document={createElement(){const c=makeCtx();return {tag:'buffer',getContext:()=>c};}};
 try{const painter=new ElementPainter({present(){log.push(['present']);return true;},release(){}});painter.mesh={mix(...args){modeCalls.push(args);return {tag:'mesh'};}};
 const d={meta,track,eyes,support,fields:{},marks:meta.marks.map(m=>({tag:m.name,width:320,height:733})),atlas:Array.from({length:5},()=>({tag:'bone'}))};
 // The painter reads the real fields by frame. Substitute correctly sized arrays;
 // geometry, timing and draw order are exercised, not WebGL pixels.
 const counts={1:570,5:460,2:243};for(const k of [1,5,2])d.fields[k]=new Uint8Array(counts[k]*135*240);
 d.fields['5-rupture']=d.fields[5];
 const vs={1:{tag:'overload'},5:{tag:'reserve'},2:{tag:'rupture'}},frames={1:123,5:221,2:112};
 for(const t of [0,29,43,68,73,74,81,89]){log.length=0;modeCalls=[];painter.rupture(d,vs,frames,1,t/RUPTURE_FRAMES);
 if(t===0||t===89){assert.equal(log.filter(x=>x[0]==='draw').at(-1)[1],t===0?'overload':'rupture');assert.equal(modeCalls.length,0);}
 else if(t<74){assert.equal(modeCalls.length,1);const args=modeCalls[0],fx=args.at(-1);assert.equal(args[7],1);assert.deepEqual(fx.headCenters,[...eyes[1][123][0].map((x,i)=>(x+eyes[1][123][1][i])/2),...eyes[5][221][0].map((x,i)=>(x+eyes[5][221][1][i])/2)]);assert.equal(fx.overloadFx[3],ruptureEffects(t,true).faceRelease);if(t===43){assert(log.findIndex(x=>x[1]==='bone')<log.findIndex(x=>x[0]==='glow'));assert(log.filter(x=>x[0]==='glow').every(x=>x[1]==='screen'));}}
 else if(t===74)assert.equal(modeCalls.length,0);else {assert.equal(modeCalls.length,1);assert.equal(modeCalls[0][7],2);}
 assert.equal(log.at(-1)[0],'present');}
 }finally{globalThis.document=old;}
});
