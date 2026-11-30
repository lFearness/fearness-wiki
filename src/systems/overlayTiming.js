import measured from './data/overlayPhases.js';
// Os três pares de energia compartilham os mesmos quadros. Os pares de selos
// têm durações diferentes e usam correspondências de pose + direção do movimento.
export const overlayFrames=Object.freeze({0:1196,3:1196,4:460,5:460,2:243,6:243});
const identical=new Set(['0-3','3-0','4-5','5-4','2-6','6-2']);
const key=(from,to)=>`${from}-${to}`;
export const isSyncedOverlay=(from,to)=>identical.has(key(from,to))||Object.hasOwn(measured,key(from,to));
const wrap=(t,d)=>((t%d)+d)%d;
export function loopDelta(a,b,d){return wrap(a-b+d/2,d)-d/2;}
export function overlayDuration(from,to){return identical.has(key(from,to))?110:145;}
export function overlayPhase(from,to,t){
 const a=overlayFrames[from]/60,b=overlayFrames[to]/60;
 if(!isSyncedOverlay(from,to))return null;
 t=wrap(t,a);
 if(identical.has(key(from,to)))return wrap(t,b);
 const i=Math.round(t*60)%overlayFrames[from];
 return wrap(measured[key(from,to)][i]/60,b);
}
// A posição prevista é calculada ANTES do seek. Depois do seek, a comparação
// é feita na mesma trajetória, sem escolher outra pose a cada quadro.
export function overlayClock(from,to,sourceTime,lead=0){
 const sourceDuration=overlayFrames[from]/60,targetDuration=overlayFrames[to]/60;
 const source=wrap(sourceTime+lead,sourceDuration),target=overlayPhase(from,to,source);
 return {source,target,sourceDuration,targetDuration};
}
export function overlayError(clock,sourceTime,targetTime){
 const ideal=clock.target+loopDelta(sourceTime,clock.source,clock.sourceDuration);
 return loopDelta(ideal,targetTime,clock.targetDuration);
}
// Correção limitada ao cruzamento; nenhum seek durante a mistura, e velocidade
// normal restaurada ao terminar. Não interfere nas curvas dos clipes animados.
export function overlayRate(error){return 1+Math.max(-.12,Math.min(.12,error*2));}
