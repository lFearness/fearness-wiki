import {allowPrewarm,createPrewarm} from '../../desempenho-conjunto.mjs';
const $=id=>document.getElementById(id),box=$('site-face'),face=$('site-face-view'),canvas=$('out');
let config={target:'normal',visible:false,motion:true,mobile:false,face:'hidden'},loaded=false,ready=false,shown=false,firstDraw=false,failed=false,lastDrawState='',lastDrawCoat=null,lastReport='',reportedBody='',faceFailed=false,faceTimer=0,faceRetries=0,reportedFace='',retryFaceTimer=0,faceReleaseTimer=0;
const send=(type,data={})=>parent.dispatchEvent(new CustomEvent('fearness:modular',{detail:{source:window,type,...data}}));
const renderer=()=>face.contentWindow?.faceRenderer;
function load(){if(loaded)return;loaded=true;ready=false;const width=(canvas.clientWidth||0)*.84*Math.min(2,window.devicePixelRatio||1);face.src='../../rosto/integrado.html?v=15.51.9&lite='+(canvas.width>=1080||width>960?'0':'1')+'&attempt='+faceRetries;}
const warm=createPrewarm({idle:cb=>typeof requestIdleCallback==='function'?requestIdleCallback(cb):setTimeout(cb,900),cancel:id=>typeof cancelIdleCallback==='function'?cancelIdleCallback(id):clearTimeout(id),canRun:()=>config.visible&&!config.suspended&&!config.mobile&&allowPrewarm({saveData:navigator.connection?.saveData,memory:navigator.deviceMemory,hidden:document.hidden,enabled:true})&&!window.fearnessSync?.snapshot().active,load});
function releaseHiddenFace(){faceReleaseTimer=0;if(!config.mobile||config.face!=='hidden'||!loaded)return;renderer()?.stop();clearTimeout(faceTimer);clearTimeout(retryFaceTimer);faceTimer=retryFaceTimer=0;loaded=ready=shown=false;lastDrawState='';lastDrawCoat=null;faceRetries=0;faceFailed=false;face.src='about:blank';}
function pendingFace(){if(reportedFace){reportedFace='';send('face-pending');}}
function faceError(message){if(faceFailed)return;faceFailed=true;clearTimeout(faceTimer);faceTimer=0;shown=false;pendingFace();renderer()?.stop();box.hidden=true;face.hidden=true;if(faceRetries<2){faceRetries++;ready=false;loaded=false;lastDrawState='';faceFailed=false;face.src='about:blank';retryFaceTimer=setTimeout(()=>{retryFaceTimer=0;if(config.visible&&config.face!=='hidden'){load();update();}},500*faceRetries);}else send('face-error',{message});}
function update(){const s=window.fearnessSync?.snapshot();if(!s||failed)return;
 const key=s.body+'|'+s.active;if(key!==lastReport){lastReport=key;send('state',{name:s.body,busy:s.active});}
 if(config.face!=='hidden'&&faceReleaseTimer){clearTimeout(faceReleaseTimer);faceReleaseTimer=0;}
 if(config.suspended){clearTimeout(faceTimer);faceTimer=0;warm.cancel();return;}
 const coatMatch=lastDrawCoat===(config.coat!==false);const faceMatch=lastDrawState===s.face&&coatMatch;const wanted=firstDraw&&config.visible&&config.face!=='hidden'&&!s.active&&!document.hidden&&!faceFailed;
 if(!wanted){clearTimeout(faceTimer);faceTimer=0;pendingFace();if(!box.hidden)box.hidden=true;if(!face.hidden)face.hidden=true;if(shown){shown=false;renderer()?.stop();}if(!config.visible)warm.cancel();if(config.mobile&&config.face==='hidden'&&loaded&&!faceReleaseTimer)faceReleaseTimer=setTimeout(releaseHiddenFace,12000);return;}
 box.dataset.mode=config.face;box.dataset.mobile=String(config.mobile); if(config.mobile){box.hidden=false;face.hidden=false;}if(retryFaceTimer)return;if(!loaded)load();if((!shown||!faceMatch)&&!faceTimer)faceTimer=setTimeout(()=>faceError('O rosto modular não apresentou um quadro em 12 segundos'),12000);if(!ready)return;
 if(!shown){shown=true;lastDrawState='';face.hidden=false;if(config.mobile)box.hidden=false;renderer()?.start();}
 face.hidden=false;box.hidden=!coatMatch||(!config.mobile&&!faceMatch);
 if(faceMatch){if(reportedFace!==s.body){reportedFace=s.body;send('face-visible',{name:s.body});}}else pendingFace();
}
window.siteEmbed={isMobile:()=>config.mobile,isCoatVisible:()=>config.coat!==false,configure(next){const prevCoat=config.coat!==false;config={...config,...next};if(prevCoat!==(config.coat!==false)){pendingFace();lastDrawCoat=null;renderer()?.refresh?.();}window.modularBody?.configure(config);update();if(firstDraw&&config.visible)warm.request();},update,drawn(){if(!firstDraw){firstDraw=true;send('ready');warm.bodyReady();}const s=window.fearnessSync?.snapshot();if(s&&!s.active&&reportedBody!==s.body){reportedBody=s.body;send('body-frame',{name:s.body});}update();},fail(message){if(failed)return;failed=true;send('error',{message});}};
window.addEventListener('site-body-api-ready',()=>{window.modularBody.configure(config);send('api');window.fearnessSync.subscribe(update);});
window.addEventListener('fearness-face-event',e=>{const d=e.detail;if(d.type==='ready'){if(!renderer())return;ready=true;update();}else if(d.type==='draw'&&shown){lastDrawState=d.state;lastDrawCoat=d.coat;clearTimeout(faceTimer);faceTimer=0;update();}else if(d.type==='waiting'){if(!config.mobile)box.hidden=true;lastDrawState='';pendingFace();}else if(d.type==='error'){faceError(d.message);}});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();window.siteEmbed.fail('Contexto gráfico perdido');});

