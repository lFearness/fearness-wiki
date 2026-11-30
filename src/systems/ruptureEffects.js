// Timeline calibrated against the two approved 90-frame offline compositions.
// Canonical progress is shared by forward playback and user-requested reversal.
export const clamp01=x=>Math.max(0,Math.min(1,x));
export const ease=x=>{x=clamp01(x);return x*x*(3-2*x);};
export const RUPTURE_FRAMES=89;
export const SEAM_START=74;
export function ruptureEffects(t,overload=false){
 t=Math.max(0,Math.min(RUPTURE_FRAMES,t));
 const mask=clamp01(overload?(t-32)/36:(t-7)/59);
 const rise=ease((t-15)/14),shrink=ease((t-31)/33);
 return {t,mask,maskFrame:Math.round(mask*59),seam:ease((t-SEAM_START)/(RUPTURE_FRAMES-SEAM_START)),
  seal:(t-1)/13,bodyFront:1000-1040*clamp01((t-15)/45),
  eyeFade:ease((t-18)/15),faceRelease:ease((t-68)/6),
  globe:{travel:ease((t-32)/24),radius:(4+11*rise)*(1-shrink)+2*shrink,alpha:overload?rise*(1-ease((t-53)/13)):0}};
}
export function markReveal(m,t,overload=false){
 const start=overload?15+m.start*.84:m.start,end=overload?15+m.end*.84:m.end;
 const p=clamp01((t-start)/(end-start));
 const feather=Math.max(2,(m.bottom-m.top)*.12),lo=Math.min(m.top,m.box[1])-feather/2,hi=Math.max(m.bottom,m.box[3])+feather/2;
 return {p,front:hi-(hi-lo)*p,feather,envelope:ease(p/.06)};
}
export const socketReference=[[625*3/8,317*3/8],[765*3/8,317*3/8]];
