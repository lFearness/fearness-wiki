import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../../index.html',import.meta.url),'utf8');
const code=source.match(/<script>\s*([\s\S]*?)<\/script>/)[1];
function run({mobile=true,ui=150,stage=200,hasStage=true,reduced=false,error=null}={}){
 let now=0,id=0,shown=null,closed=null;const motions=[],spinnerMotions=[],timers=new Map(),events=new Map(),docEvents=new Map();
 const rect=(y,w)=>({top:y,bottom:y+40,left:40,width:w,height:40});
 const node=(y,w)=>({dataset:{},getBoundingClientRect:()=>rect(y,w),animate:(frames,options)=>motions.push({at:now,frames,options})});
 const title=node(300,200),sub=node(345,150),target=node(10,180),targetSub=node(50,140),back=node(0,390),stageNode={dataset:{modularReady:'false'}};
 const spinner={animate:(frames,options)=>spinnerMotions.push({at:now,frames,options})};
 const html={dataset:{}},splash={animate(){},setAttribute(k,v){if(k==='data-visible')shown=now},remove(){closed??=now}};
 const root={querySelector(q){if(ui===null||now<ui)return null;if(q==='section.on [data-modular-ready]')return hasStage?stageNode:null;if(q.includes('startup-title'))return target;if(q.includes('startup-subtitle'))return targetSub;return null}};
 const doc={documentElement:html,getElementById:key=>({root,startup:splash,'startup-title':title,'startup-subtitle':sub,'startup-backdrop':back,'startup-spinner':spinner,'startup-style':{remove(){}}}[key]),addEventListener:(k,f)=>docEvents.set(k,f),removeEventListener:k=>docEvents.delete(k)};
 const schedule=(fn,ms)=>{timers.set(++id,{fn,at:now+ms});return id};
 const ctx={document:doc,window:{addEventListener:(k,f)=>events.set(k,f)},Image:class{},performance:{now:()=>now},setTimeout:schedule,clearTimeout:k=>timers.delete(k),innerHeight:844,matchMedia:q=>({matches:q.includes('reduced-motion')?reduced:!mobile})};
 runInNewContext(code,ctx);
 if(ui!==null)schedule(()=>{html.dataset.layout=mobile?'mobile':'desktop';events.get('fearness:startup-ready')()},ui);
 if(stage!==null)schedule(()=>{stageNode.dataset.modularReady='true';docEvents.get('fearness:stage-ready')?.()},stage);
 if(error!==null)schedule(()=>events.get('fearness:startup-error')(),error);
 while(timers.size){const [k,x]=[...timers].sort((a,b)=>a[1].at-b[1].at)[0];timers.delete(k);now=x.at;x.fn()}
 return {shown,closed,motions,spinnerMotions,html};
}
test('mobile rápido entra diretamente sem marca de carregamento',()=>{const r=run();assert.equal(r.shown,null);assert.equal(r.closed,200)});
test('primeiro quadro já pronto antes da interface também libera imediatamente',()=>{const r=run({ui:220,stage:100});assert.equal(r.closed,220);assert.equal(r.shown,null)});
test('mobile aguarda quadro inicial e faz subida de 1200ms quando há tempo',()=>{const r=run({stage:2000});assert.equal(r.shown,400);assert.equal(r.closed,3200);assert.equal(r.motions[0].options.duration,1200);assert.match(r.motions[0].frames[1].transform,/translate\(/)});
test('mobile lento libera no máximo em 5s incluindo a subida',()=>{for(const stage of [3900,10000,null]){const r=run({stage});assert.equal(r.closed,5000);assert.equal(r.motions[0].at,3800);assert.equal(r.motions[0].options.duration,1200);assert.equal(r.html.dataset.startup,undefined)}});
test('interface que chega tarde encurta a subida ao orçamento disponível',()=>{const r=run({ui:4500,stage:null});assert.equal(r.closed,5000);assert.equal(r.motions[0].options.duration,500)});
test('interface indisponível não mantém splash preso',()=>{const r=run({ui:null,stage:null});assert.equal(r.closed,5000);assert.equal(r.motions.length,0)});
test('sem corpo na aba inicial não aguarda renderizador',()=>{const r=run({ui:300,stage:null,hasStage:false});assert.equal(r.closed,300);assert.equal(r.shown,null)});
test('redução de movimento respeita prazo sem animar',()=>{const r=run({stage:null,reduced:true});assert.equal(r.closed,3800);assert.equal(r.motions.length,0)});
test('desktop conserva atraso de 1200ms e suaviza dissolução para 1200ms',()=>{let r=run({mobile:false,ui:200,stage:null});assert.equal(r.closed,200);assert.equal(r.shown,null);r=run({mobile:false,ui:1400,stage:null});assert.equal(r.shown,1200);assert.equal(r.closed,3180);assert.equal(r.motions[0].options.duration,1200)});
test('limite em todos os instantes de chegada de interface e corpo',()=>{for(const ui of [0,100,399,400,401,1179,1180,2500,3799,3800,3801,4999,5000,5001,null])for(const stage of [0,300,400,800,1180,2000,3799,3800,5000,6000,null]){const r=run({ui,stage});assert(r.closed!==null&&r.closed<=5000,`ui=${ui} stage=${stage}`)}});

test('indicador circular só aparece quando a marca é exibida, e some no início da saída',()=>{
 assert.match(source,/#startup-spinner\{[^}]*visibility:hidden/);
 assert.match(source,/#startup\[data-visible\] #startup-spinner\{visibility:visible\}/);
 assert.match(source,/#startup\[data-visible\] #startup-spinner::before\{animation:startup-spin \.95s linear infinite\}/);
 assert.match(source,/id="startup-spinner" role="status" aria-label="Carregando"/);
 for(const mobile of [true,false]){
  const quick=run({mobile});assert.equal(quick.shown,null);assert.equal(quick.spinnerMotions.length,0);
  const slow=run({mobile,ui:1600,stage:2100});assert(slow.shown!==null);assert.equal(slow.spinnerMotions.length,1);assert.equal(slow.spinnerMotions[0].at,slow.motions[0].at);assert.equal(slow.spinnerMotions[0].options.duration,260);assert.equal(slow.spinnerMotions[0].frames[1].opacity,0);
 }
});
test('indicador respeita redução de movimento e não estende o prazo de saída',()=>{
 assert.match(source,/@media\(prefers-reduced-motion:reduce\)\{#startup\[data-visible\] #startup-spinner::before\{animation:none\}\}/);
 const reduced=run({stage:null,reduced:true});assert.equal(reduced.spinnerMotions.length,0);
 const late=run({ui:4900,stage:null});assert.equal(late.closed,5000);assert.equal(late.spinnerMotions[0].options.duration,100);
});

test('desktop dissolve título, subtítulo e fundo em sincronia sem deslocamento',()=>{
 const r=run({mobile:false,ui:2000,stage:null});
 assert.equal(r.motions.length,3);
 for(const m of r.motions){assert.equal(m.at,2000);assert.equal(m.options.duration,1200);assert.equal(m.options.easing,'cubic-bezier(.42,0,.2,1)');assert.equal(m.frames[0].opacity,1);assert.equal(m.frames[1].opacity,0)}
 for(const m of r.motions.slice(0,2)){assert.equal(m.frames[1].transform,'none')}
 assert.equal(r.closed,3200);
});
