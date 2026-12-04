// Continuous phase clocks and measured motion model. No video seek on parameter changes.
export const GROUPS=['respiracao','cabelo','pelagem'];
export const PRESETS={normal:[[.75,.85],[1,1],[1,1]],sobrecarga:[[1.5,.85],[1,1],[1,1]],rupture:[[.75,1.2],[1,1],[1,1]],'rupture-sobrecarga':[[1.5,1.2],[1,1],[1,1]]};
export const wrap=(x,n)=>((x%n)+n)%n;
// The measured source has a shallow turnaround at the 1196-frame seam.
// Correct only the desired respiration, not the source tracking/subtraction.
// C2 compact bump: zero value, slope and curvature at the untouched edges.
export function correctedBreath(signal){
 const n=signal.length,out=new Float32Array(signal);
 if(n!==1196)return out; // calibrated only for the current body source
 const center=3,radius=130,target=-1.38,depth=Math.max(0,signal[center]-target);
 for(let i=0;i<n;i++){
   const d=wrap(i-center+n/2,n)-n/2;
   const u=Math.max(0,1-(d/radius)**2);
   out[i]=signal[i]-depth*u*u*u;
 }
 return out;
}
export function makeModel(meta,body,residual){
 const n=meta.frames,[gw,gh]=meta.grid,k=gw*gh*2;
 if(body.length!==n+k||residual.length!==2*n*k)throw Error('Dimensões da modulação incompatíveis');
 const signal=body.subarray(0,n),field=body.subarray(n),breath=correctedBreath(signal);
 const sample=(a,t,stride,j=0,off=0)=>{t=wrap(t,n);const i=Math.floor(t),q=t-i;return a[off+i*stride+j]*(1-q)+a[off+((i+1)%n)*stride+j]*q;};
 return {n,gw,gh,k,signal,breath,field,residual,delta(source,phases,amps,out=new Float32Array(k)){
   const b=sample(breath,phases[0],1)*amps[0]-sample(signal,source,1);
   for(let j=0;j<k;j++){let v=field[j]*b;for(let g=0;g<2;g++){const off=g*n*k;v+=sample(residual,phases[g+1],k,j,off)*amps[g+1]-sample(residual,source,k,j,off);}out[j]=v;}
   return out;
 }};
}
export function makeClocks(n,fps){let source=null;const phases=[0,0,0],rates=[1,1,1],amps=[1,1,1],targetRates=[1,1,1],targetAmps=[1,1,1];
 const set=(g,r,a)=>{targetRates[g]=Math.max(.4,Math.min(2,r));targetAmps[g]=Math.max(.4,Math.min(1.75,a));};
 const sync=i=>{source=wrap(i,n);phases.fill(source);};
 const advance=i=>{i=wrap(i,n);if(source===null){sync(i);return;}const d=wrap(i-source,n);if(d>n/2){sync(i);return;}const dt=d/fps;
   for(let g=0;g<3;g++){const old=rates[g];const k=1-Math.exp(-dt*9);rates[g]+=(targetRates[g]-rates[g])*k; if(Math.abs(rates[g]-targetRates[g])<1e-6)rates[g]=targetRates[g];const meanRate=dt>0?targetRates[g]+(old-targetRates[g])*k/(dt*9):rates[g];phases[g]=wrap(phases[g]+d*meanRate,n);if(rates[g]===1&&Math.abs(wrap(phases[g]-i+n/2,n)-n/2)<1e-7)phases[g]=i;}source=i;
 };
 const smoothAmps=dt=>{let changed=false;for(let g=0;g<3;g++){let a=amps[g];amps[g]+=(targetAmps[g]-a)*(1-Math.exp(-dt*10));if(Math.abs(amps[g]-targetAmps[g])<.0001)amps[g]=targetAmps[g];changed ||= amps[g]!==a;}return changed;};
 return {get source(){return source;},phases,rates,amps,targetRates,targetAmps,set,sync,advance,smoothAmps};
}
// Two 16-bit fixed point channels, encoded as normalized RGBA8. Linear interpolation
// of both bytes reconstructs linear interpolation of the encoded displacement.
export function packDisplacement(field,out=new Uint8Array(field.length*2)){
 for(let j=0;j<field.length;j++){const v=Math.max(0,Math.min(65535,Math.round(field[j]*256)+32768));out[2*j]=v>>>8;out[2*j+1]=v&255;}return out;
}
