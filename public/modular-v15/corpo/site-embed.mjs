import {allowPrewarm,createPrewarm} from '../desempenho-conjunto.mjs';
const $=id=>document.getElementById(id),box=$('site-face'),face=$('site-face-view'),canvas=$('out');
let config={target:'normal',visible:false,motion:true,mobile:false,face:'hidden'},loaded=false,ready=false,shown=false,firstDraw=false,failed=false,lastDrawState='',lastReport='',faceFailed=false,faceTimer=0,faceRetries=0;
const send=(type,data={})=>parent.dispatchEvent(new CustomEvent('fearness:modular',{detail:{source:window,type,...data}}));
const renderer=()=>face.contentWindow?.faceRenderer;
function load(){if(loaded)return;loaded=true;face.src='../rosto/integrado.html?v=15.5&attempt='+faceRetries;}
const warm=createPrewarm({idle:cb=>typeof requestIdleCallback==='function'?requestIdleCallback(cb):setTimeout(cb,900),cancel:id=>typeof cancelIdleCallback==='function'?cancelIdleCallback(id):clearTimeout(id),canRun:()=>config.visible&&!config.mobile&&allowPrewarm({saveData:navigator.connection?.saveData,memory:navigator.deviceMemory,hidden:document.hidden,enabled:true})&&!window.fearnessSync?.snapshot().active,load});
function faceError(message){if(faceFailed)return;faceFailed=true;clearTimeout(faceTimer);faceTimer=0;shown=false;renderer()?.stop();box.hidden=true;if(faceRetries<2){faceRetries++;ready=false;loaded=false;lastDrawState='';faceFailed=false;face.src='about:blank';setTimeout(()=>{if(config.visible&&config.face!=='hidden'){load();update();}},500*faceRetries);}else send('face-error',{message});}
function update(){const s=window.fearnessSync?.snapshot();if(!s||failed)return;
 const key=s.body+'|'+s.active;if(key!==lastReport){lastReport=key;send('state',{name:s.body,busy:s.active});}
 const wanted=firstDraw&&config.visible&&config.face!=='hidden'&&!s.active&&!document.hidden&&!faceFailed;
 if(!wanted){clearTimeout(faceTimer);faceTimer=0;box.hidden=true;face.hidden=true;if(shown){shown=false;renderer()?.stop();}if(!config.visible)warm.cancel();return;}
 box.dataset.mode=config.face; if(!loaded)load();if(lastDrawState!==s.face&&!faceTimer)faceTimer=setTimeout(()=>faceError('O rosto modular não apresentou um quadro em 12 segundos'),12000);if(!ready)return;
 if(!shown){shown=true;lastDrawState='';renderer()?.start();}
 face.hidden=false;box.hidden=lastDrawState!==s.face;
}
window.siteEmbed={configure(next){config={...config,...next};window.modularBody?.configure(config);update();if(firstDraw&&config.visible)warm.request();},update,drawn(){if(!firstDraw){firstDraw=true;send('ready');warm.bodyReady();}update();},fail(message){if(failed)return;failed=true;send('error',{message});}};
window.addEventListener('site-body-api-ready',()=>{window.modularBody.configure(config);send('api');window.fearnessSync.subscribe(update);});
window.addEventListener('fearness-face-event',e=>{const d=e.detail;if(d.type==='ready'){ready=true;update();}else if(d.type==='draw'&&shown){lastDrawState=d.state;clearTimeout(faceTimer);faceTimer=0;update();}else if(d.type==='waiting'){box.hidden=true;lastDrawState='';}else if(d.type==='error'){faceError(d.message);}});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();window.siteEmbed.fail('Contexto gráfico perdido');});
$('source').addEventListener('error',()=>window.siteEmbed.fail('Vídeo-base indisponível'));
