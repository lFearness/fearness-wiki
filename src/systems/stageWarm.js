// Speculation is bounded: the visible loop is never replaced or started here.
// For overload <-> Rupture, both other loops are needed for the composition.
const neighbors=[[3,1,4],[3,5,2],[6,5,1],[1,5,0],[5,1,0],[2,1,3],[7,2],[6,2]];
export function warmKeys(current,budget=3){return (neighbors[current]||[]).slice(0,Math.max(0,Math.min(3,budget)));}
export function intentWait(task,signal){
 if(!signal)return Promise.resolve(task);
 if(signal.aborted){Promise.resolve(task).catch(()=>{});return Promise.reject(Error('Intenção substituída'));}
 return new Promise((resolve,reject)=>{
  const abort=()=>{cleanup();reject(Error('Intenção substituída'));};
  const cleanup=()=>signal.removeEventListener('abort',abort);
  signal.addEventListener('abort',abort,{once:true});
  Promise.resolve(task).then(v=>{cleanup();resolve(v)},e=>{cleanup();reject(e)});
 });
}

// The current hop is always first. Prepare at most the configured number of
// additional loops, including the unsealed loop needed for overload→Rupture.
import {elementPath,isElementPair,canonicalPair} from './elementRoutes.js';
export function intentWarmKeys(current,target,budget=3){
 const limit=Math.max(0,Math.min(3,budget));if(!limit||current>=8)return [];
 if(current===target)return warmKeys(current,limit);
 const path=elementPath(current,target),ordered=[];
 for(let i=1;i<path.length;i++){
  ordered.push(path[i]);const [a,b]=canonicalPair(path[i-1],path[i]);
  if(isElementPair(path[i-1],path[i])&&a===1&&b===2)ordered.push(5);
 }
 return [...new Set([...ordered,...warmKeys(current)])].filter(k=>k!==current&&k>=0&&k<8).slice(0,limit);
}
export function firstElementHop(current,target){
 if(current>=8||current===target)return null;
 const path=elementPath(current,target);for(let i=1;i<path.length;i++)if(isElementPair(path[i-1],path[i]))return canonicalPair(path[i-1],path[i]);return null;
}
