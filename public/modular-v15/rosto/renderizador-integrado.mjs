import {stateIndex,nextFlamePhase} from './estados-faciais.mjs';
import {makeMicro,microGainForProfile} from './microanimacao.mjs';
import {pack} from './modulacao-facial.mjs';
import {loadIntegratedModel} from './modelo-integrado.mjs?v=15.51.9';
const $=id=>document.getElementById(id),v=$('source'),cv=$('out');
const bridge=parent.fearnessSync;
if(!bridge)throw Error('Abra o protótipo integrado pela raiz.');
const liteSource=new URLSearchParams(location.search).get('lite')==='1';
v.src=liteSource?'midia-otimizada/rosto-normal-960.mp4':v.dataset.src;
// Same 560 frames and normalized UV coordinates; only the decoded raster changes.
v.preload='metadata';
try{
 const loadImage=src=>new Promise((ok,fail)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>fail(Error('Atlas ausente: '+src));im.src=src;});
 // The 3456x2160 flame pixels are identical to the corresponding rectangle of the body atlas.
 // Keep original texture dimensions and sampler coordinates; browser HTTP cache can reuse the common URL.
 async function loadSharedFlames(){
  try{const im=await loadImage('../corpo/elementos/sobrecarga-atlas.png');
   if(im.width<3456||im.height<2160)throw Error('Atlas comum incompatível');
   const cropped=document.createElement('canvas');cropped.width=3456;cropped.height=2160;
   const ctx=cropped.getContext('2d',{alpha:false});if(!ctx)throw Error('Canvas indisponível');
   ctx.drawImage(im,0,0,3456,2160,0,0,3456,2160);return cropped;
  }catch(e){return loadImage('elementos/chamas-corpo.png');}
 }
 const [model,microMeta,microImage,appearance,eyes,flames,bareAtlas]=await Promise.all([
  loadIntegratedModel(),fetch('dados/microanimacao.json').then(r=>{if(!r.ok)throw Error('Microanimação ausente');return r.json();}),
  loadImage('dados/micro-mascara.png'),loadImage('elementos/aparencia-facial.png'),loadImage('elementos/olhos-rupture.png'),loadSharedFlames(),loadImage('elementos/sem-sobretudo.png?v=15.51.9')
 ]);
 const micro=makeMicro(microMeta),m=model.meta,[gw,gh]=m.grid;
 const base=new Float32Array(model.k),delta=new Float32Array(model.k),bufB=new Uint8Array(model.k*2),bufD=new Uint8Array(model.k*2),resp=new Float32Array(model.k),bufR=new Uint8Array(model.k*2);
 const gl=cv.getContext('webgl',{alpha:false,antialias:false});if(!gl)throw Error('WebGL indisponível');
 function compile(t,s){const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x;}
 const p=gl.createProgram();gl.attachShader(p,compile(gl.VERTEX_SHADER,'attribute vec2 pos;varying vec2 uv;void main(){gl_Position=vec4(pos,0.,1.);uv=vec2((pos.x+1.)*.5,(1.-pos.y)*.5);}'));gl.attachShader(p,compile(gl.FRAGMENT_SHADER,`precision highp float;varying vec2 uv;uniform sampler2D source,baseField,deltaField,microMask;uniform vec4 microMotion;uniform sampler2D appearanceAtlas,eyesAtlas,flamesAtlas;uniform int visualState;uniform float flamePhase;uniform sampler2D bareAtlas;uniform float bareCoat;
 vec4 patch(sampler2D atlas,vec2 q,vec2 off){return texture2D(atlas,(clamp(q,0.,1.)+off)*.5);}
 vec3 blendLayer(vec3 c,vec4 a){return mix(c,a.rgb,a.a);}
 vec3 flameAt(vec2 q,float j){vec2 tile=vec2(mod(j,12.),floor(j/12.))*vec2(288.,144.);return texture2D(flamesAtlas,(tile+clamp(q,vec2(.5),vec2(287.5,143.5)))/vec2(3456.,2160.)).rgb;}
 vec3 violetOver(vec3 c){float hi=max(max(c.r,c.g),c.b);float lo=min(min(c.r,c.g),c.b);float d=hi-lo;return vec3(lo)+d*vec3(.26,.06,1.);}
 vec3 eyeEffect(vec2 px,bool res){bool left=px.x<720.;vec2 center=res?(left?vec2(580.,698.):vec2(860.,698.)):(left?vec2(586.,703.):vec2(834.,703.));vec2 donor=res?(left?vec2(67.,81.):vec2(220.,81.)):(left?vec2(85.,88.):vec2(203.,88.));vec2 fq=(px-center)/(res?vec2(.79,.68):vec2(2.10))+donor;
 if(fq.y<.5||fq.y>143.5||(left?(fq.x<.5||fq.x>140.):(fq.x<148.||fq.x>287.5)))return vec3(0.);
 float j=floor(flamePhase);vec3 f=mix(flameAt(fq,j),flameAt(fq,mod(j+1.,180.)),fract(flamePhase));
 if(res){float lum=max(max(f.r,f.g),f.b);float violet=max(f.b-max(f.r,f.g),0.);float neutral=min(min(f.r,f.g),f.b);float intensity=pow(clamp((lum-.035)/.965,0.,1.),.88)*max(smoothstep(.015,.12,violet),smoothstep(.18,.60,neutral));return vec3(83.,5.,166.)/255.*intensity;}
 float chroma=max(f.b-f.g,0.);return violetOver(clamp(f+chroma*vec3(-.22,-.60,.18*(1.-f.b)),0.,1.));}
uniform vec2 grid,size;vec2 field(sampler2D s,vec2 q){vec4 d=texture2D(s,(clamp(q,0.,1.)*(grid-1.)+.5)/grid)*255.;return (vec2(d.r*256.+d.g,d.b*256.+d.a)-32768.)/256.;}vec2 deltaPart(vec2 q,float part){vec2 t=(clamp(q,0.,1.)*(grid-1.)+.5)/grid;vec4 d=texture2D(deltaField,vec2(t.x,(t.y+part)*.5))*255.;return (vec2(d.r*256.+d.g,d.b*256.+d.a)-32768.)/256.;} vec4 barePatch(vec2 q,float part){vec2 h=vec2(0.5/1440.);q=clamp(q,h,vec2(1.)-h);return texture2D(bareAtlas,vec2((q.x+part)*.5,q.y));}void main(){vec2 x=uv;vec2 q=x;for(int i=0;i<4;i++){q=clamp(x-(field(baseField,q)+deltaPart(q,0.))/(size-1.),0.,1.);}vec2 sampleUV=clamp(x-deltaPart(q,0.)/(size-1.),0.,1.);vec2 weights=texture2D(microMask,q).rg;vec2 values=q.x<.5?microMotion.xy:microMotion.zw;sampleUV=clamp(sampleUV-vec2(0.,dot(weights,values)/(size.y-1.)),0.,1.);vec3 c=texture2D(source,sampleUV).rgb;if(bareCoat>0.){vec2 qs=x;for(int i=0;i<4;i++){qs=clamp(x-deltaPart(qs,1.)/(size-1.),0.,1.);}float w=barePatch(q,1.).r;vec3 bare=barePatch(mix(q,qs,w),0.).rgb;float a=barePatch(q,0.).a;c=mix(c,bare,a*bareCoat);}bool rup=visualState>=3;bool over=visualState==2||visualState==5;vec2 px=q*1440.;
 if(visualState==1)c=blendLayer(c,patch(appearanceAtlas,q,vec2(0.,0.)));
 if(rup)c=blendLayer(c,patch(appearanceAtlas,q,vec2(0.,1.)));
 if(over)c*=1.-.965*patch(appearanceAtlas,q,vec2(1.,1.)).a;
 if(rup){c=blendLayer(c,patch(appearanceAtlas,q,vec2(1.,0.)));if(visualState==4){c=blendLayer(c,patch(eyesAtlas,q,vec2(0.,0.)));float a=patch(eyesAtlas,q,vec2(0.,1.)).a;if(a>0.){vec3 energy=eyeEffect(px,true)*a;c=1.-(1.-c)*(1.-energy);}}if(visualState==5){vec4 overEye=patch(eyesAtlas,q,vec2(1.,0.));c=blendLayer(c,vec4(violetOver(overEye.rgb),overEye.a));vec3 glow=eyeEffect(px+vec2(px.x<720.?5.:-25.,-7.),false);glow=violetOver(glow);float whiteCore=smoothstep(.55,.97,max(glow.b,max(glow.r,glow.g)))*.70;glow=mix(glow,vec3(1.),whiteCore);float inward=px.x<720.?px.x:1440.-px.x;float trim=smoothstep(608.,640.,inward)*smoothstep(678.,710.,px.y);glow*=1.-trim;c=1.-(1.-c)*(1.-glow);}}
 else if(over)c=1.-(1.-c)*(1.-eyeEffect(px,false));gl_FragColor=vec4(c,1.);}`));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));gl.useProgram(p);
 const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const loc=gl.getAttribLocation(p,'pos');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
 const uniform=n=>gl.getUniformLocation(p,n);gl.uniform2f(uniform('grid'),gw,gh);gl.uniform2f(uniform('size'),...m.size);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
 function tex(i,name,w,h){const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);for(const n of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,n,gl.LINEAR);for(const n of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,n,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.uniform1i(uniform(name),i);return t;}
 const vt=tex(0,'source',1,1),bt=tex(1,'baseField',gw,gh),dt=tex(2,'deltaField',gw,gh*2);const mt=tex(3,'microMask',1440,1440);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,microImage);if(gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)<8||gl.getParameter(gl.MAX_TEXTURE_SIZE)<3456)throw Error('GPU não comporta os atlas faciais');for(const [i,n,img] of [[4,'appearanceAtlas',appearance],[5,'eyesAtlas',eyes],[6,'flamesAtlas',flames],[7,'bareAtlas',bareAtlas]]){tex(i,n,1,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);}if(flames instanceof HTMLCanvasElement){flames.width=1;flames.height=1;}const stateU=uniform('visualState'),flameU=uniform('flamePhase'),coatU=uniform('bareCoat');let renderedCoat=true;let flamePhase=0;const mu=uniform('microMotion');let frame=-1,dirty=false,ready=false,lastT=0,textureReady=false,profile='normal',gain=1,eyeGain=1,browGain=1;

 let enabled=false,raf=null,uploadedFrame=-1,draws=0,uploads=0,needsSeek=true,seenRevision=-1,renderedState='',waiting=false,loaded=false,rvfc=null,decodedTime=null,decodedAt=-Infinity,lastSeekAt=-Infinity;
 const mobile=()=>parent.siteEmbed?.isMobile?.()===true;
 function report(type,message=''){parent.dispatchEvent(new CustomEvent('fearness-face-event',{detail:{type,message,draws,uploads,state:renderedState,coat:renderedCoat}}));}
 function hideOutput(){waiting=true;cv.style.visibility='hidden';report('waiting');}
 const wrap=(x,n)=>((x%n)+n)%n;
 const distance=(a,b,n)=>wrap(a-b+n/2,n)-n/2;
 function schedule(){if(enabled&&raf===null)raf=requestAnimationFrame(()=>{try{tick();}catch(e){stop();report('error',e.message);}});}
 function watch(){if(enabled&&rvfc===null&&v.requestVideoFrameCallback)rvfc=v.requestVideoFrameCallback((_,data)=>{rvfc=null;decodedTime=data.mediaTime;decodedAt=performance.now();schedule();watch();});}
 function stop(){enabled=false;if(raf!==null){cancelAnimationFrame(raf);raf=null;}if(rvfc!==null){v.cancelVideoFrameCallback?.(rvfc);rvfc=null;}v.pause();needsSeek=true;decodedTime=null;hideOutput();report('hidden');}
 function resumeFace(){if(!v.paused||playPending)return;playPending=true;v.play().catch(e=>{if(enabled&&e.name!=='AbortError')report('error',e.message);}).finally(()=>{playPending=false;});}
 function start(){if(enabled)return;enabled=true;needsSeek=true;lastTickAt=null;slowFrames=0;resizePending=true;hideOutput();v.muted=true;v.playsInline=true;v.preload='auto';if(v.readyState===0&&v.networkState!==2)v.load();if(bridge.snapshot().playing)resumeFace();watch();schedule();}
 function upload(f){if(v.readyState<2||v.seeking)return false;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,vt);if(!textureReady){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,v);textureReady=true;}else gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,v);uploadedFrame=f;uploads++;return true;}
 function tick(){raf=null;if(!enabled)return;const s=bridge.snapshot();if(s.active){v.pause();needsSeek=true;hideOutput();return;}
  if(v.readyState<2||v.seeking){if(!v.seeking&&s.playing)resumeFace();schedule();return;}
  const pos=v.currentTime*m.fps,drift=Math.abs(distance(pos,s.frame,m.frames));
  // Initial synchronization is exact. Once visible, correct small drift with playback rate.
  // A hard resync retains the last valid canvas instead of returning to the poster.
  if(needsSeek||(drift>90&&performance.now()-lastSeekAt>3000)){needsSeek=false;lastSeekAt=performance.now();if(renderedState!==s.face||waiting)hideOutput();v.pause();decodedTime=null;v.currentTime=(Math.min(m.frames-1,Math.floor(s.frame))+.001)/m.fps;schedule();return;}
  const error=distance(s.frame,pos,m.frames);
  const speed=s.playing?Math.max(.85,Math.min(1.15,1+error/(m.fps*2))):1;
  if(Math.abs(v.playbackRate-speed)>.025)v.playbackRate=speed;
  if(s.playing&&v.paused)resumeFace();else if(!s.playing&&!v.paused)v.pause();
  const f=Math.min(m.frames-1,Math.max(0,Math.round(((decodedTime!==null&&performance.now()-decodedAt<100)?decodedTime:v.currentTime)*m.fps)));
  if(f!==uploadedFrame||!textureReady){if(!upload(f)){schedule();return;}}
  adaptRaster(performance.now());
  const gain=microGainForProfile(s.face), offset=distance(f,s.frame,m.frames), phase=wrap(s.phase+offset*s.rate,m.frames);
  const hasCoat=parent.siteEmbed?.isCoatVisible?.()!==false; const motionKey=[f,s.face,hasCoat,Math.round(phase*8),Math.round(s.amp*512),Math.floor(s.flame)].join(':');
  if(motionKey!==lastDraw||seenRevision!==s.revision||waiting){
   const fieldsKey=[f,Math.round(phase*8),Math.round(s.amp*512)].join(':');
   if(fieldsKey!==lastFields){
    model.fields(f,phase,s.amp,base,delta,resp);
    if(f!==lastBase){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,bt);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gw,gh,gl.RGBA,gl.UNSIGNED_BYTE,pack(base,bufB));lastBase=f;fieldUploads++;}
    gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,dt);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gw,gh,gl.RGBA,gl.UNSIGNED_BYTE,pack(delta,bufD));gl.texSubImage2D(gl.TEXTURE_2D,0,0,gh,gw,gh,gl.RGBA,gl.UNSIGNED_BYTE,pack(resp,bufR));fieldUploads++;lastFields=fieldsKey;
   }
   gl.uniform1f(coatU,hasCoat?0:1);gl.uniform4f(mu,...micro.sample(f,gain,gain));gl.uniform1i(stateU,stateIndex(s.face));gl.uniform1f(flameU,s.flame);gl.viewport(0,0,cv.width,cv.height);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);draws++;const announce=waiting||renderedState!==s.face||renderedCoat!==hasCoat;renderedCoat=hasCoat;lastDraw=motionKey;seenRevision=s.revision;renderedState=s.face;cv.style.visibility='visible';waiting=false;if(announce)report('draw');
  }
  if(s.playing)schedule();
 }
 let lastDraw='',lastFields='',lastBase=-1,fieldUploads=0,playPending=false;
 let rasterSize=1440,slowFrames=0,qualityScale=1,lastTickAt=null,resizePending=false;
 function resizeRaster(){const w=cv.getBoundingClientRect().width;if(w<2)return;const pixels=w*Math.min(2,devicePixelRatio||1)*qualityScale;const size=Math.max(256,Math.min(liteSource?960:1440,Math.ceil(pixels/64)*64));if(size===rasterSize)return;rasterSize=size;cv.width=size;cv.height=size;lastDraw='';}
 const resizeObserver=new ResizeObserver(()=>{resizePending=true;schedule()});resizeObserver.observe(cv);
 function adaptRaster(t){if(lastTickAt!==null&&t-lastTickAt>23&&t-lastTickAt<150)slowFrames++;else slowFrames=Math.max(0,slowFrames-1);lastTickAt=t;if(slowFrames>=24&&qualityScale>.65){qualityScale=Math.max(.65,qualityScale*.85);resizePending=true;slowFrames=0;}if(resizePending){resizePending=false;resizeRaster();}}

 window.faceRenderer={start,stop,refresh:schedule,stats:()=>({enabled,draws,uploads,fieldUploads,renderedState,rasterSize,qualityScale})};
 bridge.subscribe(s=>{if(!enabled)return;if(s.active){stop();return;}schedule();});
 v.addEventListener('error',()=>{if(enabled)report('error','Vídeo facial indisponível');});
 v.addEventListener('seeked',()=>{uploadedFrame=-1;decodedTime=null;schedule();});v.addEventListener('loadeddata',schedule);
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();stop();report('error','Contexto WebGL perdido; recarregue a página.');});
 report('ready');
}catch(e){$('status').textContent='Falha: '+e.message;parent.dispatchEvent(new CustomEvent('fearness-face-event',{detail:{type:'error',message:e.message}}));console.error(e);}
