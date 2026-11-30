// Detect actual media-clock stagnation, not just paused. Bounded, foreground-only
// recovery, with no seek or source reload while the clock is healthy.
export function playbackHealth({stallMs=2500,cooldownMs=5000}={}){
 let video=null,time=NaN,changed=0,lastAttempt=-Infinity,attempts=0;
 return {reset(){video=null;time=NaN;attempts=0;lastAttempt=-Infinity;},check(v,now,active=true){
  if(!active||!v){this.reset();return null;}
  const t=Number(v.currentTime);
  if(video!==v){video=v;time=t;changed=now;attempts=0;lastAttempt=-Infinity;return null;}
  if(Number.isFinite(t)&&(!Number.isFinite(time)||Math.abs(t-time)>.005)){time=t;changed=now;attempts=0;return null;}
  if(now-lastAttempt<cooldownMs)return null;
  if(!v.error&&!v.paused&&!v.ended&&now-changed<stallMs)return null;
  if(!v.error&&v.seeking&&now-changed<stallMs+3000)return null;
  lastAttempt=now;attempts++;
  return v.error||attempts>1?'reload':'play';
 }};
}
// Settle even a browser play() promise that never resolves. Ignore stale
// completion handlers rather than deleting a newer in-flight operation.
export function boundedPlay(v,ms=4000){let timer;return Promise.race([Promise.resolve().then(()=>v.play()),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Reprodução sem resposta')),ms)})]).finally(()=>clearTimeout(timer));}
