import {deriveStageTarget,deriveMobileTargets} from './visualState.js';
import {motionAllowed,SETTINGS_EVENT} from './preferences.js';

// Paletas da demonstração aprovada: fundo / superfície / destaque.
// V6.10.1: superfícies mais escuras e discretas; Sobrecarga com redução mais intensa. Fundo geral e destaque preservados.
export const PALETTE_MS=760;
export const STAGE_PALETTES=Object.freeze([
 ['#08080A','#141416','#C9B1EF'], // Normal
 ['#0D0616','#120B1A','#B66AFF'], // Sobrecarga
 ['#050505','#101013','#9880B8'], // Rupture
 ['#090610','#110B17','#B47BFA'], // Reserva
 ['#08080A','#141416','#C9B1EF'], // Normal sem selo
 ['#090610','#110B17','#B47BFA'], // Reserva sem selo
 ['#06040A','#0E0913','#9B65CF'], // Rupture Reserva
 ['#09040F','#110914','#A15BEF'], // Rupture Sobrecarga
].map(Object.freeze));
// Superfícies e fundos escurecidos principalmente para Sobrecarga, preservando a ordem visual entre Reserva e Sobrecarga.
const TEXT_CONTRAST_PANELS=Object.freeze(['#141416','#221133','#101013','#171022','#141416','#171022','#120B1B','#1B0E27']);
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const blend=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const BLACK=[0,0,0],WHITE=[255,255,255];
const clamp=v=>Math.max(0,Math.min(1,v));
export function resolvePaletteStage(state,layout){
 // Mobile: Personagem e Poder compartilham o primeiro corpo; Transformação tem o seu próprio.
 if(layout==='mobile'){const {character,rupture}=deriveMobileTargets(state);return state.activeTab===2?rupture:character;}
 return deriveStageTarget(state);
}
export function paletteForStage(stage){const [bg,panel,accent]=(STAGE_PALETTES[stage]||STAGE_PALETTES[0]).map(rgb);return {bg,panel,accent,textContrastPanel:rgb(TEXT_CONTRAST_PANELS[stage]||TEXT_CONTRAST_PANELS[0]),neutralBlocks:[[0,2,4].includes(stage)?1:0]};}
export function interpolatePalette(a,b,t){const q=clamp(t),e=q*q*(3-2*q);return Object.fromEntries(Object.keys(a).map(k=>[k,blend(a[k],b[k],e)]));}
export function createPaletteTween(initial=0){
 let target=initial,from=paletteForStage(initial),to=from,start=0,moving=false;
 const sample=now=>moving?interpolatePalette(from,to,(now-start)/PALETTE_MS):to;
 return {sample,request(stage,now,instant=false){
  if(!instant&&STAGE_PALETTES[stage]?.join()===STAGE_PALETTES[target]?.join()){target=stage;return false;}
  from=sample(now);to=paletteForStage(stage);target=stage;start=now;moving=!instant&&Object.keys(from).some(k=>from[k].some((v,i)=>v!==to[k][i]));return true;
 },active:now=>moving&&now-start<PALETTE_MS,get target(){return target}};
}
let current=paletteForStage(0);
const channels=a=>a.map(v=>Math.round(v)).join(',');
// Lê a mesma paleta interpolada sem getComputedStyle por raio.
export const paletteFxColors=()=>({halo:channels(blend(current.accent,BLACK,.25)),edge:channels(current.accent),core:channels(blend(current.accent,WHITE,.34))});
export function paletteTokens(p){
 // Keep the exact approved accent for strokes and effects; lift text slightly only when contrast requires it.
 const luminance=c=>c.map(x=>{x=x/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0);
 const base=luminance(p.textContrastPanel||p.panel);let text=p.accent;for(let i=1;(luminance(text)+.05)/(base+.05)<4.65&&i<=20;i++)text=blend(p.accent,WHITE,i*.025);
 // V6.10: títulos dos blocos permanecem brancos em todos os estados e transições.
 const blockTitle=WHITE,romanTitle=WHITE;
 return {bg:p.bg,panel:p.panel,accent:p.accent,text,blockTitle,romanTitle,border:blend(p.panel,p.accent,.15),borderStrong:blend(p.panel,p.accent,.29),fill:blend(p.accent,BLACK,.59),halo:blend(p.accent,BLACK,.34),light:blend(p.accent,WHITE,.20)};
}
export function installStatePalette(root=document.documentElement,{now=()=>performance.now(),raf=requestAnimationFrame,caf=cancelAnimationFrame,motion=motionAllowed}={}){
 const tween=createPaletteTween();let frame=0,disposed=false;
 function paint(p){current=p;for(const [name,value] of Object.entries(paletteTokens(p)))root.style.setProperty(`--theme-${name}-rgb`,channels(value));}
 function tick(t){frame=0;if(disposed)return;paint(tween.sample(t));if(tween.active(t))frame=raf(tick);else delete root.dataset.paletteMoving;}
 function update(stage){const t=now(),instant=!motion();const changed=tween.request(stage,t,instant);root.dataset.paletteStage=String(stage);if(!changed)return;if(frame)caf(frame);frame=0;
  if(tween.active(t)){root.dataset.paletteMoving='';paint(tween.sample(t));frame=raf(tick);}else{paint(tween.sample(t));delete root.dataset.paletteMoving;}}
 const onPrefs=()=>{if(!motion())update(tween.target);};
 document.addEventListener(SETTINGS_EVENT,onPrefs);paint(current=paletteForStage(0));root.dataset.paletteStage='0';
 return {update,destroy(){disposed=true;if(frame)caf(frame);document.removeEventListener(SETTINGS_EVENT,onPrefs);delete root.dataset.paletteMoving;}};
}
