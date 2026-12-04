import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {LOOP_FRAMES} from '../../src/systems/elementPhasePlan.js';
import {retiredMedia} from '../retired-media.mjs';
import desktop from '../../src/systems/data/media.desktop.js';
import mobile from '../../src/systems/data/media.mobile.js';
const root=new URL('../../',import.meta.url);
const manifest=JSON.parse(readFileSync(new URL('docs/integridade-fase6.json',root),'utf8'));
test('mídias remanescentes do pacote pós-V9 preservam os hashes históricos',()=>{
 assert.equal(manifest.changedVideos,42);assert.equal(manifest.changedImages,12);assert.equal(Object.keys(manifest.files).length,75);
 for(const [name,{bytes,sha256}] of Object.entries(manifest.files)){
  if(retiredMedia(name))continue;
  const f=new URL(name,root);assert.equal(statSync(f).size,bytes,`${name}: tamanho divergente`);
  assert.equal(createHash('sha256').update(readFileSync(f)).digest('hex'),sha256,`${name}: arquivo não corresponde aos mapas calibrados`);
 }
});
test('manifesto histórico dos oito rastreamentos preservado, loops antigos desconectados',()=>{
 assert.equal(manifest.loops.length,8);assert.equal(desktop.bodyVideos.length,0);
 for(const [i,v] of manifest.loops.entries()){assert.equal(v.frames,LOOP_FRAMES[i]);assert.deepEqual([v.width,v.height,v.fps],[1440,2560,60]);}
});
test('dimensões de repouso concordam nos manifestos desktop e mobile',()=>{
 for(const d of [desktop,mobile])for(const [path,size] of Object.entries(d.imageSizes)){
  const name=path.split('/').at(-1).split('?')[0];
  if(/^(olhos|mascara)-(normal|reserva|sobrecarga)\.webp$/.test(name))assert.deepEqual(size,[1124,840],name);
  if(/^selo(-removido|-rupture)?\.webp$/.test(name))assert.deepEqual(size,[660,720],name);
 }
});
