import {STABLE_STATES,stableControls,nearestStableStateName,buildTransition,ruptureReady} from './coreografia-fase9.mjs?v=15.51.11';
export const KEYS=['seal','iris','over','mask','marks','rupReserve','rupOver','entryRound'];
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
export const same=(a,b)=>KEYS.every(k=>Math.abs(a[k]-b[k])<1e-9);
const copy=c=>Object.fromEntries(KEYS.map(k=>[k,clamp(c[k]??0)]));
const interpolate=(a,b,t)=>Object.fromEntries(KEYS.map(k=>[k,a[k]+(b[k]-a[k])*t]));
export function makeEngine(initial='normal'){
 let controls=copy(stableControls(initial)),state=initial,path=null,clock=0,direction=1;
 const active=()=>!!path;
 function locate(){if(!path)return null;let i=path.segments.findIndex(s=>clock<s.end-1e-10);if(i<0)i=path.segments.length-1;return {i,s:path.segments[i]};}
 function sample(){const {s}=locate();controls=interpolate(s.from,s.to,ease((clock-s.start)/s.duration));}
 function request(target){
  if(!STABLE_STATES[target])return {blocked:true};
  if(target==='rupture-sobrecarga'&&!ruptureReady(controls))return {blocked:true};
  if(path){
   if(target===path.destination){direction=1;return {reversed:true};}
   if(path.origin&&target===path.origin){direction=-1;return {reversed:true};}
  }
  const source=nearestStableStateName(controls),plan=buildTransition(source,target,controls);
  if(plan.blocked)return {blocked:true};
  const origin=same(controls,stableControls(source))?source:null;
  let prev=copy(controls),total=0;const segments=[];
  for(const stage of plan.steps){const to=copy(stage.to);if(same(prev,to))continue;
   // Partial routes run at the same nominal rate, rather than replaying the full duration.
   const span=Math.max(...KEYS.map(k=>Math.abs(to[k]-prev[k])));
   const duration=origin?stage.duration:Math.max(.045,stage.duration*span);
   segments.push({from:prev,to,start:total,end:total+duration,duration,label:stage.label});total+=duration;prev=to;
  }
  if(!segments.length){path=null;controls=copy(stableControls(target));state=target;return {finished:true};}
  path={origin,destination:target,segments,total};clock=0;direction=1;return {started:true};
 }
 function advance(dt){if(!path||!Number.isFinite(dt)||dt<=0)return false;clock=Math.max(0,Math.min(path.total,clock+dt*direction));sample();
  if((direction>0&&clock>=path.total-1e-10)||(direction<0&&clock<=1e-10)){
   state=direction>0?path.destination:path.origin;controls=copy(stableControls(state));path=null;
  }return true;
 }
 function manual(values){controls=copy(values);state=nearestStableStateName(controls);path=null;}
 function cancel(){path=null;state=nearestStableStateName(controls);}
 return {request,advance,manual,cancel,get controls(){return {...controls}},get state(){return state},get active(){return active()},get route(){if(!path)return null;const {i,s}=locate();const dest=direction>0?path.destination:path.origin;return {target:dest,index:direction>0?i:path.segments.length-1-i,count:path.segments.length,label:s.label,reverse:direction<0,progress:direction>0?clock/path.total:1-clock/path.total};}};
}
// Preserve independent clocks. The visible state selects targets, not source playback speed.
export function motionProfile(c){
 const rupture=clamp(Math.max(c.mask,c.marks));
 const reserve=clamp(c.iris*(1-rupture)+c.rupReserve*rupture);
 const overload=clamp(Math.max(c.over,c.rupOver));
 const rate=(.75+.25*reserve)*(1-overload)+1.5*overload;
 return [[rate,.85+(.1+ .25)*rupture],[1,1],[1,1]];
}
