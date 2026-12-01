import {followQuadrant,stopQuadrantScroll} from './QuadrantScroll.js';
import { protectHtml,protectedLabels } from '../content/protectedTerms.js';
// Grupo de quadrantes expansíveis (ilha imperativa).
// O React cria só o contêiner; os cartões são criados e movidos aqui, como no site anterior,
// porque o painel de leitura largo reposiciona o DOM e uma árvore controlada pelo React brigaria com isso.
import imageSizes from './data/media.desktop.js';
import { highlight } from '../content/highlightRegex.js';

const WIDE = new Set(['q0', 'q1', 'q2', 'q3', 'q0b', 'q3b']);
const ROMAN = new Set(['q0', 'q2', 'q3']);
const widePanels = new Map();
const scrollRecords = new WeakMap();
let env = { isDesktop: () => true, motion: () => true };
export const configureQuadrants = e => { env = { ...env, ...e }; };

function loadImg(img) {
  if (!img.dataset.src) return;
  const url = img.dataset.src, size = imageSizes.imageSizes[url];
  if (size) { img.width = size[0]; img.height = size[1]; }
  img.decoding = 'async'; img.src = url; delete img.dataset.src;
}

function qFree(d) { d.style.transition = 'none'; d.style.maxHeight = ''; void d.offsetHeight; d.style.transition = ''; }
function qOpenInline(b) {
  const d = b.querySelector('.d'); if (!d) return;
  clearTimeout(d._qt); const h = d.scrollHeight;
  b.classList.add('open'); b.setAttribute('aria-expanded', 'true'); d.setAttribute('aria-hidden', 'false');
  if (!env.motion()) return;
  d.style.maxHeight = (h + 16) + 'px'; d._qt = setTimeout(() => qFree(d), 700);
}
function qCloseInline(b) {
  const d = b.querySelector('.d'); b.setAttribute('aria-expanded', 'false');
  if (!d) { b.classList.remove('open'); return; }
  const was = b.classList.contains('open'); clearTimeout(d._qt); d.setAttribute('aria-hidden', 'true');
  if (was && env.motion()) {
    d.style.transition = 'none'; d.style.maxHeight = d.offsetHeight + 'px'; void d.offsetHeight; d.style.transition = '';
    b.classList.remove('open'); d.style.maxHeight = '0px'; d._qt = setTimeout(() => qFree(d), 700);
  } else { b.classList.remove('open'); d.style.maxHeight = ''; }
}

function wideColumns(g) {
  const cards = [...g.children].filter(e => e.classList.contains('q'));
  const gap = parseFloat(getComputedStyle(g).columnGap) || 0;
  if (g.id === 'q1' || g.id === 'q3b') return 2;
  if (['q0','q2','q3'].includes(g.id)) return Math.min(3,cards.length);
  if (g.id === 'q0b') return matchMedia('(min-width:1560px)').matches ? 3 : 2;
  return Math.max(1, Math.min(cards.length, Math.floor((g.clientWidth + gap) / (300 + gap))));
}
function deskRounded(points, r = 14) {
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const toward = (a, b, n) => { const l = dist(a, b) || 1; return [a[0] + (b[0] - a[0]) * n / l, a[1] + (b[1] - a[1]) * n / l]; };
  const p = points.filter((v, i) => dist(v, points[(i + points.length - 1) % points.length]) > .05); if (p.length < 3) return '';
  const v = p.map((a, i) => { const b = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length], n = Math.min(r, dist(a, b) / 2, dist(a, c) / 2); return [toward(a, b, n), a, toward(a, c, n)]; });
  return v.map(([a, b, c], i) => (i ? 'L' : 'M') + a.join(' ') + ' Q' + b.join(' ') + ' ' + c.join(' ')).join(' ') + ' Z';
}
function wideShape(rec) {
  const { g, b, panel, svg, path } = rec; if (!g.offsetWidth) return;
  const gr = g.getBoundingClientRect(), br = b.getBoundingClientRect(), pr = panel.getBoundingClientRect();
  const w = gr.width, h = gr.height, x1 = br.left - gr.left + .6, x2 = br.right - gr.left - .6, y1 = br.top - gr.top + .6, y2 = br.bottom - gr.top - .6;
  const bottom = Math.max(y2, pr.bottom - gr.top - .6), ext = Math.max(0, bottom - y2), q = Math.min(1, ext / 82), e = q * q * (3 - 2 * q), left = x1 + (.6 - x1) * e, right = x2 + (w - .6 - x2) * e;
  svg.setAttribute('viewBox', `0 0 ${w} ${Math.max(1, h)}`);
  const points = ext < .75 ? [[x1, y1], [x2, y1], [x2, y2], [x1, y2]] : [[x1, y1], [x2, y1], [x2, y2], [right, y2], [right, bottom], [left, bottom], [left, y2], [x1, y2]];
  path.setAttribute('d', deskRounded(points, 14));
  panel.style.setProperty('--desk-left', Math.max(0, left - (pr.left - gr.left)) + 'px');
  panel.style.setProperty('--desk-right', Math.max(0, pr.right - gr.left - right) + 'px');
}
function wideAnimate(rec) {
  cancelAnimationFrame(rec.raf); const end = performance.now() + 680;
  const tick = () => { if (widePanels.get(rec.g) !== rec) return; wideShape(rec); if (performance.now() < end) rec.raf = requestAnimationFrame(tick); };
  tick();
}
function widePlace(rec) {
  const { g, b, panel } = rec; if (!g.offsetWidth) return;
  const cols = wideColumns(g), cards = [...g.children].filter(e => e.classList.contains('q'));
  g.style.gridTemplateColumns = `repeat(${cols},minmax(0,1fr))`;
  const i = cards.indexOf(b), end = cards[Math.min(cards.length - 1, Math.floor(i / cols) * cols + cols - 1)];
  if (panel.previousElementSibling !== end) end.after(panel);
  const gap = parseFloat(getComputedStyle(g).rowGap) || 0; panel.style.setProperty('--desk-gap', gap + 'px'); wideShape(rec);
}
function wideRestore(rec) {
  clearTimeout(rec.timer); cancelAnimationFrame(rec.raf); rec.observer?.disconnect(); rec.svg.remove();
  const { g, b, d, panel } = rec; d.style.maxHeight = ''; d.style.transition = '';
  const copy = d.querySelector(':scope > .desk-copy');
  if (copy) { while (copy.firstChild) d.insertBefore(copy.firstChild, copy); copy.remove(); }
  d.inert = false; b.appendChild(d); b.classList.remove('desk-linked'); panel.remove();
  g.style.gridTemplateColumns = ''; g.classList.remove('wide-reading'); if (widePanels.get(g) === rec) widePanels.delete(g);
}
function qOpen(b) {
  const g = b.parentElement;
  if (!env.isDesktop() || !WIDE.has(g.id)) { qOpenInline(b); return; }
  const old = widePanels.get(g);
  if (old?.b === b) {
    clearTimeout(old.timer); b.classList.add('open', 'desk-linked'); b.setAttribute('aria-expanded', 'true');
    old.d.setAttribute('aria-hidden', 'false'); old.d.inert = false; widePlace(old); old.panel.classList.add('is-open'); wideAnimate(old); return;
  }
  if (old) wideRestore(old);
  const d = b.querySelector('.d'); if (!d) return;
  clearTimeout(d._qt); d.style.maxHeight = ''; d.style.transition = '';
  const panel = document.createElement('div'), clip = document.createElement('div');
  panel.className = 'desk-detail'; clip.className = 'desk-clip'; panel._owner = b; panel.appendChild(clip);
  if (!d.querySelector(':scope > .desk-copy')) { const copy = document.createElement('div'); copy.className = 'desk-copy'; while (d.firstChild) copy.appendChild(d.firstChild); d.appendChild(copy); }
  clip.appendChild(d);
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  svg.classList.add('desk-shape'); svg.setAttribute('aria-hidden', 'true'); svg.appendChild(path); g.appendChild(svg);
  const rec = { g, b, d, panel, svg, path, timer: 0, raf: 0 }; widePanels.set(g, rec);
  if ('ResizeObserver' in window) { rec.observer = new ResizeObserver(() => wideShape(rec)); rec.observer.observe(panel); rec.observer.observe(b); }
  g.classList.add('wide-reading');
  b.classList.add('open', 'desk-linked'); b.setAttribute('aria-expanded', 'true'); d.setAttribute('aria-hidden', 'false'); d.inert = false;
  widePlace(rec); void panel.offsetHeight; panel.classList.add('is-open'); wideAnimate(rec);
}
function qClose(b, restoreScroll = false) {
  const g = b.parentElement, rec = widePanels.get(g);
  if (rec?.b === b) {
    if (!b.classList.contains('open')) return;
    b.classList.remove('open'); b.setAttribute('aria-expanded', 'false'); rec.d.setAttribute('aria-hidden', 'true'); rec.d.inert = true;
    rec.panel.classList.remove('is-open'); wideAnimate(rec);
    if(restoreScroll&&env.isDesktop())followQuadrant(b,{opening:false,record:rec.scrollRecord,motion:env.motion()});
    rec.timer = setTimeout(() => { if (widePanels.get(g) === rec) wideRestore(rec); }, 590);
    b.dispatchEvent(new Event('q:closed')); return;
  }
  const was = b.classList.contains('open'); qCloseInline(b); if (was) {if(restoreScroll&&env.isDesktop())followQuadrant(b,{opening:false,record:scrollRecords.get(b),detail:b.querySelector('.d'),motion:env.motion()});b.dispatchEvent(new Event('q:closed'));}
}

// Recalcula painéis abertos quando a janela muda (equivale ao wideRefresh do legado).
export function refreshWidePanels() {
  for (const rec of [...widePanels.values()]) {
    if (!env.isDesktop()) { const open = rec.b.classList.contains('open'); wideRestore(rec); rec.d.inert = false; if (open) qOpenInline(rec.b); }
    else widePlace(rec);
  }
}

/** Constrói os cartões dentro de g. data: [[título, resumo, corpo, imagem|0, destaque?], ...] */
export function buildQuadrants(g, id, data) {
  data.forEach((d, i) => {
    const b = document.createElement('button');
    b.className = 'q'; b.id=id+'-card-'+i; b.setAttribute('aria-expanded', 'false');
    b.innerHTML = (ROMAN.has(id) ? '<span class="n">' + ['I', 'II', 'III'][i] + '</span>' : '') + '<b>' + d[0] + '</b><span class="t">' + d[1] + '</span><i></i><div class="d">'
      + (d[3] ? '<img class="qi" decoding="async" data-src="' + d[3] + '" alt="' + d[0] + '">' : '') + highlight(d[2], d[4]) + '</div>';
    b.querySelectorAll('.n,.t,b').forEach(el=>{if(el.closest('.d'))return;if(protectedLabels.has(el.textContent.trim()))el.setAttribute('translate','no');else if(!el.querySelector('[translate=no]'))el.innerHTML=protectHtml(el.innerHTML)});
    b.onclick = () => {
      const o = b.classList.contains('open');
      stopQuadrantScroll(); const before={offset:b.getBoundingClientRect().top};
      g.querySelectorAll('.q').forEach(card=>qClose(card,o&&card===b));
      if (!o) { b.querySelectorAll('img[data-src]').forEach(loadImg); qOpen(b); const rec=widePanels.get(g);if(env.isDesktop()){scrollRecords.set(b,before);if(rec?.b===b)rec.scrollRecord=before;followQuadrant(b,{opening:true,detail:rec?.b===b?rec.panel:b.querySelector('.d'),record:before,motion:env.motion()});} }
    };
    const detail = b.querySelector('.d'); detail.addEventListener('click',e=>{e.stopPropagation();if(!b.classList.contains('open')||e.target.closest('img,video,a,button:not(.q),input,select,textarea,[role=button],.hs,.ref,.abtn')||String(getSelection()||'').trim())return;qClose(b,true)}); detail.id = id + '-detail-' + i; detail.setAttribute('aria-hidden', 'true'); b.setAttribute('aria-controls', detail.id);
    g.appendChild(b);
  });
  return () => { const rec = widePanels.get(g); if (rec) wideRestore(rec); g.replaceChildren(); };
}

// Alturas: cartões com numeral romano fecham todos com a altura do maior; Anulação define a referência do grupo q1.
export function installQuadrantMetrics(root) {
  const num = (st, k) => parseFloat(st[k]) || 0;
  const raf1 = fn => { let p = 0; return () => { if (p) return; p = requestAnimationFrame(() => { p = 0; fn(); }); }; };
  const measure = q => {
    const st = getComputedStyle(q); let h = num(st, 'paddingTop') + num(st, 'paddingBottom') + num(st, 'borderTopWidth') + num(st, 'borderBottomWidth');
    for (const el of q.children) { if (el.classList.contains('d')) continue; const cs = getComputedStyle(el); h += el.offsetHeight + num(cs, 'marginTop') + num(cs, 'marginBottom'); }
    return h;
  };
  function syncRoman() {
    for (const id of ['q0', 'q2', 'q3']) {
      const g = root.querySelector('#' + id); if (!g || !g.offsetWidth) continue;
      const items = [...g.children].filter(q => q.classList.contains('q')); if (!items.length) continue;
      items.forEach(q => { q.style.minHeight = ''; });
      const h = Math.ceil(Math.max(...items.map(q => Math.max(measure(q), num(getComputedStyle(q), 'minHeight')))));
      items.forEach(q => { q.style.minHeight = h + 'px'; });
    }
  }
  function syncPower() {
    const grid = root.querySelector('#q1'), ref = grid?.firstElementChild; if (!ref || !ref.offsetWidth) return;
    const parts = [...ref.children].filter(e => !e.classList.contains('d')), st = getComputedStyle(ref);
    let height = num(st, 'paddingTop') + num(st, 'paddingBottom') + num(st, 'borderTopWidth') + num(st, 'borderBottomWidth');
    for (const el of parts) { const cs = getComputedStyle(el); height += el.offsetHeight + num(cs, 'marginTop') + num(cs, 'marginBottom'); }
    const value = Math.ceil(height) + 'px';
    if (grid.style.getPropertyValue('--q1-reference-height') !== value) grid.style.setProperty('--q1-reference-height', value);
  }
  const run = raf1(() => { syncRoman(); syncPower(); });
  const ro = new ResizeObserver(run);
  root.querySelectorAll('.qg').forEach(g => [...g.children].forEach(q => [...q.children].filter(e => !e.classList.contains('d')).forEach(e => ro.observe(e))));
  addEventListener('resize', run, { passive: true }); document.fonts?.ready.then(run); run();
  return { refresh: run, destroy() { ro.disconnect(); removeEventListener('resize', run); } };
}

// Reposiciona painéis largos ao redimensionar a janela, mudar o breakpoint ou mudar a largura de um grupo.
export function installWideRefresh(root) {
  const raf1 = fn => { let p = 0; return () => { if (p) return; p = requestAnimationFrame(() => { p = 0; fn(); }); }; };
  const refresh = raf1(refreshWidePanels);
  const dq = matchMedia('(min-width:1000px)');
  const onDq = () => {
    refreshWidePanels();
    if (dq.matches) root.querySelectorAll('.qg>.q.open').forEach(b => { if (WIDE.has(b.parentElement.id)) qOpen(b); });
  };
  addEventListener('resize', refresh, { passive: true }); dq.addEventListener('change', onDq);
  let ro = null;
  if ('ResizeObserver' in window) {
    const widths = new WeakMap();
    ro = new ResizeObserver(es => { let changed = false; for (const e of es) { const w = e.contentRect.width; if (widths.get(e.target) !== w) { widths.set(e.target, w); changed = true; } } if (changed) refreshWidePanels(); });
    WIDE.forEach(id => { const g = root.querySelector('#' + id); if (g) ro.observe(g); });
  }
  return { destroy() { removeEventListener('resize', refresh); dq.removeEventListener('change', onDq); ro?.disconnect(); } };
}
