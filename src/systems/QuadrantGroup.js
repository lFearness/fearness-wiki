import {followQuadrant,stopQuadrantScroll,QUADRANT_DURATION} from './QuadrantScroll.js';
import { protectHtml,protectedLabels } from '../content/protectedTerms.js';
// Grupo de quadrantes expansíveis (ilha imperativa).
// O React cria só o contêiner; os cartões são criados e movidos aqui, como no site anterior,
// porque o painel de leitura largo reposiciona o DOM e uma árvore controlada pelo React brigaria com isso.
import imageSizes from './data/media.desktop.js';
import { highlight } from '../content/highlightRegex.js';

const WIDE = new Set(['q0', 'q1', 'q2', 'q3', 'q3b']);
// Somente vestimenta: detalhes na própria coluna, independentes entre si.
export const isVisualQuadrant = id => id === 'q0b';
const ROMAN = new Set(['q0', 'q2', 'q3']);
const widePanels = new Map();
const scrollRecords = new WeakMap();
let env = { isDesktop: () => true, motion: () => true };
export const configureQuadrants = e => { env = { ...env, ...e }; };


// Demonstrações dos pilares: mídias locais, carregadas somente quando visíveis.
const pillarClips = [["anulacao", "Animação ilustrativa. A anulação pode ocorrer em qualquer região do corpo, mediante contato direto e ação consciente."], ["absorcao", "Animação ilustrativa do fluxo energético interno decorrente da absorção."], ["conversao", "Animação ilustrativa da distribuição interna de energia para o aprimoramento físico."], ["dissipacao", "Animação ilustrativa. A dissipação não se restringe ao soco, podendo ocorrer por meio de qualquer golpe."]];
function pillarMarkup(i) {
  const item = pillarClips[i]; if (!item) return '';
  const [slug, caption] = item, base = new URL('assets/videos/pilares/' + slug, document.baseURI).href;
  return '<span class="pillar-demo" style="display:block;clear:both;width:100%;max-width:420px;margin:16px auto 2px;text-align:center">' +
    '<video data-pillar-video src="' + base + '.mp4" poster="' + base + '.jpg" width="960" height="720" muted playsinline loop preload="none" aria-label="' + caption + '" style="display:block;width:100%;height:auto;aspect-ratio:4/3;object-fit:contain;background:#fff;border-radius:8px;visibility:visible;opacity:1;position:static"></video>' +
    '<small style="display:block;font:400 .68rem/1.35 sans-serif;letter-spacing:normal;margin-top:5px;color:var(--mut,inherit)">' + caption + '</small></span>';
}
function setupPillarPlayback(g) {
  const entries = [...g.querySelectorAll('video[data-pillar-video]')].map(video => ({video, card:video.closest('.q'), visible:false}));
  let disposed = false, lastWidth = -1, raf = 0;
  const cards = [...g.querySelectorAll(':scope > .q')];
  // Equaliza somente títulos/resumos, sem incluir a altura do detalhe aberto.
  const equalize = (force=false) => {
    if (disposed || !g.clientWidth || (!force && g.clientWidth === lastWidth)) return;
    lastWidth=g.clientWidth;
    for (const selector of [':scope > b', ':scope > .t']) {
      const nodes=cards.map(c=>c.querySelector(selector)).filter(Boolean);
      nodes.forEach(n=>n.style.minHeight='0px');
      const h=Math.max(0,...nodes.map(n=>n.offsetHeight));
      nodes.forEach(n=>n.style.minHeight=h+'px');
    }
  };
  const sync = ({video,card,visible}) => {
    if (!disposed && card.classList.contains('open') && video.preload === 'none') video.preload = 'metadata';
    const play = !disposed && visible && card.classList.contains('open') && !document.hidden && env.motion();
    if (!play) { video.pause(); return; }
    video.defaultMuted = true; video.playsInline = true;
    video.muted = true;
    if (video.paused) video.play().catch(()=>{});
  };
  const syncAll = () => entries.forEach(sync);
  const observer = typeof IntersectionObserver === 'function' ? new IntersectionObserver(changes => {
    for (const change of changes) {
      const entry = entries.find(e => e.video === change.target);
      if (entry) { entry.visible = change.isIntersecting && change.intersectionRatio > 0; sync(entry); }
    }
  }, {threshold:[0,.01]}) : null;
  const checkFallback = () => { if (observer) return; for (const entry of entries) { const r=entry.video.getBoundingClientRect(); entry.visible=r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight; } syncAll(); };
  const onClick = () => { if (!disposed && !raf) raf=requestAnimationFrame(()=>{raf=0;if(!disposed){equalize();checkFallback();syncAll();}}); };
  const ro = typeof ResizeObserver==='function' ? new ResizeObserver(onClick) : null;
  ro?.observe(g);
  window.addEventListener('resize',onClick,{passive:true});
  document.fonts?.ready.then(()=>{if(!disposed){equalize(true);onClick();}});
  onClick();
  const onClose = () => syncAll();
  for (const entry of entries) { observer?.observe(entry.video); entry.card.addEventListener('q:closed',onClose); entry.card.addEventListener('q:opened',onClick); }
  g.addEventListener('click',onClick); document.addEventListener('visibilitychange',syncAll);
  document.addEventListener('fearness:tab',onClick);
  if(!observer) window.addEventListener('scroll',checkFallback,{passive:true});
  return () => { disposed=true; cancelAnimationFrame(raf); ro?.disconnect(); window.removeEventListener('resize',onClick); observer?.disconnect(); g.removeEventListener('click',onClick); document.removeEventListener('visibilitychange',syncAll); document.removeEventListener('fearness:tab',onClick); window.removeEventListener('scroll',checkFallback); for (const entry of entries) { entry.card.removeEventListener('q:closed',onClose); entry.card.removeEventListener('q:opened',onClick); entry.video.pause(); entry.video.removeAttribute('src'); } };
}

function loadImg(img) {
  if (!img.dataset.src) return;
  const url = img.dataset.src, size = imageSizes.imageSizes[url] || imageSizes.imageSizes[url.split('?')[0]];
  if (size) { img.width = size[0]; img.height = size[1]; }
  img.decoding = 'async'; img.src = url; delete img.dataset.src;
}

// Explicit pixel heights avoid intrinsic grid sizing inside native buttons.
const inlineTimers = new WeakMap();
function clearInline(d) {
  clearTimeout(inlineTimers.get(d)); inlineTimers.delete(d);
  delete d.dataset.heightAnimating; delete d.dataset.heightSettled;
  d.style.height = '';
}
function animateInline(b, opening) {
  const d = b.querySelector(':scope > .d'); if (!d) return;
  if (!opening && !b.classList.contains('open')) return;
  const from = d.getBoundingClientRect().height;
  clearInline(d);
  d.dataset.heightAnimating = '';
  d.style.height = `${from}px`;
  void d.offsetHeight;
  b.classList.toggle('open', opening); b.setAttribute('aria-expanded', String(opening));
  d.setAttribute('aria-hidden', String(!opening)); d.inert = !opening;
  // Measure the natural content, not the collapsed/clipped wrapper.
  const inner = d.querySelector('.visual-detail-content,.quadrant-inline-content');
  const natural = inner ? Math.ceil(inner.getBoundingClientRect().height + (parseFloat(getComputedStyle(inner).marginTop)||0) + (parseFloat(getComputedStyle(inner).marginBottom)||0)) : 0;
  const target = opening ? Math.max(d.scrollHeight,natural) : 0;
  const settle = () => {
    inlineTimers.delete(d); delete d.dataset.heightAnimating;
    if (opening && b.classList.contains('open')) { d.style.height = ''; d.dataset.heightSettled = ''; }
    else { d.style.height = '0px'; delete d.dataset.heightSettled; }
  };
  if (!env.motion()) { settle(); return; }
  requestAnimationFrame(() => { if (d.hasAttribute('data-height-animating') && b.classList.contains('open') === opening) d.style.height = `${target}px`; });
  inlineTimers.set(d, setTimeout(settle, QUADRANT_DURATION + 40));
}
function qOpenInline(b) { animateInline(b, true); }
function qCloseInline(b) { animateInline(b, false); }

function wideColumns(g) {
  const cards = [...g.children].filter(e => e.classList.contains('q'));
  const gap = parseFloat(getComputedStyle(g).columnGap) || 0;
  if (g.id === 'q1' || g.id === 'q3b') return 2;
  if (['q0','q2','q3'].includes(g.id)) return Math.min(3,cards.length);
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
  cancelAnimationFrame(rec.raf); const end = performance.now() + QUADRANT_DURATION + 130;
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
  const { g, b, d, panel } = rec; clearInline(d); d.style.maxHeight = ''; d.style.transition = '';
  const copy = d.querySelector(':scope > .desk-copy');
  if (copy) { while (copy.firstChild) d.insertBefore(copy.firstChild, copy); copy.remove(); }
  d.inert = !b.classList.contains('open'); if(b.classList.contains('open')) d.dataset.heightSettled=''; b.appendChild(d); b.classList.remove('desk-linked'); panel.remove();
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
  clearInline(d); d.style.maxHeight = ''; d.style.transition = '';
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
    rec.timer = setTimeout(() => { if (widePanels.get(g) === rec) wideRestore(rec); }, env.motion() ? QUADRANT_DURATION + 40 : 0);
    b.dispatchEvent(new Event('q:closed')); return;
  }
  const was = b.classList.contains('open'); qCloseInline(b); if (was) {if(restoreScroll)followQuadrant(b,{opening:false,record:scrollRecords.get(b),detail:b.querySelector('.d'),motion:env.motion(),mobile:!env.isDesktop()});b.dispatchEvent(new Event('q:closed'));}
}

// Recalcula painéis abertos quando a janela muda (equivale ao wideRefresh do legado).
export function refreshWidePanels() {
  for (const rec of [...widePanels.values()]) {
    if (!env.isDesktop()) { const open = rec.b.classList.contains('open'); wideRestore(rec); rec.d.inert = !open; if (open) qOpenInline(rec.b); }
    else widePlace(rec);
  }
}

// Mobile: texto, imagens estáticas e espaços da área aberta são alvos de fechamento.
// Controles, links, seleção de texto e cliques cancelados continuam reservados ao usuário.
const mobileDetailControls = 'a,button:not(.q),input,select,textarea,label,summary,video[controls],audio[controls],[role=button]:not(.q),[role=link],[role=slider],[role=checkbox],[contenteditable]:not([contenteditable=false]),.hs,.ref,.abtn';
export function canCloseMobileDetail(event, detail, selection = globalThis.getSelection?.()) {
  if (event.defaultPrevented || (event.button != null && event.button !== 0)) return false;
  const target = event.target?.closest ? event.target : event.target?.parentElement;
  if (!target || !detail.contains(target)) return false;
  const control = target.closest(mobileDetailControls);
  if (control && detail.contains(control)) return false;
  if (selection && !selection.isCollapsed && String(selection).trim() &&
      (detail.contains(selection.anchorNode) || detail.contains(selection.focusNode))) return false;
  return true;
}

/** Constrói os cartões dentro de g. data: [[título, resumo, corpo, imagem|0, destaque?], ...] */
export function buildQuadrants(g, id, data) {
  const visual = isVisualQuadrant(id);
  g.classList.toggle('visual-quadrants', visual);
  data.forEach((d, i) => {
    const b = document.createElement('button');
    b.className = 'q'; b.id=id+'-card-'+i; if(id==='q1'){b.style.minWidth='0';b.style.alignSelf='start';} b.setAttribute('aria-expanded', 'false');
    const img = d[3] ? '<img class="qi" decoding="async" data-src="' + d[3] + '" alt="' + d[0] + '">' : '';
    const copy = highlight(d[2], d[4]);
    const content = visual ? '<div class="visual-detail-clip"><div class="visual-detail-content"><div class="visual-detail-copy">' + copy + '</div>' + img + '</div></div>' : '<div class="quadrant-inline-clip"><div class="quadrant-inline-content">' + img + copy + (id === 'q1' ? pillarMarkup(i) : '') + '</div></div>';
    b.innerHTML = (ROMAN.has(id) ? '<span class="n">' + ['I', 'II', 'III'][i] + '</span>' : '') + '<b>' + d[0] + '</b><span class="t">' + d[1] + '</span><i></i><div class="d">' + content + '</div>';
    // Reserva o tamanho intrínseco antes da primeira abertura (inclusive URLs versionadas).
    b.querySelectorAll('img[data-src]').forEach(img => {
      const url = img.dataset.src, size = imageSizes.imageSizes[url] || imageSizes.imageSizes[url.split('?')[0]];
      if (size) { img.width = size[0]; img.height = size[1]; }
    });
    b.querySelectorAll('.n,.t,b').forEach(el=>{if(el.closest('.d'))return;if(protectedLabels.has(el.textContent.trim()))el.setAttribute('translate','no');else if(!el.querySelector('[translate=no]'))el.innerHTML=protectHtml(el.innerHTML)});
    b.onclick = () => {
      const o = b.classList.contains('open');
      stopQuadrantScroll(); const before={offset:b.getBoundingClientRect().top};
      if (visual) { if (o) qClose(b, true); }
      else g.querySelectorAll('.q').forEach(card=>qClose(card,o&&card===b));
      if (!o) { b.querySelectorAll('img[data-src]').forEach(loadImg); qOpen(b); b.dispatchEvent(new Event('q:opened')); const rec=widePanels.get(g);{scrollRecords.set(b,before);if(rec?.b===b)rec.scrollRecord=before;followQuadrant(b,{opening:true,detail:rec?.b===b?rec.panel:b.querySelector('.d'),record:before,motion:env.motion(),mobile:!env.isDesktop()});} }
    };
    const detail = b.querySelector('.d');
    detail.addEventListener('click', e => {
      // Uma única ação: o clique no conteúdo não deve subir até o botão do cartão.
      e.stopPropagation();
      if (!b.classList.contains('open')) return;
      if (env.isDesktop()) {
        // Imagens estáticas também fecham o detalhe no desktop; controles continuam protegidos.
        if (e.target.closest('video,a,button:not(.q),input,select,textarea,[role=button],.hs,.ref,.abtn') || String(getSelection() || '').trim()) return;
      } else if (!canCloseMobileDetail(e, detail)) return;
      qClose(b, true);
    });
    detail.id = id + '-detail-' + i; detail.setAttribute('aria-hidden', 'true'); detail.inert = true; b.setAttribute('aria-controls', detail.id);
    g.appendChild(b);
  });
  const cleanupPillars = id === 'q1' ? setupPillarPlayback(g) : () => {};
  return () => { cleanupPillars(); const rec = widePanels.get(g); if (rec) wideRestore(rec); g.replaceChildren(); };
}

// Altura intrínseca: CSS iguala apenas os cartões da mesma linha fechada.
// Não usar o maior resumo do grupo (nem a altura de Anulação) como mínimo global.
export function installQuadrantMetrics(root) {
  function refresh() {
    root.querySelectorAll('.qg>.q').forEach(q => q.style.removeProperty('min-height'));
    root.querySelector('#q1')?.style.removeProperty('--q1-reference-height');
  }
  refresh();
  return { refresh, destroy() {} };
}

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
