import {createRenderBudget} from './render-budget.mjs?v=15.51.10';
import {createSync} from '../../sincronizacao.mjs';
import {routeTarget} from '../../site-state.mjs';
import {stableControls} from './assets/coreografia-fase9.mjs?v=15.51.13';
import {makeEngine,motionProfile} from './assets/motor-fase9.mjs?v=15.51.13';
import {makeClocks} from './assets/modulacao.mjs';
import {STABLE_STATES,ruptureReady} from './assets/coreografia-fase9.mjs?v=15.51.13';
const $=id=>document.getElementById(id), gl=$('out').getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true});
const VS=`#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`;
const FS=`#version 300 es
precision highp float;precision highp sampler2DArray;
uniform sampler2DArray layers;uniform sampler2D flames,flow,tailFlow;uniform vec2 anchor,handLeft,handRight,cuffLeft,cuffRight;uniform int frame;uniform float renderScale;
uniform float seal,iris,ov,ms,mk,rr,ro,coat,entryRound;
out vec4 outColor;
const vec2 sz=vec2(540.,960.);
// Logical layer numbers stay the same; 0,1,6,7 are never sampled (flattened legacy bodies).
vec4 L(vec2 p,int i){int physical=i-(i>=8?4:2);return texture(layers,vec3((p+.5)/sz,float(physical)));}
vec2 displacement(vec2 p){vec2 g=clamp(p/(sz-1.),0.,1.)*vec2(30.,54.);ivec2 a=ivec2(floor(g)),b=min(a+1,ivec2(30,54));vec2 f=fract(g);return mix(mix(texelFetch(flow,a,0).rg,texelFetch(flow,ivec2(b.x,a.y),0).rg,f.x),mix(texelFetch(flow,ivec2(a.x,b.y),0).rg,texelFetch(flow,b,0).rg,f.x),f.y);}
vec2 tailDisplacement(vec2 p){vec2 g=clamp(p/(sz-1.),0.,1.)*vec2(30.,54.);ivec2 a=ivec2(floor(g)),b=min(a+1,ivec2(30,54));vec2 f=fract(g);return mix(mix(texelFetch(tailFlow,a,0).rg,texelFetch(tailFlow,ivec2(b.x,a.y),0).rg,f.x),mix(texelFetch(tailFlow,ivec2(a.x,b.y),0).rg,texelFetch(tailFlow,b,0).rg,f.x),f.y);}
float range(float x,float a,float b){return step(a,x)*(1.-step(b,x));}
float skin(vec3 c){return smoothstep(2.,10.,(c.r-c.g)*255.)*smoothstep(6.,21.,(c.r-c.b)*255.);}
vec3 violetOver(vec3 c){float hi=max(max(c.r,c.g),c.b);float lo=min(min(c.r,c.g),c.b);float d=hi-lo;return vec3(lo)+d*vec3(.26,.06,1.);}
vec3 globe(vec2 p,float v,vec2 a,vec2 b,vec2 start,vec2 end){vec2 s=mix(start,end,smoothstep(.34,.88,v));vec2 da=(p-a)/s,db=(p-b)/s;float d=min(dot(da,da),dot(db,db));return (exp(-d*.85)*vec3(.26,.06,1.)+exp(-d*4.)*vec3(.91,.91,1.))*smoothstep(.08,.31,v)*(1.-smoothstep(.52,.98,v));}
vec3 tile(vec2 q){return texture(flames,(vec2(float(frame%12)*288.,float(frame/12)*144.)+clamp(q,vec2(0.),vec2(287.,143.))+.5)/vec2(3996.,2160.)).rgb;}
vec3 ruptureOverGlow(vec2 p){
 bool left=p.x<261.;
 vec2 px=(p-(left?vec2(238.,117.5):vec2(284.,117.5)))*vec2(6.0,5.4)+(left?vec2(575.33,709.24):vec2(864.67,709.24));
 vec2 src=px+vec2(left?5.:-25.,-7.);
 vec2 fq=(src-(left?vec2(586.,703.):vec2(834.,703.)))/2.10+(left?vec2(85.,88.):vec2(203.,88.));
 if(fq.y<.5||fq.y>143.5||(left?(fq.x<.5||fq.x>140.):(fq.x<148.||fq.x>287.5)))return vec3(0.);
 vec3 fl=texture(flames,(vec2(float(frame%12)*288.,float(frame/12)*144.)+fq)/vec2(3996.,2160.)).rgb;
 float chroma=max(fl.b-max(fl.r,fl.g),0.);
 vec3 tuned=violetOver(fl);
 vec3 glow=clamp(tuned+chroma*vec3(-.10,-.18,.05),0.,1.);
 float whiteCore=smoothstep(.55,.97,max(glow.b,max(glow.r,glow.g)))*.70;glow=mix(glow,vec3(1.),whiteCore);
 float inward=left?px.x:1440.-px.x;float trim=smoothstep(608.,640.,inward)*smoothstep(678.,710.,px.y);
 return violetOver(glow)*(1.-trim);
}
vec3 outfit(vec2 p,int k){vec3 base=L(p,k==0?19:20).rgb,c=base;bool head=p.y<245.&&p.x>=180.&&p.x<345.;
if(head){vec2 fp=p/.375;float order=fp.y>=510.?.60+.17*clamp((639.-fp.y)/129.,0.,1.):.79+.16*clamp((509.-fp.y)/126.,0.,1.);float nh=mk<=0.?0.:mk>=1.?1.:smoothstep(order-.035,order+.035,mk);c=mix(base,L(p,k+2).rgb,nh);vec4 ir=L(p,14);c=mix(c,ir.rgb,ir.a*iris*(1.-ms));
if(ov>0.){float shade=smoothstep(0.,.55,ov)*max(1.-ms,entryRound);c*=1.-.965*shade*L(p,k+5).r;vec2 q=(p-vec2(260.61,117.345))*8./3.+vec2(144.,96.);float valid=range(q.x,0.,288.)*range(q.y,0.,144.);vec3 fl=tile(q);float ch=max(fl.b-fl.g,0.);fl=clamp(fl+ch*vec3(-.22,-.6,.18*(1.-fl.b)),0.,1.);vec3 g=fl*valid*smoothstep(.30,.91,ov);g=1.-(1.-g)*(1.-clamp(globe(p,ov,vec2(243.,118.125),vec2(277.875,118.125),vec2(10.,8.),vec2(13.,3.2)),0.,1.));// During the direct entry keep the conventional eye anchors, but morph the flames into the existing round-globe effect.
vec3 roundGlow=clamp(globe(p,.35,vec2(243.,118.125),vec2(277.875,118.125),vec2(10.,9.),vec2(13.,3.2)),0.,1.);
g=mix(g,roundGlow*smoothstep(0.,.30,ov),entryRound);c+=(1.-c)*violetOver(g)*(1.-ms);}
if(ms>0.){
// Shadow exposed skin before adding the new mask. The old mask boundary at y=168
// left the chin uncovered. Preserve the original lower-neck shading and blend into it.
if(ro>0.){
 float sh=smoothstep(.30,.91,ro);
 float join=smoothstep(168.,174.,p.y);
 vec3 upperShadow=c*(1.-.965*L(p,k+5).r*sh);
 vec3 lowerShadow=c+(L(p,k+3).rgb-L(p,k+4).rgb)*sh;
 c=mix(upperShadow,lowerShadow,join);
}
float d=min(distance(fp,vec2(636.,312.)),distance(fp,vec2(757.33,312.)));float r=4.+323.*ms;float v=ms>=1.?1.:1.-smoothstep(r-5.,r+5.,d);vec4 bone=L(p,12);c=mix(c,bone.rgb,bone.a*v);vec4 res=L(p,13);c=mix(c,res.rgb,res.a*clamp(rr+ro,0.,1.)*v);if(rr>0.){bool left=fp.x<697.;vec2 q=vec2((fp.x-(left?634.667:757.333))/.44+(left?67.:220.),(fp.y-313.333)/.37+81.);float valid=range(q.y,.5,143.5)*(left?range(q.x,.5,140.):range(q.x,148.,287.5));vec3 fl=tile(q);float lum=max(max(fl.r,fl.g),fl.b),vi=max(fl.b-max(fl.r,fl.g),0.),ne=min(min(fl.r,fl.g),fl.b);float inten=pow(clamp((lum-.035)/.965,0.,1.),.88)*max(smoothstep(.015,.12,vi),smoothstep(.18,.60,ne));c=mix(c,inten*vec3(83.,5.,166.)/255.,L(p,16).a*rr*(1.-ro)*valid*v);}
vec4 over=L(p,15);c=mix(c,violetOver(over.rgb),over.a*smoothstep(.30,.91,ro)*v);if(ro>0.){vec3 energy=ruptureOverGlow(p)*smoothstep(.30,.91,ro)*v;c=1.-(1.-c)*(1.-energy);}if(ro>0.&&ro<1.){c+=(1.-c)*clamp(globe(fp,ro,vec2(634.667,313.333),vec2(757.333,313.333),vec2(26.,21.),vec2(34.,8.5)),0.,1.)*L(p,16).a*v;}}
}return clamp(c,0.,1.);}
// Independent premultiplied arm layers. Blend the two alternative arm states,
// never place a second contour on an existing arm.
vec2 outfitRawPoint(vec2 p,vec2 d,bool bare){
 if(bare)d*=L(p,17).b;

 // Same full-strength cuff anchor in both wardrobes. The arms use it too.
 float xw=p.x<270.?smoothstep(38.,55.,p.x)*(1.-smoothstep(180.,198.,p.x)):smoothstep(313.,332.,p.x)*(1.-smoothstep(471.,489.,p.x));
 float yw=smoothstep(292.,330.,p.y)*(1.-smoothstep(410.,460.,p.y));
 d=mix(d,p.x<270.?cuffLeft:cuffRight,xw*yw);
 d=mix(d,anchor,L(p+anchor,18).b);
 return p+d;
}
vec2 outfitPoint(vec2 p,vec2 d,bool bare){return clamp(outfitRawPoint(p,d,bare),vec2(0.),sz-1.);}
// Shade each premultiplied source independently before blending. A mixed
// sealed/bare pixel is not a reliable skin sample during seal removal.
vec4 shadeArmLayer(vec4 arm,float exposure,float shade){
 if(arm.a>0.&&shade>0.)arm.rgb*=1.-.965*shade*skin(arm.rgb/arm.a)*exposure;
 return arm;
}
vec4 shadedArmSample(vec2 q){
 float order=.04+.52*clamp((571.-q.y)/(571.-352.5),0.,1.);
 float m=mk<=0.?0.:mk>=1.?1.:smoothstep(order-.035,order+.035,mk);
 float shade=smoothstep(0.,.55,ov)*max(1.-ms,entryRound);
 vec4 sealed=shadeArmLayer(L(q,23),range(q.y,490.,580.),shade);
 vec4 bare=shadeArmLayer(L(q,24),1.,shade);
 vec4 marked=shadeArmLayer(L(q,25),1.,shade);
 return mix(sealed,mix(bare,marked,m),seal);
}
vec4 armAt(vec2 p,vec2 d,bool bare){
 // One rigid translation for the entire forearm and hand, in both wardrobes.
 vec2 motion=p.x<270.?cuffLeft:cuffRight;
 vec2 q=clamp(p+motion,vec2(0.),sz-1.);
 if(q.y<347.||q.y>578.)return vec4(0.);
 return shadedArmSample(q);
}
// Independent lower-body composition. Tail flow never changes the coordinates of the pants/boots.
vec3 lowerComposite(vec2 p,vec2 coatQ,vec2 d){
 vec2 bodyQ=outfitPoint(p,d,true);
 // Source tails extend all the way to the side borders. Keep their intersection
 // with the crop attached to the border instead of replicating the edge texel.
 // Only horizontal tail coordinates in a 96px margin are affected.
 vec2 td=mix(d,tailDisplacement(p),smoothstep(465.,590.,p.y));
 vec2 raw=outfitRawPoint(p,td,false);
 float sideDistance=min(p.x,sz.x-1.-p.x);
 float edgeWeight=smoothstep(0.,96.,sideDistance);
 vec2 tailQ=vec2(p.x+(raw.x-p.x)*edgeWeight,clamp(raw.y,0.,sz.y-1.));
 vec4 rear=L(tailQ,27),body=L(bodyQ,26),left=L(tailQ,28),right=L(tailQ,29);
 vec3 c=rear.rgb+vec3(1.-rear.a);
 c=body.rgb+c*(1.-body.a);
 c=left.rgb+c*(1.-left.a);
 c=right.rgb+c*(1.-right.a);
 return c;
}
vec3 compositeOutfit(vec2 p,vec2 d,bool bare,vec4 arm){
 vec2 q=outfitPoint(p,d,bare);vec3 c=outfit(q,bare?6:0);
 if(!bare&&q.y>422.)c=mix(c,lowerComposite(p,q,d),smoothstep(422.,464.,q.y));
 // At the upper junction, the sleeve was flattened against white. Recompose
 // its fractional coverage over the arm instead of multiplying two cut edges.
 int front=bare?22:21;
 float sleeve=L(q,front).r;
 if(q.y>347.&&q.y<389.&&sleeve<.999){
   vec4 below=shadedArmSample(q+vec2(0.,4.));
   float above=L(q-vec2(0.,4.),front).r;
   if(below.a>.97&&above>.97){
     vec3 cloth=outfit(q-vec2(0.,4.),bare?6:0);
     // Recover the white matte contribution from the actual sleeve pixels.
     float white=clamp(dot(c-cloth,vec3(1.)-cloth)/max(dot(vec3(1.)-cloth,vec3(1.)-cloth),.001),0.,1.);
     vec3 armColor=mix(below.rgb/max(below.a,.001),arm.rgb/max(arm.a,.001),smoothstep(.88,1.,arm.a));
     // Only the internal seam is affected: both sides must have opaque support.
     return clamp(c+white*(armColor-vec3(1.)),0.,1.);
   }
 }
 arm*=1.-sleeve;
 return clamp(c*(1.-arm.a)+arm.rgb,0.,1.);
}
void main(){vec2 p=vec2(gl_FragCoord.x/renderScale-.5,sz.y-gl_FragCoord.y/renderScale-.5);vec2 d=displacement(p);vec3 c;if(coat<=0.)c=compositeOutfit(p,d,false,armAt(p,d,false));else if(coat>=1.)c=compositeOutfit(p,d,true,armAt(p,d,true));else c=mix(compositeOutfit(p,d,false,armAt(p,d,false)),compositeOutfit(p,d,true,armAt(p,d,true)),coat);outColor=vec4(c,1.);}`;
const compile=(kind,src)=>{const s=gl.createShader(kind);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
let quality=1;
const image=async name=>{const r=await fetch('assets/'+(quality===2&&name!=='flames.png'?'hd/':'')+name);if(!r.ok)throw Error(name+' indisponível');return createImageBitmap(await r.blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'});};
const binary=async name=>{let r=await fetch('assets/'+name);if(!r.ok)throw Error(name+' indisponível');return r.arrayBuffer();};
function texParams(target){gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);}
async function main(){if(!gl)throw Error('WebGL2 indisponível neste navegador.');const prog=gl.createProgram();gl.attachShader(prog,compile(gl.VERTEX_SHADER,VS));gl.attachShader(prog,compile(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);const uniforms=new Map();const u=n=>{if(!uniforms.has(n))uniforms.set(n,gl.getUniformLocation(prog,n));return uniforms.get(n);};
const pref=new URLSearchParams(location.search).get('quality');const forced=pref==='full'||pref==='hd';quality=pref==='sd'||pref==='lite'?1:forced?2:(navigator.connection?.saveData||((navigator.deviceMemory??4)<4)?1:2);if(gl.getParameter(gl.MAX_TEXTURE_SIZE)<1920)quality=1;
const canvas=$('out');const budget=createRenderBudget({maxScale:quality,adaptive:!forced});let rasterScale=quality;function resizeRaster(scale){rasterScale=scale;canvas.width=540*scale;canvas.height=960*scale;gl.viewport(0,0,canvas.width,canvas.height);gl.uniform1f(u('renderScale'),scale);}resizeRaster(quality);
const names=[...['0','1'].flatMap(i=>['marked','over','rup','skin'].map(n=>`${i}-${n}.png`)),'mask.png','reserve.png','iris.png','over.png','socket.png','weights.png','motion-guards.png','0-arm-under.png','1-arm-under.png','0-arm-front.png','1-arm-front.png','arms-sealed-pm.png','arms-bare-pm.png','arms-marked-pm.png','lower-body-pm.png','coat-center-pm.png','coat-left-pm.png','coat-right-pm.png'];const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function waitNavigation(){while(parent!==window&&parent.document.documentElement.hasAttribute('data-interaction-busy'))await wait(60);}
const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D_ARRAY,tex);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,gl.RGBA8,540*quality,960*quality,names.length);texParams(gl.TEXTURE_2D_ARRAY);gl.uniform1i(u('layers'),0);
async function loadLayers(){for(let i=0;i<names.length;i+=2){await waitNavigation();const batch=await Promise.allSettled(names.slice(i,i+2).map(image));try{for(let j=0;j<batch.length;j++){if(batch[j].status!=='fulfilled')throw batch[j].reason;await waitNavigation();gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i+j,540*quality,960*quality,1,gl.RGBA,gl.UNSIGNED_BYTE,batch[j].value);}}finally{for(const b of batch)if(b.status==='fulfilled')b.value.close();}await wait(0);}}
const [fl,buf,breath,face,tailBuf,tailRespBuf]=await Promise.all([image('flames.png'),binary('malha-corporal.i16.gz').then(b=>new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()),binary('modulacao-respiracao.f32'),binary('ancoragem-facial.f32'),binary('malha-caudas.i16.gz').then(b=>new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()),binary('modulacao-caudas.f32'),loadLayers()]);
await waitNavigation();
gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,fl);texParams(gl.TEXTURE_2D);fl.close();gl.uniform1i(u('flames'),1);
gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texStorage2D(gl.TEXTURE_2D,1,gl.RG32F,31,55);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.uniform1i(u('flow'),2);
gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texStorage2D(gl.TEXTURE_2D,1,gl.RG32F,31,55);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.uniform1i(u('tailFlow'),3);
const N=1196,K=31*55*2,track=new Int16Array(buf),br=new Float32Array(breath),f=new Float32Array(face),field=new Float32Array(K);if(track.length!==N*K||br.length!==N+K||f.length!==2*N)throw Error('Dimensões de movimento incompatíveis');
const tailTrack=new Int16Array(tailBuf),tailResp=new Float32Array(tailRespBuf),tailField=new Float32Array(K);if(tailTrack.length!==N*K||tailResp.length!==K)throw Error('Malha de caudas incompatível');
const engine=makeEngine(),clocks=makeClocks(N,60);clocks.sync(0);
const shared=window.fearnessSync=createSync();window.dispatchEvent(new Event('fearness-sync-ready'));
let config={target:'normal',visible:false,motion:true,mobile:false,face:'hidden',coat:true},configured=false,painted=false,target='normal',coatPos=0,coatTarget=0,elapsed=0,clock=0,last=performance.now(),raf=0;
const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
const running=()=>config.visible&&!document.hidden&&config.motion&&!config.suspended;
const reportState=()=>shared.state(engine.state,engine.active,engine.controls);
function requestDesired(){const t=routeTarget(target,ruptureReady(engine.controls));if(engine.route?.target===t||(!engine.active&&engine.state===t))return;engine.request(t);reportState();}
function wake(){if(!raf)raf=requestAnimationFrame(tick);}
let drawDeadline=0;
function tick(now){raf=0;if(!running())return;if(drawDeadline&&now+1<drawDeadline){wake();return;}const dt=Math.max(0,Math.min(.1,(now-last)/1000));last=now;drawDeadline=drawDeadline?Math.max(now,drawDeadline+1000/60):now+1000/60;const scale=budget.frame(now,config.mobile&&!engine.active&&config.face==='hidden'&&coatPos===coatTarget);if(scale!==rasterScale)resizeRaster(scale);render(dt);if(running())wake();}
function configure(next){const old=config;config={...config,...next};target=Object.hasOwn(STABLE_STATES,config.target)?config.target:'normal';coatTarget=config.coat===false?1:0;const first=!configured||!painted;configured=true;
 if(first||!config.motion||!config.visible){engine.manual(stableControls(target));coatPos=coatTarget;reportState();}else if(old.target!==target){requestDesired();}
 shared.play(running());if(!running()&&raf){cancelAnimationFrame(raf);raf=0;}if(old.suspended!==config.suspended||old.visible!==config.visible||old.motion!==config.motion){budget.reset();drawDeadline=0;last=performance.now();}if(painted&&!config.suspended&&(first||!config.motion||config.visible&&!old.visible))render(0);if(running())wake();
}
let lastMotion=null;
function sampleField(data,x,y){const gx=x*30/539,gy=y*54/959,ix=Math.floor(gx),iy=Math.floor(gy),a=gx-ix,b=gy-iy;return [0,1].map(c=>{const i=(iy*31+ix)*2+c;return (1-b)*((1-a)*data[i]+a*data[i+2])+b*((1-a)*data[i+62]+a*data[i+64]);});}
function render(dt){engine.advance(dt);if(!engine.active&&engine.state!==target)requestDesired();coatPos=coatTarget>coatPos?Math.min(coatTarget,coatPos+dt/.34):Math.max(coatTarget,coatPos-dt/.34);const c=engine.controls;elapsed+=dt;clock+=dt*60;const j=Math.floor(clock)%N;const p=motionProfile(c);clocks.set(0,p[0][0]/.75,p[0][1]/.85);clocks.advance(j);clocks.smoothAmps(dt);const b=clocks.phases[0],k=Math.floor(b),q=b-k,delta=((1-q)*br[k]+q*br[(k+1)%N])*clocks.amps[0]-br[j],fade=smooth((j-(N-31))/30);
for(let i=0;i<K;i++)field[i]=track[j*K+i]/16+br[N+i]*delta-fade*track[(N-1)*K+i]/16;
const tj=(j+1)%N, tf=clock-Math.floor(clock);for(let i=0;i<K;i++)tailField[i]=((1-tf)*tailTrack[j*K+i]+tf*tailTrack[tj*K+i])/32+tailResp[i]*delta;
gl.activeTexture(gl.TEXTURE3);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,31,55,gl.RG,gl.FLOAT,tailField);gl.activeTexture(gl.TEXTURE2);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,31,55,gl.RG,gl.FLOAT,field);const headResp=sampleField(br.subarray(N),260,120);const a=[f[j*2]-f[0]-fade*(f[(N-1)*2]-f[0])+headResp[0]*delta,f[j*2+1]-f[1]-fade*(f[(N-1)*2+1]-f[1])+headResp[1]*delta];const hl=sampleField(field,118,510),hr=sampleField(field,405,510);gl.uniform2f(u('anchor'),...a);gl.uniform2f(u('handLeft'),...hl);gl.uniform2f(u('handRight'),...hr);const cl=sampleField(field,119,359),cr=sampleField(field,405,359);gl.uniform2f(u('cuffLeft'),...cl);gl.uniform2f(u('cuffRight'),...cr);lastMotion={anchor:a,left:hl,right:hr,cuffLeft:cl,cuffRight:cr};gl.uniform1i(u('frame'),Math.floor(elapsed*60)%180);for(const [n,v] of Object.entries({seal:c.seal,iris:c.iris,ov:c.over,ms:c.mask,mk:c.marks,rr:c.rupReserve*(1-c.rupOver),ro:c.rupOver,entryRound:c.entryRound,coat:smooth(coatPos)}))gl.uniform1f(u(n),v);gl.drawArrays(gl.TRIANGLES,0,3);
reportState();shared.media(j,N,60,Math.floor(elapsed*60)%180);window.fearnessBodyDrawn=true;painted=true;window.siteEmbed?.drawn();}
window.modularBody={configure,snapshot:()=>shared.snapshot(),stats:()=>({quality:quality===2?'hd':'sd',rasterScale,renderFps:budget.fps,suspended:!!config.suspended,raster:[canvas.width,canvas.height],target,active:engine.active,coatProgress:smooth(coatPos),coat:coatTarget===0,sourceFrame:Math.floor(clock)%N,motion:lastMotion,controls:engine.controls,glError:gl.getError()})};
window.dispatchEvent(new Event('site-body-api-ready'));
render(0);if(gl.getError()!==gl.NO_ERROR)throw Error('Falha na primeira renderização WebGL');
document.addEventListener('visibilitychange',()=>{shared.play(running());budget.reset();drawDeadline=0;last=performance.now();if(running())wake();else if(raf){cancelAnimationFrame(raf);raf=0;}});if(running())wake();
}
main().catch(e=>{console.error(e);window.siteEmbed?.fail(e.message);});
