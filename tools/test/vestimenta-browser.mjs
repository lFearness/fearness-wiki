// Execute com npm run dev e node tools/test/vestimenta-browser.mjs
import assert from 'node:assert/strict';import {chromium} from 'playwright';
const browser=await chromium.launch({headless:process.env.HEADLESS!=='0'});
try{for(const viewport of [{width:1440,height:900},{width:393,height:873}]){
 const page=await browser.newPage({viewport});const errors=[],removed=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/vestimenta-v9|vestimenta-controle|sem-sobretudo/.test(r.url()))removed.push(r.url())});
 await page.goto((process.env.FEARNESS_URL||'http://localhost:5173')+'/#t0');
 const fig=page.locator('figure:has(.modular-iframe):visible').first();await fig.waitFor();
 await fig.locator('iframe.modular-iframe.ready').waitFor({timeout:60000});assert.equal(await page.locator('.stage-coat-toggle').count(),0);
 const inner=await (await fig.locator('iframe.modular-iframe').elementHandle()).contentFrame();await inner.waitForFunction(()=>window.modularBody&&window.fearnessBodyDrawn);
 assert(!('coatProgress' in await inner.evaluate(()=>modularBody.stats())));assert.deepEqual(removed,[]);assert.deepEqual(errors,[]);console.log('OK',viewport);await page.close();
}}finally{await browser.close();}
