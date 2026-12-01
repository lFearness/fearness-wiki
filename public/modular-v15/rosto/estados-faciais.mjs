export const STATES=Object.freeze(['normal','reserva','sobrecarga','rupture','rupture-reserva','rupture-sobrecarga']);
export const stateIndex=n=>{const i=STATES.indexOf(n);if(i<0)throw Error('Estado facial desconhecido');return i;};
export function nextFlamePhase(phase,oldFrame,newFrame,n=560){if(oldFrame<0)return phase;const d=((newFrame-oldFrame)%n+n)%n;return d<n/2?(phase+d)%180:phase;}
