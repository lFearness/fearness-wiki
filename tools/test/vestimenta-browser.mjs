// Execute with npm run dev, then node tools/test/vestimenta-browser.mjs
import assert from 'node:assert/strict';import {chromium} from 'playwright';
const browser=await chromium.launch({headless:process.env.HEADLESS!=='0'});
try{for(const viewport of [{width:1440,height:900},{width:393,height:873}]){
 const page=await browser.newPage({viewport});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto((process.env.FEARNESS_URL||'http://localhost:5173')+'/#t0');
 const button=page.locator('.stage-coat-toggle:visible').first();await button.waitFor();
 await page.waitForFunction(()=>[...document.querySelectorAll('.stage-coat-toggle')].some(x=>x.getClientRects().length&&!x.disabled),{},{timeout:60000});
 const fig=page.locator('figure:has(.stage-coat-toggle):visible').first();
 const rect=async()=>({button:await button.boundingBox(),video:await fig.locator('.modular-frame').boundingBox()});
 const r=await rect();assert(r.button.x>=r.video.x&&r.button.y>=r.video.y,'control outside white frame');assert(r.button.x+r.button.width<=r.video.x+r.video.width+1,'control exceeds right edge');assert(r.button.y-r.video.y<=8,'control is not at top');assert(r.video.x+r.video.width-r.button.x-r.button.width<=8,'control is not at right');assert(r.button.width>=44&&r.button.height>=44,'touch target too small');assert.equal((await button.textContent()).trim(),'','visible text in icon control');assert.equal(await button.locator('svg').count(),1);
 const frame=await fig.locator('iframe.modular-iframe').elementHandle();const inner=await frame.contentFrame();
 await inner.waitForFunction(()=>window.modularBody&&window.fearnessBodyDrawn);await inner.evaluate(()=>{window.__coatSource=document.getElementById('source');window.__coatSeeks=0;window.__coatSource.addEventListener('seeking',()=>window.__coatSeeks++);});
 await button.click();await inner.waitForFunction(()=>modularBody.stats().coatProgress===1,{},{timeout:10000});assert.equal(await button.getAttribute('aria-pressed'),'true');
 await button.click();await page.waitForTimeout(80);await button.click();await inner.waitForFunction(()=>modularBody.stats().coatProgress===1,{},{timeout:10000});
 await button.click();await inner.waitForFunction(()=>modularBody.stats().coatProgress===0,{},{timeout:10000});assert.equal(await button.getAttribute('aria-pressed'),'false');
 assert(await inner.evaluate(()=>document.getElementById('source')===window.__coatSource));assert.equal(await inner.evaluate(()=>window.__coatSeeks),0);assert.deepEqual(errors,[]);
 console.log('OK',viewport,await inner.evaluate(()=>modularBody.stats()));await page.close();
}}finally{await browser.close();}
