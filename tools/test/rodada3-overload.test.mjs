import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadShadow} from '../../src/systems/ElementPainter.js';
import {LOOP_FRAMES} from '../../src/systems/elementPhasePlan.js';
import {FIELD_SIZE} from '../../src/systems/ElementSilhouette.js';
const assets=new URL('../../public/assets/elements/',import.meta.url),read=n=>JSON.parse(readFileSync(new URL(n,assets)));
test('mapas separados de Sobrecarga preservam exatamente a geometria aprovada',()=>{
 const tr=read('rupture-tracks.json');for(const k of [1,3,5]){const d=read(`shadow-mesh-${k}.json`);assert.deepEqual(d.grid,tr.grid);assert.deepEqual(d.mesh,tr.mesh[k]);assert.equal(d.mesh.length,LOOP_FRAMES[k]);}
});
test('carga real da Sobrecarga solicita somente a família e a geometria necessárias',async()=>{
 const oldFetch=globalThis.fetch,oldImage=globalThis.Image,files=[],images=[];
 try{globalThis.fetch=async url=>{const n=String(url).split('/').at(-1);files.push(n);return new Response(readFileSync(new URL(n,assets)));};globalThis.Image=class{set src(s){images.push(s.split('/').at(-1))}async decode(){}};
 const d=await loadShadow(3,1);assert.deepEqual(Object.keys(d.track.mesh).sort(),['1','3']);assert.equal(d.fields[3].length,LOOP_FRAMES[3]*FIELD_SIZE);assert.equal(d.track.mesh[1].length,LOOP_FRAMES[1]);assert.deepEqual(images,['flames-normal.png']);assert(!files.includes('rupture-tracks.json'));assert(!files.includes('shadow-mesh-5.json'));
 const n=files.length;await loadShadow(5,1);assert.deepEqual(files.slice(n).sort(),['m5.json','shadow-mesh-5.json','silhouette-5.bin']);assert.deepEqual(images,['flames-normal.png']);
 const r=await loadShadow(6,7);assert.equal(r.track,null);assert.deepEqual(images,['flames-normal.png','flames-rupture.png']);assert(!files.includes('rupture-tracks.json'));
 }finally{globalThis.fetch=oldFetch;globalThis.Image=oldImage;}
});
