// Teste de integração real no navegador. Inicie npm run dev antes de executar.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const base=(process.env.FEARNESS_URL||'http://localhost:5173').replace(/\/$/,'');
const browser=await chromium.launch({headless:process.env.HEADLESS!=='0'});
try {
 const page=await browser.newPage({viewport:{width:1200,height:1100}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'/modular-v15/corpo/index.html?quality=full');
 await page.waitForFunction(()=>window.modularBody&&window.siteEmbed,{},{timeout:45000});
 await page.evaluate(()=>{
  window.__bodySource=document.getElementById('source');window.__bodySrc=window.__bodySource.currentSrc;window.__seekCount=0;
  window.__bodySource.addEventListener('seeking',()=>window.__seekCount++);
  window.siteEmbed.configure({target:'normal',visible:true,motion:true,mobile:false,face:'hidden'});
 });
 await page.waitForFunction(()=>window.fearnessBodyDrawn&&window.modularBody.stats().sourceTime>0,{},{timeout:45000});
 const stats=()=>page.evaluate(()=>window.modularBody.stats());
 const first=await stats();assert.deepEqual([first.width,first.height],[1440,2560]);assert.deepEqual([first.sourceWidth,first.sourceHeight],[1440,2560]);
 const route=[['reserva',120],['normal',130],['reserva',500],['sobrecarga',200],['reserva',110],['sobrecarga',950],['reserva',500],['sem-selo',450],['reserva-sem-selo',500],['rupture',1800],['rupture-reserva',400],['rupture-sobrecarga',220],['rupture-reserva',100],['rupture-sobrecarga',900],['rupture-reserva',500],['rupture',500],['reserva',1800],['normal',700]];
 const samples=[];
 for(const [target,delay] of route){
  const r=await page.evaluate(t=>{const a=window.modularBody.stats();window.siteEmbed.configure({target:t});const b=window.modularBody.stats();return {target:t,a,b,sameSource:document.getElementById('source')===window.__bodySource&&window.__bodySource.currentSrc===window.__bodySrc};},target);
  assert(r.sameSource,'fonte corporal substituída');assert.deepEqual(r.a.controls,r.b.controls,'salto de controles ao solicitar '+target);
  await page.waitForTimeout(delay);samples.push(await stats());
 }
 await page.waitForFunction(()=>!window.modularBody.stats().active&&window.modularBody.stats().target==='normal',{},{timeout:10000});
 const last=await stats();assert(last.draws>first.draws);assert(last.uploads>first.uploads);assert(!last.sourcePaused);assert.equal(await page.evaluate(()=>window.__seekCount),0,'seek durante transformação');assert.deepEqual(errors,[]);
 console.log(JSON.stringify({first,last,samples,resultado:'continuidade de fonte e parâmetros verificada no navegador; observe FPS e reprodução para validar desempenho visual'},null,2));
}finally{await browser.close()}
