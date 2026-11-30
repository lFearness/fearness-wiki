import {wrapFrame} from './elementRoutes.js';
export const LOOP_FRAMES=Object.freeze({0:1196,1:570,2:243,3:1196,4:460,5:460,6:243,7:243});
export function frameDelta(a,b,len){return ((a-b+len/2)%len+len)%len-len/2;}
// Match the pose at the time that two layers actually meet, rather than at the click.
export function planLoopFrames(a,b,origin,start,maps){
 const counts=LOOP_FRAMES, out={[origin]:wrapFrame(start,counts[origin])};
 function join(x,y,at){const f=wrapFrame(out[x]+at,counts[x]),m=maps[`${x}-${y}`]?.[f];if(!Number.isInteger(m)||m<0||m>=counts[y])throw Error('Mapa de emenda ausente: '+x+'-'+y);out[y]=wrapFrame(m-at,counts[y]);}
 if(a===1&&b===2){if(origin===1){join(1,5,13);join(5,2,74);}else{join(2,5,15);join(5,1,76);}}
 else join(origin,origin===a?b:a,b===2?(origin===a?74:15):24);
 return out;
}
