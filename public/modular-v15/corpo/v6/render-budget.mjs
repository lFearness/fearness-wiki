// Measure actual rendered frames, not display refresh rate. Never change assets or animation time.
export function createRenderBudget({maxScale=2,adaptive=true}={}){
 const levels=maxScale===2?[1,1.5,2]:[1];let level=levels.length-1,start=null,frames=0,poor=0,good=0,cooldown=0,fps=null;
 function reset(){start=null;frames=poor=good=0;fps=null;}
 return {get scale(){return levels[level];},get fps(){return fps;},reset,frame(now,eligible=true){if(!adaptive||!eligible){reset();return levels[level];}if(start===null){start=now;return levels[level];}frames++;const dt=now-start;if(dt<1000)return levels[level];fps=frames*1000/dt;start=now;frames=0;if(fps<44){poor++;good=0;}else if(fps>=56){good++;poor=0;}else{poor=good=0;}if(poor>=2&&level>0){level--;poor=good=0;cooldown=now+12000;}else if(good>=8&&now>=cooldown&&level<levels.length-1){level++;poor=good=0;cooldown=now+12000;}return levels[level];}};
}
