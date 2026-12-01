import {test} from 'node:test';
import assert from 'node:assert/strict';
import {playbackHealth,boundedPlay} from '../../src/systems/playbackHealth.js';
import {readFileSync} from 'node:fs';
const systems=new URL('../../src/systems/',import.meta.url);
const code=readFileSync(new URL('StageController.js',systems),'utf8').replace(/import (\w+) from '(\.\/[^']+\.json)';/g,(_,n,p)=>`const ${n}=${readFileSync(new URL(p,systems),'utf8')};`).replace(/from '(\.\/[^']+\.js)'/g,(_,p)=>`from '${new URL(p,systems).href}'`);
const {StageController}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));

const video=()=>({currentTime:0,paused:false,ended:false,seeking:false,error:null});
test('longa reprodução normal, inclusive volta do loop, nunca dispara recuperação',()=>{const h=playbackHealth(),v=video();for(let t=0;t<3600000;t+=1000){v.currentTime=(t/1000)%4.05;assert.equal(h.check(v,t),null);}});
test('decoder congelado sem pause: tenta reprodução e só depois recarrega',()=>{const h=playbackHealth(),v=video();assert.equal(h.check(v,0),null);assert.equal(h.check(v,2000),null);assert.equal(h.check(v,3000),'play');assert.equal(h.check(v,5000),null);assert.equal(h.check(v,8000),'reload');v.currentTime=1;assert.equal(h.check(v,9000),null);v.currentTime=.01;assert.equal(h.check(v,10000),null);});
test('aba oculta, troca de vídeo, busca legítima e retorno não causam falso congelamento',()=>{const h=playbackHealth(),v=video();h.check(v,0);assert.equal(h.check(v,20000,false),null);assert.equal(h.check(v,50000),null);v.seeking=true;assert.equal(h.check(v,53000),null);v.seeking=false;v.currentTime=.5;assert.equal(h.check(v,54000),null);assert.equal(h.check(video(),90000),null);});
test('promessa de play que nunca termina não bloqueia para sempre',async()=>{await assert.rejects(boundedPlay({play:()=>new Promise(()=>{})},10),/sem resposta/);assert.equal(await boundedPlay({play:async()=>42},20),42);});
test('controlador tenta novamente a entrega pendente após esgotar tentativas rápidas',()=>{const old=globalThis.document;globalThis.document={hidden:false};try{let tries=0;const c={motion:()=>true,health:playbackHealth(),elements:{pending:true},recoveryRetries:2,lastRecoveryPoll:0,drive(){tries++}};StageController.prototype.checkHealth.call(c,6000);assert.equal(tries,1);assert.equal(c.recoveryRetries,0);StageController.prototype.checkHealth.call(c,7000);assert.equal(tries,1);c.working=true;StageController.prototype.checkHealth.call(c,20000);assert.equal(tries,1);}finally{globalThis.document=old;}});
test('controlador recupera vídeo congelado sem mudar estado nem buscar o início',async()=>{
 const old=globalThis.document;globalThis.document={hidden:false};try{
  const v={...video(),currentTime:2.1,readyState:4,hasAttribute:()=>true,pause(){this.paused=true}};let plays=0,reloads=0,seeks=0;
  const c={health:playbackHealth(),current:2,target:2,v:[null,null,v],urls:[null,null,'rupture'],motion:()=>true,clearSource(){reloads++},ready:async()=>{},seek:async()=>{seeks++},play:async()=>{plays++;v.paused=false;},scheduleWarm(){},loopTime:(k,t)=>t};
  const tick=t=>StageController.prototype.checkHealth.call(c,t);tick(0);tick(3000);await c.healthJob;await new Promise(r=>setImmediate(r));assert.equal(plays,1);assert.equal(reloads,0);assert.equal(seeks,0);assert.equal(v.currentTime,2.1);assert.equal(c.current,2);
  tick(8000);await c.healthJob;await new Promise(r=>setImmediate(r));assert.equal(reloads,1);assert.equal(seeks,1);assert.equal(c.current,2);assert.equal(plays,2);
 }finally{globalThis.document=old;}
});
