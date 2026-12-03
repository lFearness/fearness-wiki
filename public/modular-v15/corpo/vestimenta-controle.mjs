// One independent reversible 340ms clock, never seeks the body source.
export function makeCoatControl(initial=true){let position=initial?0:1,target=position;return {
 request(withCoat,instant=false){target=withCoat?0:1;if(instant)position=target;},
 advance(dt){if(!Number.isFinite(dt)||dt<=0||position===target)return false;position=target>position?Math.min(target,position+dt/.34):Math.max(target,position-dt/.34);return true;},
 get progress(){return position*position*(3-2*position)},get active(){return position!==target},get target(){return target===0}
};}
