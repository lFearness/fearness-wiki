import {activeQuality,reportPressure} from './preferences.js';
let latest={fps:null,dropped:null,frames:null,videoCount:0};
export const performanceSnapshot=()=>({...latest,quality:activeQuality()});
export function installPerformanceMonitor(){let prev=null,poor=0,good=0,raf=0,count=0,last=0,elapsed=0;const ac=new AbortController();
 function frame(t){if(last){elapsed+=t-last;count++}last=t;if(elapsed>=1500){latest={...latest,fps:Math.round(count*1000/elapsed)};last=elapsed=count=0;raf=0;return}raf=requestAnimationFrame(frame)}
 function sample(){if(document.hidden){prev=null;return}if(!raf)raf=requestAnimationFrame(frame);const vs=[...document.querySelectorAll('video')].filter(v=>!v.paused&&!v.ended&&v.readyState>=2);const v=vs.find(x=>x.classList.contains('is-visible'))||vs[0];const q=v?.getVideoPlaybackQuality?.();let ratio=null;if(q&&prev?.v===v&&q.totalVideoFrames-prev.total>=45){ratio=(q.droppedVideoFrames-prev.drop)/(q.totalVideoFrames-prev.total);if(ratio>.10){poor++;good=0}else if(ratio<.02){good++;poor=0}else{poor=good=0}if(poor>=2)reportPressure(true);if(good>=6)reportPressure(false)}else{poor=good=0}prev=q?{v,total:q.totalVideoFrames,drop:q.droppedVideoFrames}:null;latest={...latest,dropped:ratio===null?null:Math.round(ratio*100),frames:q?.totalVideoFrames??null,videoCount:vs.length};}
 function visibility(){cancelAnimationFrame(raf);last=elapsed=count=0;prev=null;poor=good=0;if(!document.hidden)raf=requestAnimationFrame(frame)}
 document.addEventListener('visibilitychange',visibility,{signal:ac.signal});visibility();const timer=setInterval(sample,3000);return()=>{clearInterval(timer);cancelAnimationFrame(raf);ac.abort()};
}
