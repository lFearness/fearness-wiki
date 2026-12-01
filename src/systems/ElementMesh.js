import {FIELD_WIDTH,FIELD_HEIGHT,FIELD_SIZE} from './ElementSilhouette.js';
// GPU: uma malha de pose compartilhada, duas texturas, sem leitura de pixels.
// A mistura curta usa uma única geometria interpolada, em vez de dois corpos deslocados.
const vs=`attribute vec2 position;attribute vec2 uvA;attribute vec2 uvB;varying vec2 a,b,pos;void main(){a=uvA;b=uvB;pos=position;gl_Position=vec4(position.x*2.0-1.0,1.0-position.y*2.0,0.0,1.0);}`;
const fs=`precision highp float;uniform sampler2D texA,texB,shapeA,shapeB;uniform float blend,mode,t,hasShape;uniform vec4 headCenters,overloadFx;varying vec2 a,b,pos;float s(float x){return smoothstep(0.0,1.0,x);}float box(vec2 q,vec4 r,float edge){return s(min(min(q.x-r.x,r.z-q.x),min(q.y-r.y,r.w-q.y))/edge);}void main(){vec3 A=texture2D(texA,a).rgb,B=texture2D(texB,b).rgb;float f=blend;if(mode>0.5&&mode<1.5){vec2 q=b*vec2(540.,960.);float arms=max(box(q,vec4(57.,320.,179.,590.),8.),box(q,vec4(348.,320.,475.,590.),8.));float seal=s((overloadFx.x-clamp((570.-q.y)/230.,0.,1.)+.07)/.14)*arms*s(t/3.);
 float wave=s((q.y-overloadFx.y)/75.+.5);
 // Face follows the actual eyes. No opaque rectangular patch or premature reveal.
 vec2 h=q-headCenters.zw;float face=1.-smoothstep(.78,1.12,length((h-vec2(0.,10.))/vec2(56.,47.)));
 wave*=1.-face*(1.-overloadFx.w);
 // Extinguish only the existing luminous pixels; retain the original shadow/hair.
 vec2 e=a*vec2(540.,960.)-headCenters.xy;
 float eyeZone=1.-smoothstep(.85,1.15,length(e/vec2(83.,50.)));
 float purple=smoothstep(.012,.075,A.b-A.g);
 float whiteZone=1.-smoothstep(.72,1.10,length(e/vec2(60.,34.)));
 float white=smoothstep(.20,.65,max(max(A.r,A.g),A.b));
 float extinguish=max(eyeZone*purple,whiteZone*white)*overloadFx.z;
 A=mix(A,min(A,vec3(.025)),extinguish);
 float warm=s((B.r-B.b-.02)/.08);float lum=dot(B,vec3(.299,.587,.114));vec3 dark=vec3(lum*.18+.006);B=mix(B,dark,arms*warm*(1.-wave));f=max(wave,seal);}vec3 color=mix(A,B,f);
// Never generate a second silhouette by mixing foreground with white background.
// The distance field defines ONE contour. Color is obtained only from valid foreground.
if(hasShape>0.5&&f>0.001&&f<0.999){
 float da=(texture2D(shapeA,a).r*255.-128.)*.25,db=(texture2D(shapeB,b).r*255.-128.)*.25;
 float wa=(1.-f)*smoothstep(-1.5,1.5,da),wb=f*smoothstep(-1.5,1.5,db);
 float diff=length(A-B);float interior=smoothstep(1.,5.,min(da,db));
 // On incompatible interior linework choose a coherent region, not two translucent strokes.
 float phase=0.5+0.12*(pos.y-0.5)+0.035*abs(pos.x-0.5);
 float owner=smoothstep(phase-.025,phase+.025,f);
 float conflict=smoothstep(.12,.30,diff)*interior;
 if(mode>0.5&&mode<1.5)conflict*=smoothstep(.38,.55,pos.y);
 vec3 solid=mix(A,B,clamp(wb/max(wa+wb,.00001),0.,1.));
 solid=mix(solid,mix(A,B,owner),conflict);
 float sd=mix(da,db,f);float coverage=smoothstep(-.8,.8,sd);
 vec3 single=mix(vec3(1.),solid,coverage);
 // Mode 2 now supplies the complete composed silhouette, including horns.
 // Retain original fine details when two estimated contours already agree.
 float region=1.;
 float disagreement=smoothstep(1.,4.,abs(da-db));
 float boundary=1.-smoothstep(5.,12.,abs(sd));
 float split=smoothstep(0.,2.,max(da,db))*(1.-smoothstep(-2.,0.,min(da,db)));
 float envelope=smoothstep(0.,.08,f)*(1.-smoothstep(.92,1.,f));
 color=mix(color,single,region*envelope*max(max(disagreement*boundary,split),conflict));
}
// Final Rupture seam: keep one set of high-frequency strokes. The slow
// color transition may blend illumination, but never two sets of linework.
if(mode>1.5 && f>0.001 && f<0.999){
 vec2 px=vec2(2.5/540.,2.5/960.);
 vec3 lowA=(texture2D(texA,a+vec2(px.x,0.)).rgb+texture2D(texA,a-vec2(px.x,0.)).rgb+texture2D(texA,a+vec2(0.,px.y)).rgb+texture2D(texA,a-vec2(0.,px.y)).rgb+2.*A)/6.;
 vec3 lowB=(texture2D(texB,b+vec2(px.x,0.)).rgb+texture2D(texB,b-vec2(px.x,0.)).rgb+texture2D(texB,b+vec2(0.,px.y)).rgb+texture2D(texB,b-vec2(0.,px.y)).rgb+2.*B)/6.;
 float phase=.44+.16*pos.y+.04*abs(pos.x-.5);
 float owner=smoothstep(phase-.035,phase+.035,f);
 vec3 detail=clamp(mix(lowA,lowB,f)+mix(A-lowA,B-lowB,owner),0.,1.);
 // Use a coherent aligned head; the seam field includes the procedural mask.
 // Switch the aligned head as one region, rather than blending two horns.
 float head=(1.-smoothstep(.158,.215,pos.y))*smoothstep(.25,.33,pos.x)*(1.-smoothstep(.67,.75,pos.x));
 float headOwner=smoothstep(.42,.48,f);
 detail=mix(detail,mix(A,B,headOwner),head);
 float da=(texture2D(shapeA,a).r*255.-128.)*.25,db=(texture2D(shapeB,b).r*255.-128.)*.25;
 float interior=smoothstep(1.,5.,min(da,db));
 float envelope=smoothstep(0.,.08,f)*(1.-smoothstep(.92,1.,f));
 // Retain the single contour computed above outside the interior.
 color=mix(color,detail,envelope*interior);
}
gl_FragColor=vec4(color,1.);}`;
export function meshVertices(grid,da,db,geometry){const [xs,ys]=grid,cols=xs.length;const points=[];for(let j=0;j<ys.length;j++)for(let i=0;i<cols;i++){const k=j*cols+i;const x=i===cols-1?540:xs[i],y=j===ys.length-1?960:ys[j];const a=[(x+da[k][0])/540,(y+da[k][1])/960],b=[(x+db[k][0])/540,(y+db[k][1])/960];points.push([a[0]*(1-geometry)+b[0]*geometry,a[1]*(1-geometry)+b[1]*geometry,...a,...b]);}const data=[];for(let j=0;j<ys.length-1;j++)for(let i=0;i<cols-1;i++){const k=j*cols+i;for(const n of [k,k+1,k+cols,k+1,k+cols+1,k+cols])data.push(...points[n]);}return data;}
// Locate an actual point in the source triangle, then transfer its barycentric
// weights to the destination. Effects and texture share exactly the same geometry.
export function meshPoint(grid,A,B,xy,geometry=1){
 const [xs,ys]=grid,cols=xs.length;
 const pt=(d,k)=>{const i=k%cols,j=Math.floor(k/cols);return [(i===cols-1?540:xs[i])+d[k][0],(j===ys.length-1?960:ys[j])+d[k][1]];};
 for(let j=0;j<ys.length-1;j++)for(let i=0;i<cols-1;i++){
  const k=j*cols+i;
  for(const tri of [[k,k+1,k+cols],[k+1,k+cols+1,k+cols]]){
   const [a,b,c]=tri.map(n=>pt(A,n)),x=b[0]-a[0],y=b[1]-a[1],u=c[0]-a[0],v=c[1]-a[1],det=x*v-y*u;
   const dx=xy[0]-a[0],dy=xy[1]-a[1],w1=(dx*v-dy*u)/det,w2=(x*dy-y*dx)/det,w0=1-w1-w2;
   if(Math.min(w0,w1,w2)<-1e-6)continue;
   const dest=tri.map(n=>pt(B,n)),weights=[w0,w1,w2];return xy.map((z,q)=>z*(1-geometry)+geometry*dest.reduce((sum,p,h)=>sum+p[q]*weights[h],0));
  }
 }
 return [...xy];
}
export class ElementMesh {
 constructor(){this.canvas=document.createElement('canvas');this.canvas.width=1440;this.canvas.height=2560;const gl=this.gl=this.canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:true});if(!gl||gl.getParameter(gl.MAX_TEXTURE_SIZE)<2560)throw Error('WebGL indisponível na resolução original');const sh=(type,code)=>{const s=gl.createShader(type);gl.shaderSource(s,code);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};const pr=this.pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,vs));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT)?.precision?fs:fs.replace("precision highp float","precision mediump float")));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));gl.useProgram(pr);this.buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);for(const [i,n] of ['position','uvA','uvB'].entries()){const k=gl.getAttribLocation(pr,n);gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,2,gl.FLOAT,false,24,i*8)}this.tex=[0,1].map((i)=>{const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.uniform1i(gl.getUniformLocation(pr,i?'texB':'texA'),i);return tex});this.shapes=[2,3].map((i)=>{const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,FIELD_WIDTH,FIELD_HEIGHT,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,new Uint8Array(FIELD_SIZE).fill(255));gl.uniform1i(gl.getUniformLocation(pr,i===2?'shapeA':'shapeB'),i);return tex});this.u=Object.fromEntries(['blend','mode','t','hasShape','headCenters','overloadFx'].map(n=>[n,gl.getUniformLocation(pr,n)]));}
 mix(A,B,grid,da,db,alpha,geometry=alpha,mode=0,t=0,fields=null,effects=null){const gl=this.gl;if(gl.isContextLost())throw Error('Contexto gráfico perdido');const data=meshVertices(grid,da,db,geometry);gl.viewport(0,0,1440,2560);gl.useProgram(this.pr);gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STREAM_DRAW);[A,B].forEach((img,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,this.tex[i]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)});if(fields){for(let i=0;i<2;i++){if(fields[i].length!==FIELD_SIZE)throw Error('Campo de silhueta inválido');gl.activeTexture(gl.TEXTURE0+2+i);gl.bindTexture(gl.TEXTURE_2D,this.shapes[i]);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,FIELD_WIDTH,FIELD_HEIGHT,gl.LUMINANCE,gl.UNSIGNED_BYTE,fields[i]);}}if(mode===1&&!effects)throw Error("Efeitos de Sobrecarga ausentes");if(effects){gl.uniform4fv(this.u.headCenters,effects.headCenters);gl.uniform4fv(this.u.overloadFx,effects.overloadFx);}gl.uniform1f(this.u.hasShape,fields?1:0);gl.uniform1f(this.u.blend,alpha);gl.uniform1f(this.u.mode,mode);gl.uniform1f(this.u.t,t);gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,data.length/6);if(gl.getError()!==gl.NO_ERROR)throw Error('Falha na composição gráfica');return this.canvas;}
 destroy(){const g=this.gl;[...this.tex,...this.shapes].forEach(t=>g.deleteTexture(t));g.deleteBuffer(this.buf);g.deleteProgram(this.pr);g.getExtension('WEBGL_lose_context')?.loseContext();}
}
