export const INTERACTION_EVENT='fearness:interaction-budget';
export function createInteractionBudget(notify=()=>{}){
 const reasons=new Set();
 return {get busy(){return reasons.size>0;},set(reason,active){const before=reasons.size>0;if(active)reasons.add(reason);else reasons.delete(reason);if(before!==(reasons.size>0))notify(reasons.size>0);},clear(){if(reasons.size){reasons.clear();notify(false);}}};
}
const budget=createInteractionBudget(busy=>{if(typeof document==='undefined')return;document.documentElement.toggleAttribute('data-interaction-busy',busy);document.dispatchEvent(new CustomEvent(INTERACTION_EVENT,{detail:busy}));});
export const interactionBusy=()=>budget.busy;
export const setNavigationBusy=active=>budget.set('navigation',active);
export function installScrollBudget(){let timer=0;const scroll=()=>{budget.set('scroll',true);clearTimeout(timer);timer=setTimeout(()=>budget.set('scroll',false),150);};const reset=()=>{clearTimeout(timer);budget.set('scroll',false);};window.addEventListener('scroll',scroll,{passive:true});document.addEventListener('visibilitychange',reset);return()=>{window.removeEventListener('scroll',scroll);document.removeEventListener('visibilitychange',reset);reset();};}
