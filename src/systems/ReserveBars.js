import {interactionBusy,INTERACTION_EVENT} from './interactionBudget.js';
import {SETTINGS_EVENT} from './preferences.js';
// Barras de energia (reserva, reserva × limite, reserva da Rupture e as três de encerramento).
// Sistema imperativo e independente do React: o relógio de cada barra só corre enquanto ela está visível.
// Valores e tempos são os do site anterior; são demonstrações ilustrativas, não uma simulação do poder.
import { highlight } from '../content/highlightRegex.js';

const ez = x => x * x * (3 - 2 * x);
const lerp = (a, b, x) => a + (b - a) * ez(Math.max(0, Math.min(1, x)));
const N = .6, R = .94;
// Fase 15.2: somente as demonstrações autônomas; o ciclo (b1) permanece intacto.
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
function voluntaryState(t) {
  const m = t % 7200;
  if (m < 1100) return [R, R, false, 'Rupture estável', 1, 1];
  if (m < 3900) return [lerp(R, N, (m - 1100) / 2800), R, false, 'Dissipando o excedente', 1, 1];
  if (m < 4500) { const c = 1 - ez((m - 3900) / 600); return [N, N + (R - N) * c, false, 'Transformação encerrada', 1, c]; }
  if (m < 6300) return [N, N, false, 'Reserva convencional estável', 1, 0];
  if (m < 6750) return [N, N, false, 'Reserva convencional estável', 1 - ez((m - 6300) / 450), 0];
  return [R, R, false, 'Rupture estável', ez((m - 6750) / 450), 1];
}
function ruptureOverloadState(t) {
  const m = t % 10800;
  if (m < 1100) return [R, R, false, 'Rupture estável', 1, 1];
  if (m < 2100) { const v = lerp(R, 1, (m - 1100) / 1000); return [v, R, false, v > R ? 'Concluindo absorção' : 'Reserva expandida', 1, 1]; }
  if (m < 2700) return [1, R, true, 'SOBRECARGA: vazamento', 1, 1];
  if (m < 4900) return [lerp(1, N, (m - 2700) / 2200), R, true, 'SOBRECARGA: vazamento', 1, 1];
  if (m < 5500) { const c = 1 - ez((m - 4900) / 600); return [N, N + (R - N) * c, true, 'Rupture encerrada · Sobrecarga', 1, c]; }
  if (m < 8400) return [lerp(N, 0, (m - 5500) / 2900), N, true, 'SOBRECARGA: vazamento', 1, 0];
  if (m < 9900) return [0, N, false, 'Estabilidade restabelecida', 1, 0];
  if (m < 10350) return [0, N, false, 'Estabilidade restabelecida', 1 - ez((m - 9900) / 450), 0];
  return [R, R, false, 'Rupture estável', ez((m - 10350) / 450), 1];
}
function metabolicState(t) {
  const m = t % 7400;
  if (m < 1300) return [R, R, false, 'Rupture ativa', 1, 1];
  if (m < 3000) return [R, R, false, 'Instabilidade metabólica crescente', 1, 1];
  if (m < 3600) return [R, R, false, 'Limite metabólico atingido', 1, 1];
  if (m < 4350) { const c = 1 - ez((m - 3600) / 750), v = R * c; return [v, Math.max(N, v), false, 'Colapso do reservatório', 1, c]; }
  if (m < 6500) return [0, N, false, 'Reserva esvaziada', 1, 0];
  if (m < 6950) return [0, N, false, 'Reserva esvaziada', 1 - ez((m - 6500) / 450), 0];
  return [R, R, false, 'Rupture ativa', ez((m - 6950) / 450), 1];
}

// Percorre toda a extensão útil da faixa, sem perder o marcador na borda arredondada.
export function ruptureMarkerPosition(limit) {
  const f = Math.max(0, Math.min(1, limit / R));
  return `calc(${(f * 100).toFixed(5)}% - ${(f * 6).toFixed(5)}px)`;
}
function paintReserve(p, v, limit, unstable, label, alpha = 1, expansion = 0) {
  const Nn = p.w.id === 'b2' ? .75 : .6, stableOnly = p.w.id === 'b3' || p.w.id === 'end-bar-0' || p.w.id === 'end-bar-2', scale = stableOnly ? 1 / R : 1;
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
export function createReserveBars(root, { motion = () => true } = {}) {
  const q = s => root.querySelector(s);
  const p1 = mkbar(q('#b1'), 'RESERVA DE ENERGIA'), p2 = mkbar(q('#b2'), 'RESERVA × LIMITE'), p3 = mkbar(q('#b3'), 'RESERVA DA RUPTURE');
  p1.zn.style.display = p1.ex.style.display = p1.mk.style.display = 'none'; p1.w.classList.add('sm');

  // Reserva do ciclo (p1): o nível acompanha a etapa escolhida.
  let lvl = 40;
  const setCycle = i => {
    const m = ['stay', 'up', 'stay', 'glow', 'down'][i];
    if (m === 'up') lvl = 100; if (m === 'down') lvl = 10;
    clip(p1.fl, 0, lvl);
    p1.bs.textContent = ['= Sem alteração', '↑ Subindo', '= Mantendo', '✦ Brilhando', '↓ Reduzindo'][i];
    p1.w.classList.toggle('hold', m === 'glow');
  };
  const onCycle = e => setCycle(e.detail);
  document.addEventListener('fearness:cycle', onCycle); setCycle(0);

  // Quadrante de encerramento: três demonstrações dentro do detalhe do último cartão de #q3.
  const endQuad = q('#q3 .q:last-child'); endQuad.classList.add('end-quad');
  const endGroup = document.createElement('div'); endGroup.className = 'end-reserves'; endQuad.querySelector('.d').appendChild(endGroup);
  const endTitles = ['Encerramento voluntário', 'Encerramento por Sobrecarga', 'Encerramento por limite metabólico'];
  const endDescriptions = [
    'Em condições estáveis, Fearness pode encerrar voluntariamente a transformação dissipando o excedente que a sustenta, retornando à sua condição convencional com a reserva estável.',
    'Durante a Sobrecarga da transformação, o esgotamento do excedente encerra a Rupture, e a instabilidade energética mantém o vazamento passivo até a reserva chegar a zero.',
    'Ao atingir o limite metabólico crítico, a instabilidade do organismo compromete a contenção energética, provocando o colapso do reservatório e a dissipação involuntária de toda a energia armazenada, o que encerra a transformação.'];
  const endBars = endTitles.map((title, i) => {
    const topic = document.createElement('div'); topic.className = 'end-topic';
    const desc = document.createElement('div'); desc.className = 'end-description'; desc.innerHTML = highlight(endDescriptions[i]); topic.appendChild(desc);
    const el = document.createElement('div'); el.id = 'end-bar-' + i; topic.appendChild(el); endGroup.appendChild(topic);
    return mkbar(el, title);
  });

  // Relógios: cada barra só avança enquanto visível.
  const clocks = new Map(), visible = new Set(); let frame = 0, last = 0;
  const configs = [[p1, null], [p2, overloadState], [p3, activationState], ...endBars.map((p, i) => [p, [voluntaryState, ruptureOverloadState, metabolicState][i]])];
  const byElement = new Map(configs.map(([p, state]) => { clocks.set(p, { state, t: 0 }); return [p.w, p]; }));
  function run(t) {
    frame = 0; if (document.hidden || interactionBusy() || !visible.size) return;
    const dt = last ? t - last : 0; last = t;
    for (const p of visible) { const c = clocks.get(p); if (!c || p === p1) continue; if (motion()) c.t = advanceReserveClock(c.t, dt); paintReserve(p, ...c.state(c.t)); }
    if (motion() && [...visible].some(p => p !== p1)) frame = requestAnimationFrame(run);
  }
  function sync() {
    if (document.hidden || interactionBusy() || !visible.size) { if (frame) cancelAnimationFrame(frame); frame = 0; last = 0; return; }
    if (!frame && [...visible].some(p => p !== p1)) { last = 0; frame = requestAnimationFrame(run); }
  }
  const io = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const p = byElement.get(entry.target); if (!p) continue;
      const owner = detailOwner(p.w);
      const on = entry.isIntersecting && entry.intersectionRatio > 0 && p.w.closest('section.on') && (!owner || owner.classList.contains('open'));
      if (on) { visible.add(p); p.w.classList.add('running'); } else { visible.delete(p); p.w.classList.remove('running'); }
    }
    sync();
  }, { threshold: 0 });
  for (const [p, state] of configs) { io.observe(p.w); if (state) paintReserve(p, ...state(0)); }
  // Revalidar na troca de aba, rolagem e redimensionamento: o observador sozinho pode manter o estado anterior.
  const refresh = raf1(() => {
    if(interactionBusy())return;
    for (const [p] of configs) {
      let on = isVisible(p.w); const end = detailOwner(p.w);
      if (end) { const d = document.getElementById(end.getAttribute('aria-controls')), r = p.w.getBoundingClientRect(), dr = d.getBoundingClientRect(); on = on && end.classList.contains('open') && r.bottom > dr.top && r.top < dr.bottom; }
      if (on) visible.add(p); else visible.delete(p);
      p.w.classList.toggle('running', on);
    }
    sync();
  });
  const onVis = () => { if (document.hidden) { for (const p of visible) p.w.classList.remove('running'); sync(); } else refresh(); };
  const onClosed = () => {
    if (!q('#q3 .end-quad.open')) { for (const p of endBars) { clocks.get(p).t = 0; visible.delete(p); p.w.classList.remove('running'); paintReserve(p, ...clocks.get(p).state(0)); } sync(); }
  };
  const onInteraction=()=>{if(interactionBusy())sync();else refresh();};document.addEventListener(INTERACTION_EVENT,onInteraction);
  document.addEventListener('fearness:tab', refresh); addEventListener('scroll', refresh, { passive: true }); addEventListener('resize', refresh, { passive: true });
  document.addEventListener('visibilitychange', onVis); endQuad.addEventListener('q:closed', onClosed);
  const mqReduced = matchMedia('(prefers-reduced-motion: reduce)'); mqReduced.addEventListener('change', sync);document.addEventListener(SETTINGS_EVENT,sync);
  return {
    refresh,
    destroy() {
      io.disconnect(); cancelAnimationFrame(frame);
      document.removeEventListener(INTERACTION_EVENT,onInteraction);document.removeEventListener('fearness:cycle', onCycle); document.removeEventListener('fearness:tab', refresh);
      removeEventListener('scroll', refresh); removeEventListener('resize', refresh); document.removeEventListener('visibilitychange', onVis);
      endQuad.removeEventListener('q:closed', onClosed); mqReduced.removeEventListener('change', sync);document.removeEventListener(SETTINGS_EVENT,sync); endGroup.remove(); endQuad.classList.remove('end-quad');
    }
  };
}
