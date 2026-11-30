import ruptureSeams from './data/ruptureSeams.js';
import internalEntry from './data/internalRuptureEntry.js';
import correctedEndpoints from './data/correctedLoopEndpoints.js';
// Índices 0–7: loops. 8–19: clipes. Arestas direcionais com tempos em segundos.
export const LOOP_COUNT=8;
const E=(from,to,clip,reverse,frames,resume,entry=0,stop=null)=>{
 const external=clip>=10&&clip<=15;
 // The external clips already contained 12 misaligned baked blend frames.
 // Play only the clean section; the live compositor makes the sole handoff.
 if(external&&clip%2===1)entry=12/60;
 if(external&&clip%2===0)stop=(frames-13)/60;
 stop=stop??(frames-1)/60;
 return {from,to,clip,reverse,frames,resume,entry,stop,rate:external?1/0.88:1};
};
export const edges=[
 E(0,1,8,9,84,null),E(3,1,8,9,84,null,.3),E(1,0,9,8,84,null),E(1,3,9,8,84,null,0,83/60-.3),
 E(4,2,10,11,180,4),E(2,4,11,10,180,1/60),E(5,2,12,13,180,4),E(2,5,13,12,180,2/60),
 E(1,2,14,15,198,241/60),E(2,1,15,14,198,1/60),
 // Nova transição Rupture → Rupture Sobrecarga: o mesmo clipe-base também serve
 // para Reserva → Sobrecarga, entrando num quadro posterior já compatível com a Reserva.
 E(2,7,16,17,93,92/60,0,92/60),E(7,2,17,16,93,15/60,0,92/60),
 E(6,7,18,19,93,92/60,15/60,92/60),E(7,6,19,18,93,29/60,0,77/60),
 ...[[0,3],[0,4],[3,5],[4,5],[4,1],[5,1],[2,6]].flatMap(([a,b])=>[{from:a,to:b,clip:null},{from:b,to:a,clip:null}])
];
// Aceleração externa apenas no miolo; entrada e emenda final conservam
// o ritmo anterior. A curva reversa usa exatamente o mesmo tempo espelhado.
const externalWindows={10:[.65,.9,1.55,1.8],12:[.65,.9,1.55,1.8],14:[.85,1.1,1.75,2.0]};
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
export function clipRate(e,t){
 const base=e?.rate||1;if(!e)return base;
 const forward=e.clip%2===0?e.clip:e.clip-1, w=externalWindows[forward];if(!w)return base;
 const p=e.clip%2===0?t:reverseTime(e,t),[a,b,c,d]=w;
 const gain=smooth((p-a)/(b-a))*smooth((d-p)/(d-c));
 const previous=base+(1.35-base)*gain;
 const seam=ruptureSeams[forward];
 // Rampa suave após a entrada e antes do trecho de emenda já medido.
 const boost=smooth((p-.18)/.17)*smooth((seam.begin/60-p)/.25);
 return previous*(1+.55*boost);
}
// Internas: escala nativa, clipes completos, exceto o trecho Normal↔Reserva
// que fica fora da rota de Reserva. 16 quadros de entrada, 9 de saída;
// a duração da mistura é espelhada nos reversos.
const internal={16:{entryFrames:16,exitFrames:9,sourcePhase:244/60,endPhase:92/60},18:{entryFrames:16,exitFrames:9,sourcePhase:247/60,endPhase:92/60},17:{entryFrames:9,exitFrames:16,sourcePhase:312/60,endPhase:15/60},19:{entryFrames:9,exitFrames:16,sourcePhase:312/60,endPhase:29/60}};
export function internalInfo(e){const m=internal[e?.clip];return m?{...m,endPhase:correctedEndpoints[e.clip]??m.endPhase}:null;}
export function internalExitPhase(e,t){const m=internalInfo(e);return m?(correctedEndpoints[e.clip]??m.endPhase)-(e.stop-t):null;}
export function entryBlend(e){const m=internalInfo(e);return m?m.entryFrames*1000/60:externalWindows[e.clip%2===0?e.clip:e.clip-1]?90:135;}
export function exitBlend(e){const m=internalInfo(e);return m?m.exitFrames*1000/60:externalWindows[e.clip%2===0?e.clip:e.clip-1]?90:150;}
// As seis mídias incluem a emenda compensada por fluxo óptico. A sobreposição
// de 90 ms é apenas a entrega entre dois vídeos que já estão alinhados.
export function seamInfo(e){const k=e?.clip%2===0?e.clip:e?.clip-1,m=ruptureSeams[k];if(!m)return null;const endphase=correctedEndpoints[k]??m.endphase;return {...m,phase:endphase-(m.endphase-m.phase),endphase};}
export function seamEntry(e,time){
 const aInternal=internalEntry[e?.clip];
 if(aInternal){const i=((Math.round(time*10)%aInternal.length)+aInternal.length)%aInternal.length;return Math.max(e.entry,Math.min(e.entry+3/60,aInternal[i]/60));}
 const info=seamInfo(e);if(!info)return e?.entry||0;
 const a=e.clip%2===0?info.forwardEntry:info.reverseEntry;
 const i=Math.max(0,Math.min(a.length-1,Math.round(time*10)));
 // Janela curta: nunca pular o começo da transformação ou a maior parte da emenda reversa.
 return Math.max(e.entry,Math.min(e.entry+(e.clip%2===0?4:5)/60,a[i]??e.entry));
}
export function seamExitPhase(e,t){
 const info=seamInfo(e);if(!info)return null;
 if(e.clip%2===0){const f=Math.max(0,Math.min(1,(t*60-info.begin)/(info.end-info.begin)));return (correctedEndpoints[e.clip]??info.endphase)-(1-f)*(info.endphase-info.phase);}
 return info.reverseEndPhase-(e.stop-t)/clipRate(e,e.stop);
}
// Rotas visuais por nós compatíveis; preferência por aresta direta.
export function route(from,to){if(from===to)return [];const direct=(a,b)=>edges.find(e=>e.from===a&&e.to===b);const chain=nodes=>nodes.slice(1).map((n,i)=>direct(nodes[i],n));const transformed=n=>[2,6,7].includes(n);
 // Toda passagem de entrada/saída da transformação atravessa o nó Rupture normal.
 if(!transformed(from)&&transformed(to)){const start=from===0?[0,4]:from===3?[3,5]:[from];return chain([...start,2,...(to===2?[]:[to])]);}
 if(transformed(from)&&!transformed(to)){const tail=to===0?[4,0]:to===3?[5,3]:[to];return chain([from,...(from===2?[]:[2]),...tail]);}
 if(direct(from,to))return [direct(from,to)];
 const q=[[from,[]]],seen=new Set([from]);while(q.length){const [n,path]=q.shift();for(const e of edges.filter(e=>e.from===n&&transformed(e.to)===transformed(from))){if(e.to===to)return [...path,e];if(!seen.has(e.to)){seen.add(e.to);q.push([e.to,[...path,e]])}}}return [];}
export function reverseEdge(e){return edges.find(x=>x.clip===e.reverse&&x.to===e.from&&x.from===e.to)||edges.find(x=>x.clip===e.reverse)}
export function reverseTime(e,t){return Math.max(0,Math.min((e.frames-1)/60,(e.frames-1)/60-t))}
export function shouldReverse(e,target){if(target===e.to)return false;if(target===e.from)return true;return route(e.from,target).length<route(e.to,target).length}

// Ramos da mesma família, somente quando compartilham quadros equivalentes.
export function redirectEdge(e,target,time){
 if(!e||e.clip==null)return null;
 // As quatro mídias internas têm a mesma linha temporal de 93 quadros.
 // Redirecionar apenas para quadros realmente existentes na rota alternativa.
 if(internalInfo(e)){
  if(target===e.from||target===e.to)return null;
  if(target===2||target===6){
   const alt=edges.find(x=>x.from===7&&x.to===target&&internalInfo(x));
   const t=e.from===7?time:reverseTime(e,time);
   if(alt&&t>=alt.entry&&t<=alt.stop)return {edge:alt,time:t,same:false};
   // Ainda no trecho normal→reserva: não saltar para uma inversão fora da faixa.
   // A troca curta segue o movimento da origem e chega ao estado pedido.
   if(e.clip===16&&target===6&&time<15/60)return {settle:6,time:247/60+time-15/60};
   if(e.clip===17&&target===6&&time>77/60)return {settle:6,time:29/60+time-77/60};
  }
  return null;
 }
 const conventional=[0,3], external=[4,5];
 for(const [pair,hub,common] of [[conventional,1,.3],[external,2,.25]]){
  if(e.from===hub&&pair.includes(e.to)&&pair.includes(target)&&target!==e.to){const alt=edges.find(x=>x.from===hub&&x.to===target&&x.clip!=null);if(alt&&time<=Math.min(e.stop,alt.stop)-.05&&(hub===1||time<=(e.frames-1)/60-common))return {edge:alt,time, same:alt.clip===e.clip};}
  if(e.to===hub&&pair.includes(e.from)&&pair.includes(target)&&target!==e.from&&time>=common){const alt=edges.find(x=>x.from===hub&&x.to===target&&x.clip!=null);const t=reverseTime(e,time);if(alt&&t<alt.stop)return {edge:alt,time:t,same:false};}
 }
 return null;
}
