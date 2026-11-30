// Estados demonstrativos independentes da navegação.
export const STAGE={NORMAL:0,OVERLOAD:1,RUPTURE:2,RESERVE:3,NORMAL_UNSEALED:4,RESERVE_UNSEALED:5,RUPTURE_RESERVE:6,RUPTURE_OVERLOAD:7};
export const FX_MODE={CHARACTER:0,POWER:1,OVERLOAD:2,RUPTURE:3};
export const initialVisualState=()=>({activeTab:0,energy:0,maskEnergy:0,seals:{removed:false,surplus:false},sealSettled:false,stage:0});
export function deriveStageTarget(s){const {removed,surplus}=s.seals;if(removed&&surplus)return [2,6,7][s.maskEnergy||0];if(surplus||s.energy===2)return 1;return removed?[4,5][s.energy]:[0,3][s.energy]}
export function deriveMobileTargets(s){return {character:[0,3,1][s.energy],rupture:[2,6,7][s.maskEnergy||0]}}
export function deriveFxMode(s,t){return [2,6,7].includes(t)?3:t===1?2:s.activeTab===0?0:1}
export function reduce(s,p){const n={...s,...p,seals:{...s.seals,...p.seals}};n.stage=deriveStageTarget(n);return n}
export const sealIndex=({removed,surplus})=>removed?(surplus?2:1):0;
