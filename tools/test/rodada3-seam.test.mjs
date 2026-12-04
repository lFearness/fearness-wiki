import {retiredMedia} from '../retired-media.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {meshVertices} from '../../src/systems/ElementMesh.js';
import {fieldFrame,FIELD_SIZE,loadSilhouette} from '../../src/systems/ElementSilhouette.js';
const root=new URL('../../',import.meta.url),read=n=>JSON.parse(readFileSync(new URL(n,root)));
const tr=read('public/assets/elements/rupture-tracks.json');
test('Rupture: malha de emenda com máscara completa, todos os pares mapeados, limites e extremos exatos',()=>{
 assert.equal(tr.seamMesh[2].length,243);let n=0;
 for(const [a,b] of [[5,2],[2,5]])for(let i=0;i<tr.maps[`${a}-${b}`].length;i++){
  const j=tr.maps[`${a}-${b}`][i],A=(a===2?tr.seamMesh[2]:tr.mesh[5])[i],B=(b===2?tr.seamMesh[2]:tr.mesh[5])[j];
  for(const p of [0,.25,.5,.75,1]){const v=meshVertices(tr.grid,A,B,p);for(let k=0;k<v.length;k+=18){const [x,y,,,,,x2,y2,,,,,x3,y3]=v.slice(k,k+18);assert((x2-x)*(y3-y)-(y2-y)*(x3-x)>0);}for(let k=0;k<v.length;k+=6){if(p===0)assert.deepEqual(v.slice(k,k+2),v.slice(k+2,k+4));if(p===1)assert.deepEqual(v.slice(k,k+2),v.slice(k+4,k+6));}}
  n++;
 }assert.equal(n,703);
});
test('campo composto inclui a máscara nos 460 quadros e confere com a versão revisada',async()=>{
 const raw=readFileSync(new URL('public/assets/elements/silhouette-5-rupture.bin',root)),m=read('docs/rodada3-silhueta-mascara.json');assert.equal(raw.length,m.bytes);assert.equal(createHash('sha256').update(raw).digest('hex'),m.sha256);const base=gunzipSync(readFileSync(new URL('public/assets/elements/silhouette-5.bin',root))),v=gunzipSync(raw);assert.equal(v.length,460*FIELD_SIZE);
 for(let i=0;i<460;i++){const a=fieldFrame(base,5,i),b=fieldFrame(v,5,i);let added=0;for(let j=0;j<42*135;j++)if(a[j]<128&&b[j]>=128)added++;assert(added>0,`quadro ${i}`);}
 const fetch=globalThis.fetch;try{globalThis.fetch=async()=>new Response(raw);assert.equal((await loadSilhouette('5-rupture')).length,v.length);}finally{globalThis.fetch=fetch;}
});
test('mídias aprovadas e campos da terceira rodada correspondem aos hashes acumulados',()=>{
 const files=read('docs/rodada3-fase2-integridade.json');for(const [n,m] of Object.entries(files)){if(retiredMedia(n))continue;const raw=readFileSync(new URL(n,root));assert.equal(raw.length,m.bytes,n);assert.equal(createHash('sha256').update(raw).digest('hex'),m.sha256,n);}
});
