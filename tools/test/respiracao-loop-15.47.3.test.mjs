import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {correctedBreath,makeModel,makeClocks} from '../../public/modular-v15/corpo/modulacao.mjs';
import {motionProfile} from '../../public/modular-v15/corpo/motor-fase9.mjs';
import {stateNames,stableControls} from '../../public/modular-v15/corpo/coreografia-fase8.mjs';
const dir=new URL('../../public/modular-v15/corpo/dados/',import.meta.url);
const read=p=>readFileSync(new URL(p,dir));
const floats=b=>new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
const meta=JSON.parse(read('modulacao.json'));
const raw=floats(read('modulacao-respiracao.f32'));
const original=raw.slice(0,meta.frames),n=original.length;
const corrected=correctedBreath(original);
const speed=a=>Math.max(...a.map((v,i)=>Math.abs(a[(i+1)%n]-v)));
test('respiração completa na emenda sem aumentar a velocidade máxima',()=>{
 assert.equal(n,1196);assert.ok(Math.abs(corrected[3]+1.38)<1e-6);
 assert.ok(corrected[2]>corrected[3]&&corrected[4]>corrected[3]);
 assert.ok(speed(corrected)<=speed(original)+1e-6);
 assert.ok(Math.abs(corrected[0]-corrected[n-1])<.012);
 assert.ok(Math.min(...corrected)>=Math.min(...original)-1e-6);
});
test('dados originais e demais ciclos preservados',()=>{
 assert.deepEqual(original,raw.slice(0,n));
 for(let i=133;i<=n-127;i++)assert.equal(corrected[i],original[i]);
 assert.deepEqual(correctedBreath(new Float32Array([1,2,3])),new Float32Array([1,2,3]));
});
test('modelo mantém fonte original e altera apenas componente respiratório',()=>{
 const residual=floats(gunzipSync(read('modulacao-residuos.f32.gz')));
 const model=makeModel(meta,raw,residual);
 assert.deepEqual(model.signal,original);
 for(const i of [0,3,100,200,600,n-1]){
   const d=model.delta(i,[i,i,i],[1,1,1]);
   for(let j=0;j<model.k;j++)assert.ok(Math.abs(d[j]-model.field[j]*(corrected[i]-original[i]))<1e-5);
 }
});
test('oito estados preservam cadência e continuidade dos relógios',()=>{
 for(const name of stateNames){
  const c=makeClocks(n,60);c.sync(n-20);motionProfile(stableControls(name)).forEach(([r,a],g)=>c.set(g,r,a));
  let i=n-20;
  for(let k=0;k<400;k++){
   const old=c.phases.slice();i=(i+1)%n;c.advance(i);c.smoothAmps(1/60);
   for(let g=0;g<3;g++){
    const step=(c.phases[g]-old[g]+n)%n;assert.ok(step>=.74&&step<=1.51);
    if(g>0)assert.ok(Math.abs(step-1)<1e-7);
   }
  }
 }
});
