// Speculation is bounded: the visible loop is never replaced or started here.
// For overload <-> Rupture, both other loops are needed for the composition.
const neighbors=[[3,4],[5,2,3],[6,5,1],[1,5,0],[5,0],[2,1,3],[7,2],[6,2]];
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
