// One pending animation frame at a time. Invalidations coalesce until the next paint.
export function makeScheduler({requestFrame,cancelFrame,onFrame}){
 let pending=null,dirty=false,stopped=false;
 function wake(){if(stopped||pending!==null)return;pending=requestFrame(t=>{pending=null;const requested=dirty;dirty=false;const again=onFrame(t,requested);if(again||dirty)wake();});}
 function invalidate(){dirty=true;wake();}
 function stop(){stopped=true;if(pending!==null)cancelFrame(pending);pending=null;dirty=false;}
 return {wake,invalidate,stop,get pending(){return pending!==null;}};
}
export const QUALITY={full:[1440,2560],balanced:[1080,1920],light:[720,1280]};
export function qualitySize(key){return QUALITY[key]||QUALITY.full;}
