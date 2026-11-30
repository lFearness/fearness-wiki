// Rotas de apresentação, não alteram as condições canônicas de visualState.
const transformed=n=>[2,6,7].includes(n);
export const isElementPair=(a,b)=>['1-3','1-5','6-7','2-5','1-2'].includes([a,b].sort((x,y)=>x-y).join('-'));
const adjacent=[[0,3],[0,4],[3,5],[4,5],[2,6],[3,1],[5,1],[6,7],[5,2],[1,2]];
export function elementPath(from,to){
 if(from===to)return [from];
 if(!transformed(from)&&transformed(to)){
  const start={0:[0,3,5],3:[3,5],4:[4,5],5:[5],1:[1]}[from];return [...start,2,...(to===6?[6]:to===7?[6,7]:[])];
 }
 if(transformed(from)&&!transformed(to)){
  const start=from===7?[7,6,2]:from===6?[6,2]:[2];const tail={0:[5,3,0],3:[5,3],4:[5,4],5:[5],1:[1]}[to];return [...start,...tail];
 }
 if(to===1)return from===0?[0,3,1]:from===4?[4,5,1]:[from,1];
 if(from===1)return to===0?[1,3,0]:to===4?[1,5,4]:[1,to];
 if(from===2&&to===7)return [2,6,7];if(from===7&&to===2)return [7,6,2];
 const q=[[from]],seen=new Set([from]);while(q.length){const path=q.shift(),n=path.at(-1);for(const e of adjacent){if(!e.includes(n))continue;const t=e[0]===n?e[1]:e[0];if(transformed(t)!==transformed(n))continue;if(t===to)return [...path,t];if(!seen.has(t)){seen.add(t);q.push([...path,t]);}}}return [from,to];
}
export const canonicalPair=(a,b)=>a===1&&[3,5].includes(b)?[b,a]:b===1&&[3,5].includes(a)?[a,b]:a===2&&[1,5].includes(b)?[b,a]:b===2&&[1,5].includes(a)?[a,b]:[6,7];
export function direction(a,b,target,progress){if(target===a)return -1;if(target===b)return 1;const pa=elementPath(a,target),pb=elementPath(b,target);return pa[1]===b?1:pb[1]===a?-1:pa.length===pb.length?(progress<.5?-1:1):pa.length<pb.length?-1:1;}
export const wrapFrame=(n,len)=>((Math.round(n)%len)+len)%len;
export const frameIndex=(t,len)=>wrapFrame(t*60,len);
export const advance=(p,dt,dir,duration)=>Math.max(0,Math.min(1,p+dt*dir/duration));
