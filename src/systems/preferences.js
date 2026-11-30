// Preferências compartilhadas pelos dois layouts. As mídias ativas nunca são trocadas no meio de uma emenda.
export const DEFAULTS=Object.freeze({quality:'auto',effects:'full',motion:true,preload:true,sound:false});
const KEY='fearness.preferences.v1';
export const SETTINGS_EVENT='fearness:preferences';
const env=typeof window!=='undefined';
export function normalizePreferences(v={}){v=v&&typeof v==='object'?v:{};return {quality:['auto','high','balanced','performance'].includes(v.quality)?v.quality:DEFAULTS.quality,effects:['full','normal','low'].includes(v.effects)?v.effects:DEFAULTS.effects,motion:typeof v.motion==='boolean'?v.motion:DEFAULTS.motion,preload:typeof v.preload==='boolean'?v.preload:DEFAULTS.preload,sound:typeof v.sound==='boolean'?v.sound:DEFAULTS.sound};}
let prefs=DEFAULTS,pressure=false;
// Sem painel de configurações: iniciar sempre com o perfil automático e mídias ativas.
const subs=new Set();
export const getPreferences=()=>prefs;
export function subscribePreferences(fn){subs.add(fn);return()=>subs.delete(fn)}
function emit(){prefs={...prefs};if(env){document.documentElement.dataset.motion=motionAllowed()?'on':'off';document.documentElement.dataset.effects=prefs.effects;document.dispatchEvent(new Event(SETTINGS_EVENT));}for(const fn of subs)fn()}
export function setPreferences(patch){prefs=normalizePreferences({...prefs,...patch});if(env)try{localStorage.setItem(KEY,JSON.stringify(prefs))}catch(_){}emit();}
// As mídias funcionais fazem parte da representação do personagem e dos estados do poder.
export const motionAllowed=()=>true;
// Preferência do sistema continua sendo respeitada pelos efeitos decorativos.
export const ambientMotionAllowed=()=>!env||!window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export function qualityProfile(p=prefs, hints={}){if(p.quality!=='auto')return p.quality;const n=hints.connection||{},weak=hints.pressure||n.saveData||/^(slow-2g|2g|3g)$/.test(n.effectiveType||'')||(n.downlink>0&&n.downlink<2)||hints.memory<=4||hints.cores<=4;return weak?'performance':hints.pixels<=900?'balanced':'high';}
export function activeQuality(){if(!env)return 'high';return qualityProfile(prefs,{connection:navigator.connection,memory:navigator.deviceMemory,cores:navigator.hardwareConcurrency,pixels:Math.min(innerWidth,innerHeight)*(devicePixelRatio||1),pressure});}
export function reportPressure(value=true){if(pressure===value)return;pressure=value;if(prefs.quality==='auto')emit()}
export function canvasLimits(){const q=activeQuality();return q==='performance'?{width:540,height:960,dpr:1}:q==='balanced'?{width:720,height:1280,dpr:1.5}:{width:1440,height:2560,dpr:Infinity};}
export function initPreferences(){if(!env)return()=>{};const mq=matchMedia('(prefers-reduced-motion: reduce)'),ac=new AbortController(),opt={signal:ac.signal};mq.addEventListener('change',emit,opt);navigator.connection?.addEventListener?.('change',emit,opt);emit();return()=>ac.abort();}
