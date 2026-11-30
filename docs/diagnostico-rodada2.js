// Execute manualmente no Console do site desktop. Não envia dados pela rede.
// Inicia a coleta; execute fearnessDiagnostico.parar() para baixar o JSON.
(() => {
 const fig=document.querySelector('#stagefig');
 if(!fig)throw new Error('Abra o site na versão desktop.');
 window.fearnessDiagnostico?.parar?.(false);
 const rows=[],warnings=[];let id=0,lastKey='',lastFrame=-1,lastChange=performance.now(),lastSample=0,active=true;
 const t0=performance.now(),originalWarn=console.warn,originalError=console.error;
 const t=()=>Math.round(performance.now()-t0);
 const log=(level,args)=>{if(warnings.length<300)warnings.push({t:t(),level,message:args.map(x=>x instanceof Error?x.message:String(x)).join(' ').slice(0,600)});};
 const warn=(...args)=>{log('warn',args);originalWarn.apply(console,args);};
 const error=(...args)=>{log('error',args);originalError.apply(console,args);};
 console.warn=warn;console.error=error;
 const click=e=>{const b=e.target.closest?.('button');if(b&&rows.length<12000)rows.push({t:t(),event:'click',id:b.id||'',parent:b.closest('#eyeP,#eyeR')?.id||'',label:b.getAttribute('aria-label')||b.textContent.trim().slice(0,80)});};
 const sample=now=>{if(!active)return;const c=fig.querySelector('canvas.stage-hq'),f=Number(c?.dataset.frames||0),busy=fig.hasAttribute('aria-busy'),v=[...fig.querySelectorAll('video.sv')].filter(x=>!x.paused||x.classList.contains('is-visible'));
  if(f!==lastFrame){lastFrame=f;lastChange=now;}
  const key=[fig.dataset.st,fig.dataset.presented,busy,c?.dataset.producer].join('|');
  if((key!==lastKey||now-lastSample>=100)&&rows.length<12000){rows.push({t:t(),target:fig.dataset.st,presented:fig.dataset.presented,busy,producer:c?.dataset.producer,frames:f,msSinceCanvasDraw:Math.round(now-lastChange),latencyMs:fig.dataset.transitionLatencyMs??null,videos:v.map(x=>({k:x.dataset.k,pts:+x.currentTime.toFixed(3),ready:x.readyState,seeking:x.seeking,paused:x.paused,dropped:x.getVideoPlaybackQuality?.().droppedVideoFrames??null}))});lastSample=now;lastKey=key;}
  if(now-t0>300000||rows.length>=12000){stop();return;}id=requestAnimationFrame(sample);
 };
 function stop(download=true){if(!active)return;active=false;cancelAnimationFrame(id);document.removeEventListener('click',click,true);if(console.warn===warn)console.warn=originalWarn;if(console.error===error)console.error=originalError;
  const result={durationMs:t(),rows,warnings,notes:'Contagem de desenhos no canvas, não FPS físico; latência interna do controlador; PTS de vídeo em segundos.'};
  if(download){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));a.download='fearness-diagnostico-rodada2.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}return result;
 }
 document.addEventListener('click',click,true);window.fearnessDiagnostico={parar:stop};id=requestAnimationFrame(sample);console.info('Diagnóstico iniciado. Execute fearnessDiagnostico.parar() ao terminar.');
})();
