export const STAGES=Object.freeze(['normal','sobrecarga','rupture','reserva','sem-selo','reserva-sem-selo','rupture-reserva','rupture-sobrecarga']);
export function routeTarget(target,ready){return target==='rupture-sobrecarga'&&!ready?'rupture':target;}
