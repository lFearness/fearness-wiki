import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync,writeFileSync,rmSync,readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { assetRevision } from '../asset-revision.mjs';
import {retiredMedia} from '../retired-media.mjs';
import {existsSync} from 'node:fs';
import { priorityList } from '../../src/systems/PreloadQueue.js';
import desktop from '../../src/systems/data/media.desktop.js';
import mobile from '../../src/systems/data/media.mobile.js';
import { protectHtml,splitTerms } from '../../src/content/protectedTerms.js';
for(const [name,media] of [['desktop',desktop],['mobile',mobile]])test('prioridades '+name,()=>{
 const posters=media.mainBodies.map(b=>b.poster);assert.equal(media.bodyVideos.length,0);
 for(let i=0;i<media.mediaGroups.length;i++){const list=priorityList(media,i);assert.deepEqual(list.slice(0,posters.length),posters);assert.equal(new Set(list).size,list.length);for(const u of list){assert(!retiredMedia(u),u);assert(existsSync(new URL('../../public/'+u.split('?')[0],import.meta.url)),u);}assert(list.includes('assets/img/ciclo-fearness.webp'));assert(list.includes('assets/img/selo-rupture.webp?v=tone1'));assert(list.includes('assets/video/olhos-normal-sobrecarga.mp4?v=seek3'))}
});
test('revisão depende dos bytes e do worker',()=>{const d=mkdtempSync(join(tmpdir(),'fearness-'));try{writeFileSync(join(d,'a.mp4'),'one');const a=assetRevision(d,'worker');assert.equal(a,assetRevision(d,'worker'));writeFileSync(join(d,'a.mp4'),'two');assert.notEqual(a,assetRevision(d,'worker'));assert.notEqual(assetRevision(d,'worker'),assetRevision(d,'worker2'))}finally{rmSync(d,{recursive:true,force:true})}});
test('proteção sem alterar atributos ou texto',()=>{assert.deepEqual(splitTerms('A Forsaken Rupture de Fearness'),['A ','Forsaken Rupture',' de ','Fearness','']);const h=protectHtml('<b title="Fearness">Fearness</b>');assert.equal(h,'<b title="Fearness"><span translate="no" class="notranslate">Fearness</span></b>')});
const sw=readFileSync(new URL('../../public/sw.js',import.meta.url),'utf8');const scope='https://example.test/wiki/';
const context={self:{registration:{scope},addEventListener(){}},URL,Response,Headers,Date};runInNewContext(sw+'\nthis.api={mediaKey,cachedRange};',context);
test('chave única, escopo de GitHub Pages e exclusão do HTML',()=>{assert.equal(context.api.mediaKey(scope+'assets/video/a.mp4?v=1'),scope+'assets/video/a.mp4');assert.equal(context.api.mediaKey(scope+'assets/video/a.mp4?v=2'),scope+'assets/video/a.mp4');assert.equal(context.api.mediaKey('https://example.test/other/assets/a.mp4'),null);assert.equal(context.api.mediaKey(scope+'index.html'),null)});
test('respostas Range: 206 normal, sufixo, 416 inválido',async()=>{const r=()=>new Response('0123456789',{headers:{'Content-Type':'video/mp4'}});let p=await context.api.cachedRange(r(),'bytes=2-5');assert.equal(p.status,206);assert.equal(p.headers.get('Content-Range'),'bytes 2-5/10');assert.equal(await p.text(),'2345');p=await context.api.cachedRange(r(),'bytes=-3');assert.equal(await p.text(),'789');p=await context.api.cachedRange(r(),'bytes=10-15');assert.equal(p.status,416);assert.equal(await context.api.cachedRange(r(),'bytes=1-2,5-6'),null)});

import {stageFraming,frameBands,drawAlignedFrame} from '../../src/systems/stageFraming.js';
test('geometria comum, cobertura integral e simetria espacial dos reversos',()=>{
 for(const [a,b,n] of [[8,9,84],[10,11,180],[12,13,180],[14,15,198],[16,17,93],[18,19,93]])for(let i=0;i<n;i++){
  const x=stageFraming(a,i/60),y=stageFraming(b,(n-1-i)/60);for(const k of ['sx','sy','dx','dy'])assert(Math.abs(x[k]-y[k])<1e-9);
  const {xd,yd}=frameBands(x);for(const l of [xd,yd]){assert.equal(l[0],0);assert.equal(l[3],1);assert(l.every((z,j)=>j===0||z>l[j-1]));}
 }
 for(let i=0;i<8;i++){const calls=[];drawAlignedFrame({drawImage:(...x)=>calls.push(x)},{videoWidth:1440,videoHeight:2560},i,0,0,0,318,565);assert.deepEqual(stageFraming(i,0),{sx:1,sy:1,dx:0,dy:0});assert.equal(calls.length,1);assert.equal(calls.reduce((n,x)=>n+x[7]*x[8],0),318*565);}
});
