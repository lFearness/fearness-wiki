import alignment from './data/stageAlignment.js';
// Registration measured on the shared garment of the actual body videos.
// Loops keep a constant transform so that the original breathing is preserved.
// Reverse clips use exactly the same spatial curve in reverse time.
const reverseFrames={9:84,11:180,13:180,15:198,17:93,19:93};
export function stageFraming(index,time=0){
 if(reverseFrames[index]){time=(reverseFrames[index]-1)/60-time;index--;}
 const rows=alignment[index];if(!rows?.length)return {sx:1,sy:1,dx:0,dy:0};
 const t=Math.max(0,time),last=rows[rows.length-1];let a=rows[0],b=a;
 if(t>=last[0])a=b=last;else if(rows.length>1){let k=0;while(k+1<rows.length-1&&rows[k+1][0]<=t)k++;a=rows[k];b=rows[k+1];}
 const f=a===b?0:Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0])));const lerp=i=>a[i]+(b[i]-a[i])*f;
 return {sx:lerp(1),sy:lerp(2),dx:lerp(3),dy:lerp(4)};
}
// Preserve the complete source rectangle. Only the narrow peripheral bands
// absorb the affine correction; no zoom/crop, black borders or uncovered pixels.
export function frameBands(f){
 const xs=[0,.09,.91,1],ys=[0,.015,.99,1];
 const map=(a,s,d)=>[0,Math.max(.005,Math.min(.22,a[1]*s+d)),Math.min(.995,Math.max(.78,a[2]*s+d)),1];
 return {xs,ys,xd:map(xs,f.sx,f.dx),yd:map(ys,f.sy,f.dy)};
}
export function drawAlignedFrame(ctx,v,index,time,x,y,w,h){
 const f=stageFraming(index,time);
 // O enquadramento dos corpos já foi corrigido nos arquivos originais.
 if(f.sx===1&&f.sy===1&&f.dx===0&&f.dy===0){ctx.drawImage(v,0,0,v.videoWidth,v.videoHeight,Math.round(x),Math.round(y),Math.round(x+w)-Math.round(x),Math.round(y+h)-Math.round(y));return;}
 const {xs,ys,xd,yd}=frameBands(f);
 const X=xd.map(n=>Math.round(x+n*w)),Y=yd.map(n=>Math.round(y+n*h));
 for(let j=0;j<3;j++)for(let i=0;i<3;i++){
  const dw=X[i+1]-X[i],dh=Y[j+1]-Y[j];if(dw<=0||dh<=0)continue;
  ctx.drawImage(v,xs[i]*v.videoWidth,ys[j]*v.videoHeight,(xs[i+1]-xs[i])*v.videoWidth,(ys[j+1]-ys[j])*v.videoHeight,X[i],Y[j],dw,dh);
 }
}
// Native fallback is deliberately unscaled: never crop a body if Canvas fails.
export function applyNativeFraming(v){v.style.transform='none';v.style.objectFit='contain';}
