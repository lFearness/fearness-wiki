// Displacement tracks in native pixels. Neutral settings preserve the input video exactly.
export const GROUPS=['respiracao','cabelo','pelagem'];
export const wrap=(v,n)=>((v%n)+n)%n;
export function makeModel(meta,tracks){
 const n=meta.frames,k=meta.grid[0]*meta.grid[1]*2,q=meta.quantization;
 for(const t of tracks)if(!(t instanceof Int16Array)||t.length!==n*k)throw Error('Dados de modulação incompatíveis');
 const sample=(track,phase,j)=>{phase=wrap(phase,n);const i=Math.floor(phase),t=phase-i;return (track[i*k+j]*(1-t)+track[((i+1)%n)*k+j]*t)/q;};
 return {meta,k,fields(frame,phases,amps,base=new Float32Array(k),delta=new Float32Array(k)){
 for(let j=0;j<k;j++){base[j]=tracks[0][frame*k+j]/q;let d=0;for(let g=0;g<3;g++)d+=amps[g]*sample(tracks[g+1],phases[g],j)-tracks[g+1][frame*k+j]/q;delta[j]=d;}return {base,delta};}};
}
export function makeClock(n,fps){let last=null;const phase=[0,0,0],rate=[1,1,1],amp=[1,1,1],targetRate=[1,1,1],targetAmp=[1,1,1];return {phase,rate,amp,targetRate,targetAmp,set(i,r,a){targetRate[i]=Math.max(.4,Math.min(2,r));targetAmp[i]=Math.max(0,Math.min(1.5,a));},sync(f){last=f;phase.fill(f);},advance(f){if(last===null){this.sync(f);return;}const d=wrap(f-last,n);if(d>n/2){this.sync(f);return;}for(let i=0;i<3;i++){const dt=d/fps,k=1-Math.exp(-dt*9),old=rate[i];rate[i]+=(targetRate[i]-rate[i])*k;if(Math.abs(rate[i]-targetRate[i])<1e-6)rate[i]=targetRate[i];const mean=dt?targetRate[i]+(old-targetRate[i])*k/(9*dt):rate[i];phase[i]=wrap(phase[i]+mean*d,n);}last=f;},smooth(dt){let changed=false;for(let i=0;i<3;i++){const old=amp[i];amp[i]+=(targetAmp[i]-amp[i])*(1-Math.exp(-10*dt));if(Math.abs(amp[i]-targetAmp[i])<.0001)amp[i]=targetAmp[i];changed ||= old!==amp[i];}return changed;}};}
export function pack(field,out=new Uint8Array(field.length*2)){for(let j=0;j<field.length;j++){const z=Math.max(0,Math.min(65535,Math.round(field[j]*256)+32768));out[j*2]=z>>8;out[j*2+1]=z&255;}return out;}
export async function loadModel(){const meta=await fetch('dados/modulacao-facial.json').then(r=>{if(!r.ok)throw Error('Manifesto ausente');return r.json();});const tracks=await Promise.all(meta.tracks.map(async n=>{const r=await fetch(`dados/face-${n}.i16.gz`);if(!r.ok)throw Error('Campo ausente: '+n);return new Int16Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());}));return makeModel(meta,tracks);}
