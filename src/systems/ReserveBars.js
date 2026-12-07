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
  const m = t % 5500;
  if (m < 1650) return [R, R, false, 'Rupture estável', 1, 1];
  if (m < 2600) return [lerp(R, N, (m - 1650) / 950), R, false, 'Dissipando o excedente', 1, 1];
  if (m < 3400) { const c = 1 - ez((m - 2600) / 800); return [N, N + (R - N) * c, false, 'Transformação encerrada', 1, c]; }
  return [N, N, false, 'Reserva convencional estável', 1, 0];
}
// Recolocação dos selos: escala ilustrativa, sem definir capacidades canônicas.
// A descarga visível começa em ~1,65 s; o vazamento se encerra em ~4,5 s.
export function resealState(t) {
  const m = Math.max(0, Math.min(6400, t));
  const tolerance = .78; // tolerância convencional ilustrativa: N < tolerance < R
  if (m < 1650) return [R, R, false, 'Rupture estável', 1, 1];
  if (m < 1800) {
    const x = (m - 1650) / 150, c = 1 - ez(x);
    return [lerp(R, tolerance, x), N + (R - N) * c, true, 'Selos recolocados · dissipação imediata', 1, c];
  }
  if (m < 4500) return [lerp(tolerance, 0, (m - 1800) / 2700), N, true, 'SOBRECARGA: vazamento', 1, 0];
  return [0, N, false, 'Estabilidade restabelecida', 1, 0];
}
export function ruptureOverloadState(t) {
  const m = t % 7500;
  if (m < 2450) return [lerp(1, N, m / 2450), R, true, 'SOBRECARGA: vazamento', 1, 1];
  if (m < 2900) { const c = 1 - ez((m - 2450) / 450); return [N, N + (R - N) * c, true, 'Rupture encerrada · Sobrecarga', 1, c]; }
  if (m < 5900) return [lerp(N, 0, (m - 2900) / 3000), N, true, 'SOBRECARGA: vazamento', 1, 0];
  return [0, N, false, 'Estabilidade restabelecida', 1, 0];
}
export function metabolicState(t) {
  const m = t % 3000;
  if (m < 850) return [R, R, false, 'Rupture ativa', 1, 1];
  if (m < 1180) return [R, R, false, 'Limite metabólico atingido', 1, 1];
  if (m < 1350) { const c = 1 - ez((m - 1180) / 170), v = R * c; return [v, N + (R - N) * c, false, 'Colapso do reservatório', 1, c]; }
  return [0, N, false, 'Reserva esvaziada', 1, 0];
}
const END_SLUGS=['voluntario','recolocacao-selos','sobrecarga','limite-metabolico'];
function createEndMedia(topic, i, title) {
  const box=document.createElement('div'); box.className='end-video';
  Object.assign(box.style,{display:'block',width:'100%',maxWidth:'420px',margin:'4px auto 18px',textAlign:'center',minWidth:'0'});
  const v=document.createElement('video');
  const base=new URL('assets/video/encerramentos/'+END_SLUGS[i]+'-v1',document.baseURI).href;
  v.poster=base+'.png'; v.dataset.src=base+'.mp4'; v.width=1920;v.height=1440;
  v.muted=true;v.defaultMuted=true;v.playsInline=true;v.loop=true;v.preload='none';
  v.setAttribute('aria-label','Animação ilustrativa — '+title);
  Object.assign(v.style,{display:'block',width:'100%',height:'auto',aspectRatio:'4 / 3',objectFit:'contain',background:'#fff',borderRadius:'8px',imageRendering:'auto',filter:'none',transform:'none'});
  const caption=document.createElement('small');caption.textContent='Animação ilustrativa.';
  Object.assign(caption.style,{display:'block',font:'400 .68rem/1.35 sans-serif',marginTop:'5px',color:'var(--mut,inherit)'});
  const frame=document.createElement('div');
  Object.assign(frame.style,{position:'relative',width:'100%',borderRadius:'8px',overflow:'hidden'});
  frame.appendChild(v);box.append(frame,caption);topic.appendChild(box);
  const surface=attachIllustrationSurface(v);
  return {v,box,failed:false,pending:false,caption,surface};
}

// Percorre toda a extensão útil da faixa, sem perder o marcador na borda arredondada.
export function ruptureMarkerPosition(limit) {
  const f = Math.max(0, Math.min(1, limit / R));
  return `calc(${(f * 100).toFixed(5)}% - ${(f * 6).toFixed(5)}px)`;
}
function paintReserve(p, v, limit, unstable, label, alpha = 1, expansion = 0) {
  const Nn = p.w.id === 'b2' ? .75 : .6, stableOnly = p.w.id === 'b3' || p.w.id === 'end-bar-0' || p.w.id === 'end-bar-3', scale = stableOnly ? 1 / R : 1;
  const pct = x => Math.max(0, Math.min(100, x * scale * 100));
  clip(p.fl, 0, pct(Math.min(v, Nn))); clip(p.ex, pct(Nn), pct(Math.max(v, Nn)));
  clip(p.zn, pct(Nn), 100);
  const zoneOpacity = (1 - expansion).toFixed(3); if (p._zoneOpacity !== zoneOpacity) { p._zoneOpacity = zoneOpacity; p.zn.style.opacity = zoneOpacity; }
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
  const endGroup = document.createElement('div'); endGroup.className = 'end-reserves'; endQuad.querySelector('.d').appendChild(endGroup);
  const endTitles = ['Encerramento voluntário', 'Encerramento por recolocação dos selos', 'Encerramento por Sobrecarga', 'Encerramento por limite metabólico'];
  const endDescriptions = [
    'Em condições estáveis, Fearness pode encerrar voluntariamente a transformação dissipando o excedente que a sustenta, retornando à sua condição convencional com a reserva estável.',
    'A recolocação dos selos encerra a Rupture e dissipa imediatamente a energia acima da tolerância máxima convencional. O excedente remanescente desencadeia a Sobrecarga convencional.',
    'Durante a Sobrecarga da transformação, o esgotamento do excedente encerra a Rupture, e a instabilidade energética mantém o vazamento passivo até a reserva chegar a zero.',
    'Ao atingir o limite metabólico crítico, a instabilidade do organismo compromete a contenção energética, provocando o colapso do reservatório e a dissipação involuntária de toda a energia armazenada, o que encerra a transformação.'];
  const endBars = endTitles.map((title, i) => {
    const topic = document.createElement('div'); topic.className = 'end-topic';
    const desc = document.createElement('div'); desc.className = 'end-description'; desc.innerHTML = highlight(endDescriptions[i]); topic.appendChild(desc);
    const el = document.createElement('div'); el.id = 'end-bar-' + i; topic.appendChild(el); endGroup.appendChild(topic);
    const p = mkbar(el, title); p.media=createEndMedia(topic,i,title); p.topic=topic; return p;
  });

  // Os dois exemplos gerais mantêm o relógio original; os encerramentos usam currentTime do MP4.
  const clocks = new Map(), visible = new Set(); let frame = 0, last = 0, disposed=false, focusedEnd=null;
  // No mobile, rolagem e toque não suspendem as demonstrações que estão em foco.
  const canRun=()=>!disposed&&!document.hidden&&motion()&&(mobile||!interactionBusy());
  const configs = [...(p1 ? [[p1, null]] : []), [p2, overloadState], [p3, activationState], ...endBars.map((p, i) => [p, [voluntaryState, resealState, ruptureOverloadState, metabolicState][i]])];
  const ac=new AbortController();
  const listen=(el,n,fn,opts={})=>el.addEventListener(n,fn,{...opts,signal:ac.signal});
  for(const [p,state] of configs){clocks.set(p,{state,t:0});if(state)paintReserve(p,...state(0));}
  const target=p=>p.topic||p.w;
  function relevant(p){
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
    if(!isActive(p.w)||!endQuad.classList.contains('open'))return Infinity;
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
    const promise=v.play();if(promise)promise.catch(err=>{if(err.name!=='AbortError'&&!disposed&&(v.error||err.name==='NotAllowedError'||err.name==='NotSupportedError')){m.failed=true;m.surface.setActive(false);m.caption.textContent='Animação indisponível. Reabra o bloco para tentar novamente.';}else if(mobile&&err.name==='AbortError'&&m.wanted)refresh();}).finally(()=>{m.pending=false;if(mobile&&!m.wanted)v.pause();});else m.pending=false;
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
    if(mobile){
      // Pare os anteriores antes de iniciar o novo, inclusive quando dois pares estão visíveis.
      for(const p of endBars)if(!enabled||!visible.has(p))pauseMedia(p);
      for(const p of endBars)if(enabled&&visible.has(p))playMedia(p);
    }else for(const p of endBars){if(enabled&&visible.has(p))playMedia(p);else pauseMedia(p);}
    for(const [p] of configs)p.w.classList.toggle('running',enabled&&visible.has(p));
    if(!enabled||![...visible].some(p=>p!==p1)){if(frame)cancelAnimationFrame(frame);frame=0;last=0;return;}
    if(!frame){last=0;frame=requestAnimationFrame(run);}
  }
  const refresh=raf1(()=>{if(disposed)return;refreshVisibility();sync();});
  const io=new IntersectionObserver(refresh,{threshold:mobile?[0,.25,.5,.75,1]:0});
  for(const [p] of configs){io.observe(target(p));if(mobile&&p.media){io.observe(p.w);io.observe(p.media.v);}}
  const ro=mobile&&typeof ResizeObserver==='function'?new ResizeObserver(refresh):null;
  ro?.observe(endGroup);for(const p of endBars)ro?.observe(p.w);
  for(const p of endBars){const m=p.media;
    listen(m.v,'error',()=>{if(disposed||!m.v.hasAttribute('src'))return;m.failed=true;m.surface.setActive(false);m.caption.textContent='Animação indisponível. Reabra o bloco para tentar novamente.';sync();});
    listen(m.v,'loadedmetadata',()=>{if(!visible.has(p)||!motion()||(mobile&&!canRun()))m.v.pause();});
    if(mobile)listen(m.v,'playing',()=>{if(!m.wanted||!canRun()||!visible.has(p))pauseMedia(p);});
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
      disposed=true;ac.abort();io.disconnect();ro?.disconnect();cancelAnimationFrame(frame);
      if (p1) document.removeEventListener('fearness:cycle',onCycle);
      for(const p of endBars){pauseMedia(p);p.media.surface.destroy();p.media.v.removeAttribute('src');p.media.v.load();}
      endGroup.remove();endQuad.classList.remove('end-quad');
    }
  };
}
