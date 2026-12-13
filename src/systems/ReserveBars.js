import {attachIllustrationSurface} from './IllustrationSurface.js';
import {interactionBusy,INTERACTION_EVENT} from './interactionBudget.js';
import {SETTINGS_EVENT} from './preferences.js';
// Barras de energia (reserva × limite, reserva da Rupture e as quatro de encerramento).
// Sistema imperativo e independente do React: o relógio de cada barra só corre enquanto ela está visível.
// Valores e tempos são os do site anterior; são demonstrações ilustrativas, não uma simulação do poder.
import { highlight } from '../content/highlightRegex.js';

const ez = x => x * x * (3 - 2 * x);
const lerp = (a, b, x) => a + (b - a) * ez(Math.max(0, Math.min(1, x)));
const N = .6, R = .94;
// Relógio das demonstrações autônomas; os encerramentos seguem o tempo dos vídeos.
export const RESERVE_SPEED = 1.4;
export const advanceReserveClock = (elapsed, dt) => elapsed + Math.max(0, Math.min(100, dt)) * RESERVE_SPEED;
const clip = (e, l, r) => { const v = 'inset(0 ' + (100 - r).toFixed(3) + '% 0 ' + l.toFixed(3) + '%)'; if (e.style.clipPath !== v) e.style.clipPath = v; };
const raf1 = fn => { let p = 0; return () => { if (p) return; p = requestAnimationFrame(() => { p = 0; fn(); }); }; };

export function mkbar(w, label) {
  w.className = 'bar';
  w.innerHTML = '<div class="bl"><span>' + label + '</span><b class="bs"></b></div><div class="trk"><div class="zn"></div><div class="fl"></div><div class="ex"></div><div class="mk"></div></div>';
  const q = s => w.querySelector(s);
  return { fl: q('.fl'), ex: q('.ex'), zn: q('.zn'), mk: q('.mk'), bs: q('.bs'), w };
}

// ---- Estados de cada demonstração: [valor, limite, instável, rótulo, opacidade, expansão] ----
function overloadState(t) {
  const m = t % 9000, L = .75;
  if (m < 3000) { const v = lerp(0, 1, m / 3000); return [v, L, false, v > L ? 'Concluindo absorção' : v > .6 ? 'Perto do limite' : 'Dentro do limite']; }
  if (m < 3700) return [1, L, true, 'SOBRECARGA: vazamento'];
  if (m < 7900) return [lerp(1, 0, (m - 3700) / 4200), L, true, 'SOBRECARGA: vazamento'];
  return [0, L, false, 'Reservatório vazio'];
}
export function activationState(t) {
  const m = t % 9400;
  if (m < 2600) return [lerp(0, N, m / 2600), N, false, 'Reserva convencional', 1, 0];
  if (m < 3100) return [N, N, false, 'Limite convencional', 1, 0];
  if (m < 3500) return [lerp(N, .64, (m - 3100) / 400), N, false, 'Concluindo absorção', 1, 0];
  if (m < 4700) { const c = ez((m - 3500) / 1200); return [.64, N + (R - N) * c, false, 'Excedente sustentando a Rupture', 1, c]; }
  if (m < 6900) return [lerp(.64, R, (m - 4700) / 2200), R, false, 'Reserva expandida', 1, 1];
  if (m < 8500) return [R, R, false, 'Reserva expandida', 1, 1];
  if (m < 8900) return [R, R, false, 'Reserva expandida', 1 - ez((m - 8500) / 400), 1];
  return [0, N, false, 'Reserva convencional', ez((m - 8900) / 500), 0];
}
// Tempos medidos nos MP4 aprovados. O vídeo é o relógio da demonstração;
// não aplicar RESERVE_SPEED a estes quatro ciclos, para não criar desfasagem.
export function voluntaryState(t) {
  // Vídeos sem sobretudo (1920×1440): esforço/soco inicia a dissipação em ~1,9 s; a energia
  // deixa o punho até ~2,9 s; a máscara se desfaz entre ~3,45 s e ~3,8 s.
  const m = t % 5500;
  if (m < 1900) return [R, R, false, 'Rupture estável', 1, 1];
  if (m < 2900) return [lerp(R, N, (m - 1900) / 1000), R, false, 'Dissipando o excedente', 1, 1];
  if (m < 3450) return [N, R, false, 'Excedente dissipado', 1, 1];
  if (m < 3800) { const c = 1 - ez((m - 3450) / 350); return [N, N + (R - N) * c, false, 'Transformação encerrada', 1, c]; }
  return [N, N, false, 'Reserva convencional estável', 1, 0];
}
// Mesma escala absoluta para os dois estados: N é a reserva convencional estável;
// R é simultaneamente a reserva estável expandida e a tolerância máxima convencional.
// Tempos medidos nos vídeos sem sobretudo (6,4 s): instante em que os selos são recolocados
// (início do clarão) e instante em que o brilho do vazamento se apaga (reservatório vazio).
export const RESEAL_TIMES = Object.freeze({ reserva:1710, sobrecarga:1600, empty:4750 });
export function resealState(t, mode = 'reserva') {
  const m = Math.max(0, Math.min(6400, t));
  const overloaded = mode === 'sobrecarga', at = RESEAL_TIMES[overloaded?'sobrecarga':'reserva'];
  if (m < at) {
    // Sobrecarga transformada já vaza energia, mas permanece acima de R até recolocar.
    const v = overloaded ? lerp(1, .97, m / at) : R;
    return [v, R, overloaded, overloaded?'Rupture · SOBRECARGA: vazamento':'Rupture estável', 1, 1];
  }
  // Reserva: v continua exatamente R ao restabelecer N. Sobrecarga: apenas v > R
  // é dissipado instantaneamente. A energia tolerável fica armazenada e vaza até zero.
  if (m < RESEAL_TIMES.empty) return [lerp(R, 0, (m - at) / (RESEAL_TIMES.empty - at)), N, true,
    overloaded && m < at + 200 ? 'Selos recolocados · dissipação imediata' : 'SOBRECARGA: vazamento', 1, 0];
  return [0, N, false, 'Reservatório vazio', 1, 0];
}
export const RESEAL_DESCRIPTION = 'A recolocação dos selos encerra a Rupture, submetendo o excedente à Sobrecarga convencional.<br><br>Na Rupture sem Sobrecarga, a energia é conservada.<br><br>Na Rupture em Sobrecarga, dissipa-se imediatamente a energia acima da tolerância máxima da sobrecarga convencional.';
export const RESEAL_MEDIA = Object.freeze({
  reserva: {video:'assets/video/encerramentos/recolocacao-selos-v1.mp4',poster:'assets/video/encerramentos/recolocacao-selos-v1.png'},
  sobrecarga: {video:'assets/video/encerramentos/recolocacao-selos-sobrecarga-v1.mp4',poster:'assets/video/encerramentos/recolocacao-selos-sobrecarga-v1.png'}
});
function resealCopy() {
  return RESEAL_DESCRIPTION.split(/(Na Rupture sem Sobrecarga|Na Rupture em Sobrecarga)/g).map(part=>{
    const mode=part==='Na Rupture sem Sobrecarga'?'reserva':part==='Na Rupture em Sobrecarga'?'sobrecarga':null;
    if(!mode)return highlight(part);
    return '<span class="k" role="button" tabindex="0" aria-pressed="'+(mode==='reserva')+'" aria-controls="end-bar-1 reseal-video" data-reseal-mode="'+mode+'" style="cursor:pointer;text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:1px;'+(mode==='reserva'?'outline:1px solid var(--pu2);outline-offset:2px;':'')+'">'+highlight(part)+'</span>';
  }).join('');
}
export function ruptureOverloadState(t) {
  const m = t % 7500;
  // Vídeo sem sobretudo: máscara se desfaz entre ~2,6 s e ~3,05 s; brilho do vazamento some em ~6,3 s.
  if (m < 2600) return [lerp(1, N, m / 2600), R, true, 'SOBRECARGA: vazamento', 1, 1];
  if (m < 3050) { const c = 1 - ez((m - 2600) / 450); return [N, N + (R - N) * c, true, 'Rupture encerrada · Sobrecarga', 1, c]; }
  if (m < 6300) return [lerp(N, 0, (m - 3050) / 3250), N, true, 'SOBRECARGA: vazamento', 1, 0];
  return [0, N, false, 'Estabilidade restabelecida', 1, 0];
}
export function metabolicState(t) {
  const m = t % 3000;
  // Vídeo sem sobretudo: a máscara começa a ruir em ~1,04 s e termina em ~1,22 s.
  if (m < 710) return [R, R, false, 'Rupture ativa', 1, 1];
  if (m < 1040) return [R, R, false, 'Limite metabólico atingido', 1, 1];
  if (m < 1220) { const c = 1 - ez((m - 1040) / 180), v = R * c; return [v, N + (R - N) * c, false, 'Colapso do reservatório', 1, c]; }
  return [0, N, false, 'Reserva esvaziada', 1, 0];
}
const END_SLUGS=['voluntario','recolocacao-selos','sobrecarga','limite-metabolico'];
function createEndMedia(topic, i, title) {
  const box=document.createElement('div'); box.className='end-video';
  Object.assign(box.style,{display:'block',width:'100%',maxWidth:'420px',margin:'4px auto 18px',textAlign:'center',minWidth:'0'});
  const v=document.createElement('video');
  const base=new URL('assets/video/encerramentos/'+END_SLUGS[i]+'-v1',document.baseURI).href;
  v.poster=base+'.png'; v.dataset.src=base+'.mp4'; v.width=1920;v.height=1440;
  if(i===1){v.id='reseal-video';v.poster=new URL(RESEAL_MEDIA.reserva.poster,document.baseURI).href;v.dataset.src=new URL(RESEAL_MEDIA.reserva.video,document.baseURI).href;}
  v.muted=true;v.defaultMuted=true;v.playsInline=true;v.loop=true;v.preload='none';
  v.setAttribute('aria-label','Animação ilustrativa — '+title+(i===1?' na Rupture sem Sobrecarga':''));
  Object.assign(v.style,{display:'block',width:'100%',height:'auto',aspectRatio:'4 / 3',objectFit:'contain',background:'#fff',borderRadius:'8px',imageRendering:'auto',filter:'none',transform:'none'});
  const caption=document.createElement('small');caption.textContent='Animação ilustrativa.';
  Object.assign(caption.style,{display:'block',font:'400 .68rem/1.35 sans-serif',marginTop:'5px',color:'var(--mut,inherit)'});
  const frame=document.createElement('div');frame.dataset.closeOnVideo='';
  v.style.pointerEvents='none';
  Object.assign(frame.style,{cursor:'pointer',position:'relative',width:'100%',borderRadius:'8px',overflow:'hidden'});
  frame.appendChild(v);box.append(frame,caption);topic.appendChild(box);
  const surface=attachIllustrationSurface(v);
  return {v,box,failed:false,pending:false,caption,surface,revision:0};
}

// Percorre toda a extensão útil da faixa, sem perder o marcador na borda arredondada.
export function ruptureMarkerPosition(limit) {
  const f = Math.max(0, Math.min(1, limit / R));
  return `calc(${(f * 100).toFixed(5)}% - ${(f * 6).toFixed(5)}px)`;
}
function paintReserve(p, v, limit, unstable, label, alpha = 1, expansion = 0) {
  const Nn = p.w.id === 'b2' ? .75 : .6, stableOnly = p.w.id === 'b3' || p.w.id === 'end-bar-0' || p.w.id === 'end-bar-3', scale = stableOnly ? 1 / R : 1;
  const pct = x => Math.max(0, Math.min(100, x * scale * 100));
  // No encerramento por selos, a fronteira estável se move sem reescalar a energia.
  const reseal=p.w.id==='end-bar-1', boundary=reseal?limit:Nn;
  clip(p.fl, 0, pct(Math.min(v, boundary))); clip(p.ex, pct(boundary), pct(Math.max(v, boundary)));
  clip(p.zn, pct(boundary), reseal?pct(expansion?1:R):100);
  const zoneOpacity = (reseal?1:1 - expansion).toFixed(3); if (p._zoneOpacity !== zoneOpacity) { p._zoneOpacity = zoneOpacity; p.zn.style.opacity = zoneOpacity; }
  const marker = p.w.id === 'b3' ? ruptureMarkerPosition(limit) : 'min(' + pct(limit).toFixed(2) + '%, calc(100% - 3px))'; if (p._marker !== marker) { p._marker = marker; p.mk.style.left = marker; }
  const filter = unstable ? 'brightness(1.9) saturate(.45)' : `brightness(${(1 + 1.1 * (1 - expansion)).toFixed(3)}) saturate(${(.35 + .65 * expansion).toFixed(3)})`;
  if (p._filter !== filter) { p._filter = filter; p.ex.style.filter = filter; }
  if (p._unstable !== unstable) { p._unstable = unstable; p.w.classList.toggle('ov', unstable); }
  const opacity = alpha.toFixed(3); if (p._opacity !== opacity) { p._opacity = opacity; p.w.style.opacity = opacity; }
  if (p.bs.textContent !== label) p.bs.textContent = label;
}

const detailOwner = el => el.closest('.end-quad') || el.closest('.desk-detail')?._owner || null;
const isActive = el => !document.hidden && !!el.closest('section.on');
const isVisible = el => { const r = el.getBoundingClientRect(); return isActive(el) && r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };

/** Cria e liga todas as barras dentro de root. Requer os quadrantes de #q3 já construídos. */
export function createReserveBars(root, { motion = () => true, mobile = document.documentElement.dataset.layout === 'mobile' } = {}) {
  const q = s => root.querySelector(s);
  const cycleNode = q('#b1');
  const p1 = cycleNode ? mkbar(cycleNode, 'RESERVA DE ENERGIA') : null;
  const p2 = mkbar(q('#b2'), 'RESERVA × LIMITE'), p3 = mkbar(q('#b3'), 'RESERVA DA RUPTURE');
  if (p1) { p1.zn.style.display = p1.ex.style.display = p1.mk.style.display = 'none'; p1.w.classList.add('sm'); }

  // Reserva do ciclo (p1): o nível acompanha a etapa escolhida.
  let lvl = 40;
  const setCycle = i => {
    if (!p1) return;
    const m = ['stay', 'up', 'stay', 'glow', 'down'][i];
    if (m === 'up') lvl = 100; if (m === 'down') lvl = 10;
    clip(p1.fl, 0, lvl);
    p1.bs.textContent = ['= Sem alteração', '↑ Subindo', '= Mantendo', '✦ Brilhando', '↓ Reduzindo'][i];
    p1.w.classList.toggle('hold', m === 'glow');
  };
  const onCycle = e => setCycle(e.detail);
  if (p1) { document.addEventListener('fearness:cycle', onCycle); setCycle(0); }

  // Quadrante de encerramento: quatro demonstrações dentro do detalhe do último cartão de #q3.
  const endQuad = q('#q3 .q:last-child'); endQuad.classList.add('end-quad');
  const endGroup = document.createElement('div'); endGroup.className = 'end-reserves end-tabbed'; endQuad.querySelector('.d').appendChild(endGroup);
  const endTitles = ['Encerramento voluntário', 'Encerramento por recolocação dos selos', 'Encerramento por Sobrecarga', 'Encerramento por limite metabólico'];
  const endDescriptions = [
    'Em condições estáveis, Fearness pode encerrar voluntariamente a transformação dissipando o excedente que a sustenta, retornando à sua condição convencional com a reserva estável.',
    RESEAL_DESCRIPTION,
    'Durante a Sobrecarga da transformação, o esgotamento do excedente encerra a Rupture, e a instabilidade energética mantém o vazamento passivo até a reserva chegar a zero.',
    'Ao atingir o limite metabólico crítico, a instabilidade do organismo compromete a contenção energética, provocando o colapso do reservatório e a dissipação involuntária de toda a energia armazenada, o que encerra a transformação.'];
  const endTabs=document.createElement('div');endTabs.className='end-tabs';endTabs.setAttribute('role','tablist');endTabs.setAttribute('aria-label','Formas de encerramento da Rupture');endTabs.setAttribute('aria-orientation','horizontal');
  const endLabels=['Dissipação','Selos','Sobrecarga','Limite'];
  const endTabControls=endTitles.map((title,i)=>{
    const tab=document.createElement('span');tab.className='end-tab';tab.id='end-tab-'+i;tab.setAttribute('role','tab');tab.setAttribute('aria-label',title);tab.setAttribute('aria-controls','end-topic-'+i);tab.setAttribute('aria-selected',String(i===0));tab.tabIndex=i===0?0:-1;
    const numeral=document.createElement('span');numeral.className='end-tab-numeral';numeral.textContent=['I','II','III','IV'][i];
    const label=document.createElement('span');label.textContent=endLabels[i];tab.append(numeral,label);endTabs.appendChild(tab);return tab;
  });
  const endPanels=document.createElement('div');endPanels.className='end-panels';endGroup.append(endTabs,endPanels);
  let selectedEnd=0;
  const endBars = endTitles.map((title, i) => {
    const topic = document.createElement('div'); topic.className = 'end-topic';topic.id='end-topic-'+i;topic.setAttribute('role','tabpanel');topic.setAttribute('aria-labelledby','end-tab-'+i);topic.hidden=i!==0;topic.inert=i!==0;
    const desc = document.createElement('div'); desc.className = 'end-description'; desc.innerHTML = i===1?resealCopy():highlight(endDescriptions[i]); topic.appendChild(desc);
    const el = document.createElement('div'); el.id = 'end-bar-' + i; topic.appendChild(el); endPanels.appendChild(topic);
    const p = mkbar(el, title); p.media=createEndMedia(topic,i,title); p.topic=topic; if(i===1)p.mode='reserva'; return p;
  });

  // Os dois exemplos gerais mantêm o relógio original; os encerramentos usam currentTime do MP4.
  const clocks = new Map(), visible = new Set(); let frame = 0, last = 0, disposed=false, focusedEnd=null;
  // No mobile, rolagem e toque não suspendem as demonstrações que estão em foco.
  const canRun=()=>!disposed&&!document.hidden&&motion()&&(mobile||!interactionBusy());
  const configs = [...(p1 ? [[p1, null]] : []), [p2, overloadState], [p3, activationState], ...endBars.map((p, i) => [p, [voluntaryState, t=>resealState(t,p.mode), ruptureOverloadState, metabolicState][i]])];
  const ac=new AbortController();
  const listen=(el,n,fn,opts={})=>el.addEventListener(n,fn,{...opts,signal:ac.signal});
  for(const [p,state] of configs){clocks.set(p,{state,t:0});if(state)paintReserve(p,...state(0));}
  const target=p=>p.topic||p.w;
  function relevant(p){
    if(p.topic?.hidden)return false;
    const owner=detailOwner(p.w);if(owner&&!owner.classList.contains('open'))return false;
    const el=target(p);if(!isVisible(el))return false;
    if(owner){const d=document.getElementById(owner.getAttribute('aria-controls'));if(!d)return false;const r=el.getBoundingClientRect(),dr=d.getBoundingClientRect();if(r.bottom<=dr.top||r.top>=dr.bottom)return false;}
    return true;
  }
  // Área realmente disponível ao leitor, descontando a navegação fixa.
  function mobileViewport(){
    const vp=window.visualViewport, top=vp?.offsetTop||0;
    const bottom=top+(vp?.height||innerHeight);
    const nav=document.getElementById('nav')?.getBoundingClientRect();
    return {top:nav&&nav.bottom>top&&nav.top<bottom?Math.min(bottom,nav.bottom):top,bottom};
  }
  function mobileEndScore(p,view){
    if(p.topic.hidden||!isActive(p.w)||!endQuad.classList.contains('open'))return Infinity;
    const detail=endQuad.querySelector('.d')?.getBoundingClientRect();
    if(!detail)return Infinity;
    const top=Math.max(view.top,detail.top), bottom=Math.min(view.bottom,detail.bottom);
    if(bottom<=top)return Infinity;
    const bar=p.w.getBoundingClientRect(),video=p.media.v.getBoundingClientRect();
    const heightInView=r=>r.width>0&&r.height>0?Math.max(0,Math.min(bottom,r.bottom)-Math.max(top,r.top)):0;
    // O texto introdutório por si só não inicia o vídeo.
    if(!heightInView(bar)&&!heightInView(video))return Infinity;
    return Math.abs((bar.top+video.bottom)/2-(view.top+view.bottom)/2);
  }
  function refreshVisibility(){
    if(!mobile){for(const [p] of configs){if(relevant(p))visible.add(p);else visible.delete(p);}return;}
    const view=mobileViewport();
    for(const [p] of configs){
      if(p.media){visible.delete(p);continue;}
      const r=p.w.getBoundingClientRect();
      if(relevant(p)&&r.bottom>view.top&&r.top<view.bottom)visible.add(p);else visible.delete(p);
    }
    // Somente um encerramento pode reproduzir: o par mais próximo do centro visível.
    let best=null,bestScore=Infinity;
    for(const p of endBars){const score=mobileEndScore(p,view);if(score<bestScore){best=p;bestScore=score;}}
    // Pequena tolerância na fronteira para evitar alternância por um pixel.
    if(best&&focusedEnd&&mobileEndScore(focusedEnd,view)<=bestScore+8)best=focusedEnd;
    focusedEnd=best;
    if(best)visible.add(best);
  }
  function playMedia(p){
    const m=p.media;if(!m||m.failed)return;m.wanted=true;if(m.pending)return;
    const v=m.v;m.surface.setActive(true);if(!v.hasAttribute('src')){v.src=v.dataset.src;v.preload='auto';v.load();}
    if(!v.paused)return;m.pending=true;v.muted=true;
    const revision=m.revision;
    const promise=v.play();if(promise)promise.catch(err=>{if(revision!==m.revision||disposed)return;if(err.name!=='AbortError'&&!disposed&&(v.error||err.name==='NotAllowedError'||err.name==='NotSupportedError')){m.failed=true;m.surface.setActive(false);m.caption.textContent='Animação indisponível. Reabra o bloco para tentar novamente.';}else if(mobile&&err.name==='AbortError'&&m.wanted)refresh();}).finally(()=>{if(revision!==m.revision||disposed)return;m.pending=false;if(!m.wanted)v.pause();});else m.pending=false;
  }
  function pauseMedia(p){
    const m=p.media;if(!m)return;
    const wasWanted=m.wanted;m.wanted=false;m.surface.setActive(false);m.v.pause();
    if(mobile&&wasWanted&&!m.failed&&m.v.readyState>=1){const c=clocks.get(p);c.t=m.v.currentTime*1000;paintReserve(p,...c.state(c.t));}
  }
  function run(t) {
    frame=0;if(!canRun()||!visible.size){sync();return;}
    const dt=last?t-last:0;last=t;
    for (const p of visible) {
      if (p === p1) continue;
      const c = clocks.get(p);
      if (!c) continue;
      if(p.media){const v=p.media.v; if(!p.media.failed&&v.readyState>=1)c.t=v.currentTime*1000;}
      else c.t=advanceReserveClock(c.t,dt);
      paintReserve(p,...c.state(c.t));
    }
    if([...visible].some(p=>p!==p1))frame=requestAnimationFrame(run);
  }
  function sync(){
    const enabled=canRun();
    // Pare todos os vídeos não selecionados antes de iniciar o escolhido (ambos os layouts).
    for(const p of endBars)if(!enabled||p.topic.hidden||!visible.has(p))pauseMedia(p);
    for(const p of endBars)if(enabled&&!p.topic.hidden&&visible.has(p))playMedia(p);
    for(const [p] of configs)p.w.classList.toggle('running',enabled&&visible.has(p));
    if(!enabled||![...visible].some(p=>p!==p1)){if(frame)cancelAnimationFrame(frame);frame=0;last=0;return;}
    if(!frame){last=0;frame=requestAnimationFrame(run);}
  }
  const refresh=raf1(()=>{if(disposed)return;refreshVisibility();sync();});
  // O mesmo elemento de vídeo e a mesma barra são reutilizados; o relógio reinicia em zero.
  const reseal=endBars[1], modeControls=[...reseal.topic.querySelectorAll('[data-reseal-mode]')];
  function selectReseal(mode){
    if(disposed||!Object.hasOwn(RESEAL_MEDIA,mode)||reseal.mode===mode)return;
    const m=reseal.media,v=m.v;
    pauseMedia(reseal);m.revision++;m.pending=false;m.failed=false;
    v.removeAttribute('src');v.preload='none';
    v.poster=new URL(RESEAL_MEDIA[mode].poster,document.baseURI).href;
    v.dataset.src=new URL(RESEAL_MEDIA[mode].video,document.baseURI).href;
    v.load();
    reseal.mode=mode;
    v.setAttribute('aria-label','Animação ilustrativa — Recolocação dos selos '+(mode==='reserva'?'na Rupture sem Sobrecarga':'durante a Sobrecarga na Rupture'));
    m.caption.textContent='Animação ilustrativa.';
    const c=clocks.get(reseal);c.t=0;paintReserve(reseal,...c.state(0));
    for(const el of modeControls){const selected=el.dataset.resealMode===mode;el.setAttribute('aria-pressed',String(selected));el.style.outline=selected?'1px solid var(--pu2)':'';el.style.outlineOffset=selected?'2px':'';}
    refreshVisibility();sync();
  }
  for(const el of modeControls){
    const activate=event=>{event.preventDefault();event.stopPropagation();selectReseal(el.dataset.resealMode);};
    listen(el,'click',activate);
    listen(el,'keydown',event=>{if(event.key==='Enter'||event.key===' ')activate(event);});
  }
  // Miniabas: somente o painel selecionado participa do layout e da reprodução.
  let panelAnimation=null;
  function selectEnding(index,{focus=false,animate=true}={}){
    if(disposed||!Number.isInteger(index)||index<0||index>=endBars.length)return;
    if(index===selectedEnd){if(focus)endTabControls[index].focus({preventScroll:true});return;}
    const previous=selectedEnd,old=endBars[previous],next=endBars[index];
    panelAnimation?.cancel();panelAnimation=null;
    pauseMedia(old);visible.delete(old);focusedEnd=null;
    if(old.topic.contains(document.activeElement))document.activeElement.blur();
    selectedEnd=index;
    for(let i=0;i<endBars.length;i++){
      const chosen=i===index,p=endBars[i],tab=endTabControls[i];
      p.topic.hidden=!chosen;p.topic.inert=!chosen;tab.setAttribute('aria-selected',String(chosen));tab.tabIndex=chosen?0:-1;
    }
    // Ao mudar de encerramento, a animação e a barra começam juntas em zero.
    const v=next.media.v,c=clocks.get(next);c.t=0;
    if(v.readyState>=1){try{v.currentTime=0;}catch(_){}}
    paintReserve(next,...c.state(0));
    if(focus)endTabControls[index].focus({preventScroll:true});
    if(animate&&motion()&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&typeof next.topic.animate==='function'){
      panelAnimation=next.topic.animate([{transform:`translateX(${index>previous?24:-24}px)`,opacity:.4},{transform:'translateX(0)',opacity:1}],{duration:220,easing:'ease-out'});
    }
    refreshVisibility();sync();refresh();
  }
  for(const [i,tab] of endTabControls.entries()){
    listen(tab,'click',event=>{event.preventDefault();event.stopPropagation();selectEnding(i);});
    listen(tab,'keydown',event=>{
      let next=i;
      if(event.key==='ArrowRight')next=(i+1)%endBars.length;
      else if(event.key==='ArrowLeft')next=(i+endBars.length-1)%endBars.length;
      else if(event.key==='Home')next=0;
      else if(event.key==='End')next=endBars.length-1;
      else if(event.key!=='Enter'&&event.key!==' ')return;
      event.preventDefault();event.stopPropagation();selectEnding(next,{focus:true});
    });
  }
  // Deslize local no mobile: não concorre com o gesto das três abas principais.
  // A rolagem vertical e o zoom nativo continuam disponíveis.
  let endSwipe=null,suppressEndClick=0;
  if(mobile){
    listen(endGroup,'pointerdown',event=>{
      suppressEndClick=0;
      if(event.pointerType!=='touch'||!event.isPrimary){endSwipe=null;return;}
      endSwipe={id:event.pointerId,x:event.clientX,y:event.clientY};
    },{passive:true});
    listen(endGroup,'pointermove',event=>{
      const g=endSwipe;if(!g||event.pointerId!==g.id)return;
      if(Math.abs(event.clientY-g.y)>14&&Math.abs(event.clientY-g.y)>Math.abs(event.clientX-g.x))endSwipe=null;
    },{passive:true});
    listen(endGroup,'pointercancel',()=>{endSwipe=null;},{passive:true});
    listen(endGroup,'pointerup',event=>{
      const g=endSwipe;endSwipe=null;if(!g||event.pointerId!==g.id)return;
      const dx=event.clientX-g.x,dy=event.clientY-g.y;
      if(Math.abs(dx)<48||Math.abs(dx)<Math.abs(dy)*1.5)return;
      suppressEndClick=performance.now()+450;selectEnding(selectedEnd+(dx<0?1:-1));
    },{passive:true});
    listen(endGroup,'click',event=>{
      if(event.detail!==0&&performance.now()<suppressEndClick){event.preventDefault();event.stopImmediatePropagation();suppressEndClick=0;}
    },{capture:true});
  }
  const io=new IntersectionObserver(refresh,{threshold:mobile?[0,.25,.5,.75,1]:0});
  for(const [p] of configs){io.observe(target(p));if(mobile&&p.media){io.observe(p.w);io.observe(p.media.v);}}
  const ro=mobile&&typeof ResizeObserver==='function'?new ResizeObserver(refresh):null;
  ro?.observe(endGroup);for(const p of endBars)ro?.observe(p.w);
  for(const p of endBars){const m=p.media;
    listen(m.v,'error',()=>{if(disposed||!m.v.hasAttribute('src'))return;m.failed=true;m.surface.setActive(false);m.caption.textContent='Animação indisponível. Reabra o bloco para tentar novamente.';sync();});
    listen(m.v,'loadedmetadata',()=>{if(!visible.has(p)||!motion()||(mobile&&!canRun()))m.v.pause();});
    listen(m.v,'playing',()=>{if(p.topic.hidden||!m.wanted||!canRun()||!visible.has(p))pauseMedia(p);});
    listen(m.v,'canplay',refresh);
  }
  const onVis=()=>{if(document.hidden)sync();else refresh();};
  const onClosed=()=>{focusedEnd=null;for(const p of endBars){const c=clocks.get(p);c.t=0;visible.delete(p);pauseMedia(p);if(p.media.v.readyState>=1){try{p.media.v.currentTime=0;}catch(_){}}paintReserve(p,...c.state(0));}sync();};
  const onInteraction=()=>{if(mobile)refresh();else if(interactionBusy())sync();else refresh();};listen(document,INTERACTION_EVENT,onInteraction);
  listen(document,'fearness:tab',refresh);listen(window,'scroll',refresh,{passive:true,capture:true});listen(window,'resize',refresh,{passive:true});
  if(mobile&&window.visualViewport){listen(window.visualViewport,'resize',refresh,{passive:true});listen(window.visualViewport,'scroll',refresh,{passive:true});}
  listen(document,'visibilitychange',onVis);listen(endQuad,'q:closed',onClosed);listen(endQuad,'q:opened',()=>{for(const p of endBars){const m=p.media;if(m.failed){m.failed=false;m.caption.textContent='Animação ilustrativa.';m.v.removeAttribute('src');}}refresh();});
  const mqReduced=matchMedia('(prefers-reduced-motion: reduce)');listen(mqReduced,'change',sync);listen(document,SETTINGS_EVENT,sync);
  refresh();
  return {
    refresh,
    destroy() {
      disposed=true;panelAnimation?.cancel();ac.abort();io.disconnect();ro?.disconnect();cancelAnimationFrame(frame);
      if (p1) document.removeEventListener('fearness:cycle',onCycle);
      for(const p of endBars){pauseMedia(p);p.media.surface.destroy();p.media.v.removeAttribute('src');p.media.v.load();}
      endGroup.remove();endQuad.classList.remove('end-quad');
    }
  };
}
