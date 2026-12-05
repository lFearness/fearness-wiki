// In the integrated renderer, hair and fur are at the source frame and unit amplitude.
// Their contributions cancel exactly; don't load or evaluate the unused fields.
export function makeIntegratedModel(meta,baseTrack,breathTrack){
 const n=meta.frames,k=meta.grid[0]*meta.grid[1]*2,q=meta.quantization;
 if(![baseTrack,breathTrack].every(t=>t instanceof Int16Array&&t.length===n*k))throw Error('Campos faciais incompatíveis');
 return {meta,k,fields(frame,phase,amp,base,delta,resp){
  const p=((phase%n)+n)%n,i=Math.floor(p),t=p-i,b=frame*k,a=i*k,z=((i+1)%n)*k;
  for(let j=0;j<k;j++){
   base[j]=baseTrack[b+j]/q;
   const r=amp*(breathTrack[a+j]*(1-t)+breathTrack[z+j]*t)/q; delta[j]=r-breathTrack[b+j]/q; if(resp)resp[j]=r;
  }
  return {base,delta};
 }};
}
export async function loadIntegratedModel(){
 const json=await fetch('dados/modulacao-facial.json');if(!json.ok)throw Error('Manifesto facial ausente');const meta=await json.json();
 const tracks=await Promise.all(['base','respiracao'].map(async n=>{const r=await fetch(`dados/face-${n}.i16.gz`);if(!r.ok)throw Error('Campo facial ausente: '+n);return new Int16Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());}));
 return makeIntegratedModel(meta,...tracks);
}
