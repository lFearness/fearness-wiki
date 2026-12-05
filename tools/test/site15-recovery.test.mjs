import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {openScrollTarget,scrollEase} from '../../src/systems/QuadrantScroll.js';
const root=new URL('../../',import.meta.url),read=n=>readFileSync(new URL(n,root),'utf8');
test('preferência antiga de movimento não desativa demonstrações novas; redução do SO preserva efeitos funcionais',async()=>{
 global.window={matchMedia:()=>({matches:true})};global.localStorage={getItem:key=>key==='fearness.preferences.v1'?'{"motion":false}':null};
 try{const p=await import('../../src/systems/preferences.js?test-recovery');assert.equal(p.motionAllowed(),true);assert.equal(p.getPreferences().motion,true);}finally{delete global.window;delete global.localStorage;}
});
test('rolagem proporcional: painel curto avança só o necessário e longo conserva cabeçalho',()=>{
 const base={top:500,viewport:900,current:1000};
 assert.equal(openScrollTarget({...base,bottom:800}),1000);
 assert.equal(openScrollTarget({...base,bottom:950}),1074);
 assert.equal(openScrollTarget({...base,bottom:1080}),1204);
 assert.equal(openScrollTarget({...base,bottom:2000}),1416);
 assert.equal(scrollEase(0),0);assert.equal(scrollEase(1),1);assert(scrollEase(.5)>0&&scrollEase(.5)<1);
});
test('splash desktop independe do quadro WebGL; visita rápida não exibe e lenta exibe',()=>{
 const code=read('index.html').match(/<script>\s*([\s\S]*?)<\/script>/)[1];
 for(const duration of [200,1400,2000]){
  let now=0,shown=0,removed=0,id=0;const timers=new Map(),events=new Map(),motions=[];
  const target={animate(frames,options){motions.push({frames,options})}};
  const splash={animate(){},setAttribute(key){if(key==='data-visible')shown++},remove(){removed++}};
  const html={dataset:{layout:'desktop'}};
  const root={querySelector(q){assert.notEqual(q,'section.on [data-modular-ready]','desktop não deve esperar o WebGL');return target}};
  const nodes={root,startup:splash,'startup-title':target,'startup-subtitle':target,'startup-backdrop':target,'startup-spinner':{animate(){}},'startup-style':{remove(){}}};
  const ctx={document:{documentElement:html,getElementById:key=>nodes[key]},window:{addEventListener:(key,fn)=>events.set(key,fn)},Image:class{},performance:{now:()=>now},setTimeout:(fn,ms)=>{timers.set(++id,{fn,at:now+ms});return id},clearTimeout:id=>timers.delete(id),matchMedia:q=>({matches:!q.includes('reduced-motion')})};
  const advance=to=>{for(;;){const hit=[...timers].filter(([,x])=>x.at<=to).sort((a,b)=>a[1].at-b[1].at)[0];if(!hit)break;now=hit[1].at;timers.delete(hit[0]);hit[1].fn();}now=to};
  runInNewContext(code,ctx);advance(duration);events.get('fearness:startup-ready')();advance(4000);assert.equal(shown,duration>1200?1:0);assert.equal(removed,1);
  assert.equal(motions.length,duration>1200?3:0);for(const m of motions){assert.equal(m.options.duration,1200);assert.equal(m.frames[1].opacity,0);}
 }
});
test('recuperação dos quadros e abertura de todos os grupos estão conectadas aos controladores',()=>{
 const b=read('public/modular-v15/corpo/v6/app.mjs'),embed=read('public/modular-v15/corpo/v6/site-embed.mjs'),stage=read('src/components/ModularStage.jsx'),f=read('public/modular-v15/rosto/renderizador-integrado.mjs'),q=read('src/systems/QuadrantGroup.js');
 assert.match(b,/if\(!raf\)raf=requestAnimationFrame\(tick\)/);assert.match(b,/if\(!config.visible\|\|document.hidden\)return;render\(running\(\)\?dt:0\);if\(running\(\)\)wake\(\)/);assert.match(b,/document.addEventListener\('visibilitychange',[\s\S]*?if\(running\(\)\)wake\(\)/);assert.match(embed,/webglcontextlost[\s\S]*?siteEmbed.fail/);assert.match(stage,/retries.current<2/);assert.match(stage,/setInterval\(send,500\)/);assert.match(stage,/setStaticFallback\(true\)/);assert.match(f,/performance\.now\(\)-decodedAt<100/);assert.match(q,/detail:rec\?\.b===b\?rec\.panel:b\.querySelector/);assert.match(q,/record:scrollRecords\.get\(b\)/);
});
