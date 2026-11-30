import {mediaTimeout} from './MediaLoader.js';
import {ruptureEffects,markReveal,socketReference,RUPTURE_FRAMES,SEAM_START} from './ruptureEffects.js';
import {fieldFrame,loadSilhouettes,identityGrid,identityOffsets} from './ElementSilhouette.js';
import {ElementMesh,meshPoint} from './ElementMesh.js';
import {stageBuffer,STAGE_WIDTH,STAGE_HEIGHT,STAGE_LOGICAL_WIDTH as W,STAGE_LOGICAL_HEIGHT as H,STAGE_SCALE as S} from './StageSurface.js';
const clamp=x=>Math.max(0,Math.min(1,x));export const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const base='assets/elements/';
const get=async n=>{const ac=new AbortController();try{return await mediaTimeout((async()=>{const r=await fetch(base+n,{cache:'no-cache',signal:ac.signal});if(!r.ok)throw Error('Dados de transição indisponíveis: '+n);return r.json()})(),12000)}finally{ac.abort()}};
const img=async n=>{const i=new Image();i.src=base+n;await mediaTimeout(i.decode(),12000);return i};
let rupturePromise,geometryPromise;const shadowMasks=new Map(),shadowMeshes=new Map(),shadowAtlases=new Map();
let eyesPromise,mapsPromise;
const eyeData=()=>eyesPromise??=(get('eyes.json').catch(e=>{eyesPromise=null;throw e}));
const mapData=()=>mapsPromise??=(get('maps.json').catch(e=>{mapsPromise=null;throw e}));
const shared=(cache,k,task)=>{if(!cache.has(k))cache.set(k,task().catch(e=>{cache.delete(k);throw e}));return cache.get(k);};
const shadowGeometry=async(a,b)=>{if(a===6&&b===7)return null;const [A,B]=await Promise.all([a,b].map(k=>shared(shadowMeshes,k,()=>get(`shadow-mesh-${k}.json`))));return {grid:A.grid,mesh:{[a]:A.mesh,[b]:B.mesh}};};
const memo=(kind,task)=>rupturePromise??=(task().catch(e=>{rupturePromise=null;throw e}));
const geometry=()=>geometryPromise??=(get('rupture-tracks.json').catch(e=>{geometryPromise=null;throw e}));
const getMask=k=>{if(!shadowMasks.has(k))shadowMasks.set(k,get('m'+k+'.json').catch(e=>{shadowMasks.delete(k);throw e}));return shadowMasks.get(k)};
export const loadShadow=async(a,b)=>{const family=a===6?'rupture':'normal';const [eyes,maps,atlas,ma,mb,track,fields]=await Promise.all([eyeData(),mapData(),shared(shadowAtlases,family,()=>img(`flames-${family}.png`)),getMask(a),getMask(b),shadowGeometry(a,b),loadSilhouettes([a,b])]);return {eyes,maps,[family]:atlas,track,fields,masks:{[a]:ma,[b]:mb}}};
export const loadRupture=()=>memo('rupture',async()=>{const [track,meta,eyes,support,fields,...images]=await Promise.all([geometry(),get('rupture-elements.json'),eyeData(),get('mark-support.json'),loadSilhouettes([1,5,2,'5-rupture']),...['left','right','chest','neck'].map(n=>img('mark-'+n+'.webp')),...[0,1,2,3,4].map(n=>img('mask-'+n+'.webp'))]);return {track,meta,eyes,support,fields,marks:images.slice(0,4),atlas:images.slice(4)}});

function reset(ctx){ctx.setTransform(S,0,0,S,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'}
function draw(ctx,v){ctx.drawImage(v,0,0,W,H)}
const fields=(d,fs,a,b)=>[fieldFrame(d.fields[a],a,fs[a]),fieldFrame(d.fields[b],b,fs[b])];
function contourPath(ctx,cs){ctx.beginPath();for(const c of cs){if(c.length<6)continue;ctx.moveTo(c[0]*2,c[1]*2);for(let i=2;i<c.length;i+=2)ctx.lineTo(c[i]*2,c[i+1]*2);ctx.closePath()}}
function fill(ctx,cs,a){if(a<=0)return;ctx.globalAlpha=a;ctx.fillStyle='#000';contourPath(ctx,cs);ctx.fill('evenodd');ctx.globalAlpha=1;}
const outer=[[0,'rgba(112,42,255,.93)'],[.27,'rgba(100,20,255,.82)'],[.52,'rgba(97,0,255,.42)'],[.78,'rgba(97,0,255,.12)'],[1,'rgba(97,0,255,0)']],core=[[0,'rgba(255,250,255,1)'],[.32,'rgba(255,250,255,.99)'],[.55,'rgba(255,250,255,.83)'],[.85,'rgba(255,250,255,.2)'],[1,'rgba(255,250,255,0)']];
function glow(ctx,x,y,rx,ry,stops,alpha){if(alpha<=0)return;ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);const g=ctx.createRadialGradient(0,0,0,0,0,1);for(const [p,c] of stops)g.addColorStop(p,c);ctx.globalAlpha=alpha;ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();}
function flame(ctx,data,k,f,a,j,anchors=null){if(a<=0)return;const pts=anchors??data.eyes[k][f],r=k===6||k===7,s=.75*(.55+.45*a),z=.4+.6*a;for(const [x,y] of pts)glow(ctx,x,y,35*z,29*z,outer,a**.9);ctx.globalAlpha=a**.8;for(let q=0;q<2;q++){const [x,y]=pts[q],n=Math.max(0,Math.min(47,j))*2+q;ctx.drawImage(r?data.rupture:data.normal,(n%12)*112,Math.floor(n/12)*112,112,112,x-56*s,y-72*s,112*s,112*s)}ctx.globalAlpha=1;ctx.save();ctx.globalCompositeOperation='screen';for(const [x,y] of pts)glow(ctx,x,y,17*(.45+.55*a),14*(.45+.55*a),core,a**.95);ctx.restore()}
const affine=(ctx,M)=>ctx.transform(M[0][0],M[1][0],M[0][1],M[1][1],M[0][2],M[1][2]);
const point=(M,x,y)=>[M[0][0]*x+M[0][1]*y+M[0][2],M[1][0]*x+M[1][1]*y+M[1][2]];
// Keep the original textures and the per-frame skin support. Feather the moving
// front in reference coordinates, with no sudden opaque strip on its first frame.
function marks(ctx,d,f,t,overload=false){ctx.save();contourPath(ctx,d.support[f]);ctx.clip('evenodd');for(const [i,m] of d.meta.marks.entries()){
 const {p,front,feather,envelope}=markReveal(m,t,overload);if(p<=0)continue;
 const [x,y,X,Y]=m.box;ctx.save();affine(ctx,d.track.tracks[f][m.region]);const im=d.marks[i];
 if(p>=1){ctx.drawImage(im,x,y,X-x,Y-y);}else{
  const strip=(lo,hi,alpha)=>{lo=Math.max(y,lo);hi=Math.min(Y,hi);if(hi<=lo||alpha<=0)return;ctx.globalAlpha=alpha*envelope;ctx.drawImage(im,0,(lo-y)/(Y-y)*im.height,im.width,(hi-lo)/(Y-y)*im.height,x,lo,X-x,hi-lo);};
  const lo=front-feather/2,hi=front+feather/2;strip(hi,Y,1);
  const n=8;for(let j=0;j<n;j++)strip(lo+j*feather/n,lo+(j+1)*feather/n,smooth((j+.5)/n));
 }ctx.restore();}ctx.restore();}
function bone(ctx,d,f,fx){const k=fx.maskFrame;if(k===0)return;const m=d.meta.mask,cell=k%12;ctx.save();affine(ctx,d.track.tracks[f][0]);ctx.drawImage(d.atlas[Math.floor(k/12)],(cell%4)*m.pixelW,Math.floor(cell/4)*m.pixelH,m.pixelW,m.pixelH,m.x,m.y,m.w,m.h);ctx.restore();}
const globeHalo=[[0,'rgba(100,14,255,.94)'],[.75/2.2,'rgba(100,14,255,.9)'],[1.1/2.2,'rgba(100,14,255,.58)'],[1.65/2.2,'rgba(100,14,255,.14)'],[1,'rgba(100,14,255,0)']];
const globeCore=[[0,'rgba(255,255,255,1)'],[.38/1.12,'rgba(255,255,255,1)'],[.62/1.12,'rgba(255,255,255,.9)'],[.85/1.12,'rgba(255,255,255,.32)'],[1,'rgba(255,255,255,0)']];
const center=pts=>pts[0].map((x,i)=>(x+pts[1][i])*.5);
function globes(ctx,d,fs,fx){const {travel:u,radius:rad,alpha:a}=fx.globe;if(a<=0)return;
 const f=fs[5],M=d.track.tracks[f][0],sockets=socketReference.map(q=>point(M,...q));
 const {grid,mesh}=d.track;ctx.save();ctx.globalCompositeOperation='screen';
 for(let i=0;i<2;i++){const [x,y]=meshPoint(grid,mesh[1][fs[1]],mesh[5][f],d.eyes[1][fs[1]][i]),q=sockets[i],cx=x*(1-u)+q[0]*u,cy=y*(1-u)+q[1]*u;
  glow(ctx,cx,cy,rad*2.2,rad*.84*2.2,globeHalo,a);glow(ctx,cx,cy,rad*1.12,rad*.84*1.12,globeCore,a);}
 ctx.restore();}
export class ElementPainter {
 constructor(surface){this.surface=surface;this.canvas=stageBuffer();this.ctx=this.canvas.getContext('2d',{alpha:false});this.work=stageBuffer();this.wc=this.work.getContext('2d',{alpha:false});if(!this.ctx||!this.wc)throw Error('Canvas indisponível');this.other=null;this.oc=null;this.mesh=null;}
 prepareRupture(){this.mesh??=new ElementMesh();if(!this.other){this.other=stageBuffer();this.oc=this.other.getContext('2d',{alpha:false});if(!this.oc)throw Error('Canvas indisponível');}}
 begin(){for(const c of [this.canvas,this.work,this.other,this.mesh?.canvas])if(c&&(c.width!==STAGE_WIDTH||c.height!==STAGE_HEIGHT)){c.width=STAGE_WIDTH;c.height=STAGE_HEIGHT;}}
 show(){if(!this.surface.present(this.canvas,'elements'))throw Error('Superfície de apresentação indisponível');}
 hide(){this.surface.release('elements');/* The shared visible surface is never resized or cleared here. */}
 shadow(d,vs,fs,a,b,p){
  const ctx=this.ctx;reset(ctx);
  if(p<=0||p>=1){draw(ctx,vs[p<=0?a:b]);this.show();return;}
  const strength=smooth(p<.5?p*2:(1-p)*2),j=Math.min(47,Math.floor(p*48));
  const mix=smooth((p-.38)/.24);
  const layer=(c,k)=>{reset(c);draw(c,vs[k]);const [body,skin]=d.masks[k][fs[k]];fill(c,body,.96*strength);fill(c,skin,.83*smooth(strength*2.4));};
  if(mix<=0||mix>=1){const k=mix<=0?a:b;layer(ctx,k);flame(ctx,d,k,fs[k],strength,j);}
  else{
   this.prepareRupture();layer(this.wc,a);layer(this.oc,b);
   const tr=d.track;const pa=d.eyes[a][fs[a]],pb=d.eyes[b][fs[b]];
   // Rupture loops share one frame/geometry. Conventional loops use the measured mesh.
   if(a===6)draw(ctx,this.mesh.mix(this.work,this.other,identityGrid,identityOffsets,identityOffsets,mix,mix,0,0,fields(d,fs,a,b)));
   else draw(ctx,this.mesh.mix(this.work,this.other,tr.grid,tr.mesh[a][fs[a]],tr.mesh[b][fs[b]],mix,mix,0,0,fields(d,fs,a,b)));
   const anchors=pa.map((q,i)=>{
    if(a===6)return q.map((x,k)=>x*(1-mix)+pb[i][k]*mix);
    const A=tr.mesh[a][fs[a]],B=tr.mesh[b][fs[b]],aa=meshPoint(tr.grid,A,B,q,mix),bb=meshPoint(tr.grid,B,A,pb[i],1-mix);
    return aa.map((x,k)=>x*(1-mix)+bb[k]*mix);
   });
   flame(ctx,d,a,fs[a],strength,j,anchors);
  }this.show();
 }
 rupture(d,vs,fs,source,p){const ctx=this.ctx,t=p*RUPTURE_FRAMES;reset(ctx);
  if(p<=0){draw(ctx,vs[source]);this.show();return}if(p>=1){draw(ctx,vs[2]);this.show();return}
  this.mesh??=new ElementMesh();const f=fs[5],r=fs[2],mesh=d.track.mesh,grid=d.track.grid,fx=ruptureEffects(t,source===1),work=this.wc;
  reset(work);draw(work,vs[5]);marks(work,d,f,t,source===1);
  if(source===1&&t<SEAM_START){
   const headCenters=[...center(d.eyes[1][fs[1]]),...center(d.eyes[5][f])];
   const m=this.mesh.mix(vs[1],this.work,grid,mesh[1][fs[1]],mesh[5][f],0,smooth(t/13),1,t,fields(d,fs,1,5),{headCenters,overloadFx:[fx.seal,fx.bodyFront,fx.eyeFade,fx.faceRelease]});
   draw(ctx,m);bone(ctx,d,f,fx);globes(ctx,d,fs,fx);
  }else{
   bone(work,d,f,fx);
   if(fx.seam>0){const a=fx.seam,m=this.mesh.mix(this.work,vs[2],grid,mesh[5][f],d.track.seamMesh[2][r],a,a,2,t,[fieldFrame(d.fields['5-rupture'],5,f),fieldFrame(d.fields[2],2,r)]);draw(ctx,m)}else draw(ctx,this.work);
  }this.show();}
 destroy(){this.hide();this.mesh?.destroy();this.canvas.width=1;this.canvas.height=1;this.work.width=1;this.work.height=1;if(this.other){this.other.width=1;this.other.height=1;}}
}
