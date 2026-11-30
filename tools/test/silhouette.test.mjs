import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {FIELD_WIDTH,FIELD_HEIGHT,FIELD_SIZE,fieldFrame,identityGrid,identityOffsets,loadSilhouette} from '../../src/systems/ElementSilhouette.js';
import {LOOP_FRAMES} from '../../src/systems/elementPhasePlan.js';
import {meshVertices} from '../../src/systems/ElementMesh.js';
const root=new URL('../../',import.meta.url),manifest=JSON.parse(readFileSync(new URL('docs/silhuetas-rodada2.json',root)));
test('campos assinados: integridade e correspondência com os 2955 quadros',()=>{
 let total=0;for(const [name,m] of Object.entries(manifest)){const k=Number(name.match(/-(\d+)\.bin$/)[1]),raw=readFileSync(new URL(name,root));assert.equal(raw.length,m.bytes);assert.equal(createHash('sha256').update(raw).digest('hex'),m.sha256);const bytes=gunzipSync(raw);assert.equal(bytes.length,LOOP_FRAMES[k]*FIELD_SIZE);for(let i=0;i<LOOP_FRAMES[k];i++){const f=fieldFrame(bytes,k,i);assert.equal(f.length,FIELD_WIDTH*FIELD_HEIGHT);assert.equal(f[0],0);assert(f.includes(255));total++;}}
 assert.equal(total,2955);
});
test('campos não aceitam quadros de outro ciclo ou índices inválidos',()=>{const a=new Uint8Array(LOOP_FRAMES[2]*FIELD_SIZE);assert.throws(()=>fieldFrame(a,2,-1));assert.throws(()=>fieldFrame(a,2,243));assert.throws(()=>fieldFrame(a,5,0));assert.equal(fieldFrame(a,2,242).byteOffset,242*FIELD_SIZE);});
test('descompressão e reutilização da mesma promessa de pré-carregamento',async()=>{const old=globalThis.fetch;let calls=0;try{globalThis.fetch=async()=>{calls++;return new Response(readFileSync(new URL('public/assets/elements/silhouette-2.bin',root)));};const a=loadSilhouette(2),b=loadSilhouette(2);assert.equal(a,b);assert.equal((await a).length,243*FIELD_SIZE);assert.equal(calls,1);}finally{globalThis.fetch=old;}});
test('estados Rupture sincronizados preservam a geometria e os extremos',()=>{for(const p of [0,.2,.5,.8,1]){const v=meshVertices(identityGrid,identityOffsets,identityOffsets,p);for(let i=0;i<v.length;i+=6){assert.equal(v[i],v[i+2]);assert.equal(v[i],v[i+4]);assert.equal(v[i+1],v[i+3]);assert.equal(v[i+1],v[i+5]);}}});
