const {chromium}=require('playwright');const sharp=require('sharp');
const diff=async(a,b,clip)=>{const A=await sharp(a).extract(clip).removeAlpha().raw().toBuffer({resolveWithObject:true}),B=await sharp(b).extract(clip).removeAlpha().raw().toBuffer();let bad=0,sum=0;const n=A.data.length/3;for(let i=0;i<n;i++){const d=Math.max(Math.abs(A.data[i*3]-B[i*3]),Math.abs(A.data[i*3+1]-B[i*3+1]),Math.abs(A.data[i*3+2]-B[i*3+2]));sum+=d;if(d>24)bad++}return{pctDiferente:+(100*bad/n).toFixed(2),mediaAbs:+(sum/n).toFixed(2)}};
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
const mk=async(url)=>{const p=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});await p.goto(url);await p.waitForTimeout(3500);return{p,errs}};
const L=await mk('http://localhost:8123/index.html'),R=await mk('http://localhost:8123/rx.html');
const clip={left:760,top:0,width:1160,height:1080};
const shot=async(n)=>[await L.p.screenshot(),await R.p.screenshot()];
let [a,c]=await shot();console.log('aba 0 repouso',JSON.stringify(await diff(a,c,clip)));
await Promise.all([L.p.click('#q0 .q:nth-child(2)'),R.p.click('#q0 .q:nth-child(2)')]);await L.p.waitForTimeout(1200);
[a,c]=await shot();console.log('aba 0 quadrante II aberto',JSON.stringify(await diff(a,c,clip)));
await Promise.all([L.p.click('#tab1'),R.p.click('#tab1')]);await L.p.waitForTimeout(1500);
[a,c]=await shot();console.log('aba Poder (sem ilhas 3b)',JSON.stringify(await diff(a,c,clip)));
await Promise.all([L.p.click('#q1 .q:nth-child(4)'),R.p.click('#q1 .q:nth-child(4)')]);await L.p.waitForTimeout(1200);
[a,c]=await shot();console.log('Poder: Dissipação aberta',JSON.stringify(await diff(a,c,clip)));
await sharp(a).toFile('/tmp/leg_poder.png');await sharp(c).toFile('/tmp/rx_poder.png');
const info=p=>p.evaluate(()=>({nav:[...document.querySelectorAll('#nav button')].map(b=>b.className+'|'+b.getAttribute('aria-selected')).join(','),body:document.body.dataset.t+'/'+document.body.dataset.st+'/'+document.body.dataset.fx,stage:document.querySelector('#stagefig').dataset.st,cap:document.querySelector('#stcap').textContent,canvas:!!document.querySelector('canvas.stage-hq.painted'),vis:[...document.querySelectorAll('video.sv')].map(v=>v.style.opacity||'-').join('')}));
console.log('legado',JSON.stringify(await info(L.p)));console.log('react ',JSON.stringify(await info(R.p)));
console.log('erros legado:',L.errs.join('|')||'nenhum');console.log('erros react:',R.errs.join('|').slice(0,400)||'nenhum');
await b.close()})()
