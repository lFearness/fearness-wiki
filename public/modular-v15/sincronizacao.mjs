// Sole state authority: body engine. Hidden face stores only scalar clocks.
export const MAP=Object.freeze({normal:'normal',reserva:'reserva',sobrecarga:'sobrecarga','sem-selo':'normal','reserva-sem-selo':'reserva',rupture:'rupture','rupture-reserva':'rupture-reserva','rupture-sobrecarga':'rupture-sobrecarga'});
export const faceProfile=state=>({rate:state.endsWith('sobrecarga')?1.7:1,amp:state.startsWith('rupture')?1:.67});
const wrap=(x,n)=>((x%n)+n)%n;
export function createSync(){
 let body='normal',face='normal',active=false,playing=false,frame=0,phase=0,flame=0,last=null,rate=1,amp=.67,revision=0,targetRate=1,targetAmp=.67;
 const listeners=new Set();
 const snapshot=()=>({body,face,active,playing,frame,phase,flame,rate,amp,revision});
 const notify=()=>{for(const fn of listeners)fn(snapshot());};
 return {snapshot,subscribe(fn){listeners.add(fn);fn(snapshot());return()=>listeners.delete(fn);},
  state(name,busy,controls){if(!Object.hasOwn(MAP,name))throw Error('Estado inválido');const a=!!busy;const pr=faceProfile(MAP[name]);targetRate=controls?1+.7*controls.over:pr.rate;targetAmp=controls?.mask!==undefined ? .67+.33*Math.max(controls.mask,controls.marks):pr.amp;if(!playing&&!a){rate=pr.rate;amp=pr.amp;}if(body===name&&active===a)return;body=name;active=a;face=MAP[name];revision++;notify();},
  play(value){if(playing===!!value)return;playing=!!value;revision++;notify();},
  media(i,n,fps,flamePhase){if(!Number.isInteger(i)||i<0||i>=n)return;const d=last===null?0:wrap(i-last,n);if(last===null){frame=wrap(i*60/fps,560);phase=frame;}else if(d>0&&d<n/2){const steps=d*60/fps,dt=d/fps,p={rate:targetRate,amp:targetAmp},k=1-Math.exp(-9*dt),mean=p.rate+(rate-p.rate)*k/(9*dt);rate+=(p.rate-rate)*k;amp+=(p.amp-amp)*(1-Math.exp(-10*dt));frame=wrap(frame+steps,560);phase=wrap(phase+steps*mean,560);}last=i;flame=wrap(flamePhase,180);if(!playing&&d>0)notify();},
  syncMotion(){phase=frame;revision++;notify();},
  seek(i,fps,flamePhase=0){last=i;frame=wrap(i*60/fps,560);phase=frame;const p=faceProfile(face);rate=p.rate;amp=p.amp;flame=wrap(flamePhase,180);revision++;notify();}
 };
}
