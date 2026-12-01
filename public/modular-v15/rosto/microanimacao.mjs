export function makeMicro(meta){
 const n=meta.frames,s=meta.samples;
 if(n!==560||meta.fps!==60||s.length!==n||!s.every(v=>v.length===4&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<=4)))throw Error('Dados de microanimação incompatíveis');
 return {sample(phase,eye=1,brow=1){const p=((phase%n)+n)%n,i=Math.floor(p),t=p-i;return s[i].map((v,j)=>(v*(1-t)+s[(i+1)%n][j]*t)*(j%2?brow:eye));}};
}
export function microGainForProfile(name){return name.startsWith('rupture')?0:1;}
