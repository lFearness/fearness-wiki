const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
const mk=async(url)=>{const p=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/ERR_NAME_NOT_RESOLVED/.test(m.text()))errs.push(m.text())});await p.goto(url);await p.waitForTimeout(3000);return{p,errs}};
const L=await mk('http://localhost:8123/index.html'),R=await mk('http://localhost:8123/rx.html');
const snap=p=>p.evaluate(()=>{const g=s=>document.querySelector(s);const t=s=>g(s)?.textContent?.trim()||null;
 const eye=id=>{const e=g('#'+id);return e?{n:e.querySelector('.en')?.textContent,t:e.querySelector('.et')?.textContent?.slice(0,40),prev:e.querySelector('.ep').disabled,next:e.querySelector('.nx').disabled,src:(e.querySelector('.ei').getAttribute('src')||'').split('/').pop(),hint:e.querySelector('.eh')?!e.querySelector('.eh').hidden:null,busy:e.hasAttribute('aria-busy')}:null};
 return{st:g('#stagefig').dataset.st,cap:t('#stcap'),fx:document.body.dataset.fx,tab:document.body.dataset.t,face:[...document.querySelectorAll('.badge img')].map(i=>i.style.opacity||'-').join(''),
 eyeP:eye('eyeP'),eyeR:eye('eyeR'),
 seal:{cap:t('.selo figcaption'),src:(g('.selo img')?.getAttribute('src')||'').split('/').pop(),t1:g('#t1').getAttribute('aria-pressed'),t2:g('#t2').getAttribute('aria-pressed'),c:['#c1','#c2','#c3'].map(s=>g(s).className).join(','),tgs:t('#tgs'),go:g('#tgs').classList.contains('go'),sst:[...document.querySelectorAll('#sst b')].map(b=>b.textContent).join('|')},
 cycle:{on:[...document.querySelectorAll('#cyc .nd')].findIndex(n=>n.classList.contains('on')),ctxt:t('#ctxt')?.slice(0,30),bar:t('#b1 .bs'),auto:t('#auto')},
 bars:['#b2','#b3','#end-bar-0','#end-bar-1','#end-bar-2'].map(s=>g(s)?.className||'∅').join(','),
 endq:!!g('#q3 .q:last-child.end-quad')}});
const step=async(name,fn,wait=3600)=>{await Promise.all([fn(L.p),fn(R.p)]);await L.p.waitForTimeout(wait);const a=await snap(L.p),c=await snap(R.p);
 const ja=JSON.stringify(a),jc=JSON.stringify(c);
 if(ja===jc)console.log('IGUAL    ',name);else{console.log('DIFERENTE',name);const A=JSON.parse(ja),C=JSON.parse(jc);const walk=(x,y,pth)=>{if(typeof x==='object'&&x){for(const k of Object.keys(x))walk(x[k],y?.[k],pth+'.'+k)}else if(x!==y)console.log('    ',pth,'legado=',JSON.stringify(x),'react=',JSON.stringify(y))};walk(A,C,'')}};
await step('inicial',async()=>{},100);
await step('aba Poder',p=>p.click('#tab1'),2500);
await step('ciclo: etapa 3',p=>p.click('#cyc .nd:nth-of-type(3)'),500);
await step('olhos →Reserva',p=>p.click('#eyeP .nx'),3500);
await step('olhos →Sobrecarga',p=>p.click('#eyeP .nx'),4500);
await step('olhos ←Reserva (vazamento)',p=>p.click('#eyeP .ep'),4500);
await step('olhos ←Normal',p=>p.click('#eyeP .ep'),4000);
await step('aba Transformação',p=>p.click('#tab2'),2500);
await step('selos removidos',p=>p.click('#t1'),3500);
await step('+ excedente (Rupture)',p=>p.click('#t2'),5500);
await step('máscara →Reserva',p=>p.click('#eyeR .nx'),3500);
await step('remove excedente',p=>p.click('#t2'),5500);
await step('recoloca selos',p=>p.click('#t1'),3500);
await step('só excedente',p=>p.click('#t2'),4500);
await step('volta aba Personagem',p=>p.click('#tab0'),2500);
console.log('erros legado:',L.errs.join('|')||'nenhum');console.log('erros react:',R.errs.join('|').slice(0,500)||'nenhum');
await b.close()})()
