const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
for(const fam of ['olhos','mascara','selo']){
 const p=await b.newPage({viewport:{width:700,height:500}});const logs=[];p.on('console',m=>{if(['warning','error'].includes(m.type()))logs.push(m.text())});p.on('pageerror',e=>logs.push('PAGEERROR '+e.message));
 await p.goto('http://localhost:8123/harness/im.html?f='+fam);await p.waitForTimeout(1500);
 const st=()=>p.evaluate(()=>({tgt:ctl.target,set:ctl.settled,busy:document.getElementById('root').hasAttribute('aria-busy'),src:document.getElementById('im').getAttribute('src'),vis:[...document.querySelectorAll('#fr video')].filter(v=>v.style.opacity==='1').length,vids:document.querySelectorAll('#fr video').length,ev:events.slice(-6).join(' ')}));
 const settle=async(max=12000)=>{const t0=Date.now();while(Date.now()-t0<max){const s=await st();if(!s.busy&&s.set===s.tgt)return s;await p.waitForTimeout(100)}return st()};
 let last=0;const R=n=>{last=n;return p.evaluate(n=>ctl.request(n),n)};
 const run=async(name,fn)=>{const t0=Date.now();await fn();const s=await settle();await p.waitForTimeout(250);const s2=await st();
  const img=await p.evaluate(()=>imgs);const fails=await p.evaluate(()=>events.filter(e=>e[0]==='F').length);const ok=s.tgt===last&&s.set===last&&!s.busy&&s2.src===img[last]&&s2.vis===0&&fails===0;
  console.log((ok?'OK  ':'FALHA'),fam.padEnd(8),name.padEnd(38),'pedido',last,'alvo',s.tgt,'falhas',fails,'img correta',s2.src===img[s.tgt],'vídeos visíveis',s2.vis,'no DOM',s2.vids,`(${Date.now()-t0}ms)`)};
 await p.waitForTimeout(500);await run('0→1',()=>R(1));await run('1→2',()=>R(2));await run('2→1 (vazamento)',()=>R(1));await run('1→0',()=>R(0));
 await run('0→2 (clipe direto)',()=>R(2));await run('2→0 (clipe direto inverso)',()=>R(0));
 await run('0→1, inversão a 300ms →0',async()=>{await R(1);await p.waitForTimeout(300);await R(0)});
 await run('1→2, inversão a 350ms →1',async()=>{await R(1);await settle();await R(2);await p.waitForTimeout(350);await R(1)});
 await run('0→2 e a 400ms →1 (meio)',async()=>{await R(0);await settle();await R(2);await p.waitForTimeout(400);await R(1)});
 await run('rajada 1,2,1,0,2,0,1 a cada 130ms',async()=>{for(const n of [1,2,1,0,2,0,1]){await R(n);await p.waitForTimeout(130)}});
 console.log(fam,'avisos/erros:',logs.length?logs.join(' | ').slice(0,300):'nenhum');await p.close()}
await b.close()})()
