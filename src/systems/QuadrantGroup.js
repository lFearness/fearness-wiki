import {attachIllustrationSurface} from './IllustrationSurface.js';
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
const RUPTURE_TITLE_LINES = [['Transformação e','ativação'],['Sobrecarga na','transformação'],['Consequências e','encerramento']];
const widePanels = new Map();
const scrollRecords = new WeakMap();
let env = { isDesktop: () => true, motion: () => true };
export const configureQuadrants = e => { env = { ...env, ...e }; };


// Demonstrações dos pilares: mídias locais, carregadas somente quando visíveis.
const pillarClips = [["anulacao", "Animação ilustrativa. A anulação seletiva pode ocorrer simultaneamente em diferentes regiões do corpo."], ["absorcao", "Animação ilustrativa do fluxo energético interno decorrente da absorção."], ["conversao", "Animação ilustrativa da distribuição interna de energia para o aprimoramento físico."], ["dissipacao", "Animação ilustrativa. A dissipação pode ocorrer por meio de qualquer esforço físico de natureza motora."]];
const overloadClips = [["iniciacao", "Animação ilustrativa da absorção que desencadeia a Sobrecarga."], ["efeitos", "Animação ilustrativa do vazamento energético passivo durante a Sobrecarga."], ["encerramento", "Animação ilustrativa do esgotamento da reserva e do retorno ao estado Normal."]];
const ruptureClips = [["ativacao", "Animação ilustrativa da absorção que desencadeia a Rupture com os selos removidos."], ["sobrecarga", "Animação ilustrativa da absorção que ultrapassa a capacidade expandida da Rupture."]];
// A mesma área de demonstração alterna entre modalidades; somente a escolhida reproduz.
const passiveVideo = 'assets/video/pilares/anulacao-passiva-v1.mp4';
const passiveFallback = 'assets/video/pilares/anulacao-passiva-v1.webp';
function modalityCopy(copy) {
  return copy.replace(/modalidade (seletiva|passiva)/gi, (label, mode) => {
    const selected = mode.toLowerCase() === 'seletiva';
    return '<span class="k" role="button" tabindex="0" aria-pressed="'+selected+'" data-anulacao-mode="'+mode.toLowerCase()+'" style="cursor:pointer;text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:1px;'+(selected?'outline:1px solid var(--pu2);outline-offset:2px;':'')+'">'+label+'</span>';
  });
}
// O mesmo termo alterna a demonstração completa e parcial, sem fechar o cartão.
function partialRuptureCopy(copy,key) {
  return copy.split(/(Rupture parcial)/i).map((part,i)=>i%2
    ? '<span class="k" role="button" tabindex="0" aria-pressed="false" aria-label="Rupture parcial: alternar animação" data-rupture-partial-toggle style="cursor:pointer;text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:1px">'+protectHtml(part)+'</span>'
    : highlight(part,key)).join('');
}
// A imagem da dissipação é uma ilustração complementar, recolhida por padrão.
function dissipationCopy(copy) {
  return copy.replace(/manifestação energética/i, label => '<span class="k" role="button" tabindex="0" aria-expanded="false" aria-controls="q1-dissipation-image" data-dissipation-toggle style="cursor:pointer;text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:1px">'+label+'</span>');
}
function dissipationImage(img) {
  return '<div id="q1-dissipation-image" data-dissipation-image aria-hidden="true" inert style="display:grid;grid-template-rows:0fr;opacity:0;overflow:hidden;clear:both;min-width:0">'+
    '<div style="min-height:0;overflow:hidden"><div data-dissipation-slide style="padding-top:12px;transform:translateY(-8px)">'+img.replace('class="qi"','class="qi" style="float:none;width:100%;max-width:420px;max-height:none;height:auto;margin:0 auto"')+'</div></div></div>';
}
function setupDissipationImage(g) {
  const toggle=g.querySelector('[data-dissipation-toggle]');
  const panel=g.querySelector('[data-dissipation-image]');
  if(!toggle||!panel)return ()=>{};
  const slide=panel.querySelector('[data-dissipation-slide]');
  const img=panel.querySelector('img');
  const ac=new AbortController();
  const activate=event=>{
    event.preventDefault();event.stopPropagation();
    const open=toggle.getAttribute('aria-expanded')!=='true';
    if(open)loadImg(img);
    const animate=env.motion();
    panel.style.transition=animate?'grid-template-rows 280ms ease, opacity 230ms ease':'none';
    slide.style.transition=animate?'transform 280ms ease':'none';
    toggle.setAttribute('aria-expanded',String(open));
    toggle.style.outline=open?'1px solid var(--pu2)':'';
    toggle.style.outlineOffset=open?'2px':'';
    panel.setAttribute('aria-hidden',String(!open));panel.inert=!open;
    panel.style.gridTemplateRows=open?'1fr':'0fr';
    panel.style.opacity=open?'1':'0';
    slide.style.transform=open?'translateY(0)':'translateY(-8px)';
  };
  toggle.addEventListener('click',activate,{signal:ac.signal});
  toggle.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' ')activate(event);},{signal:ac.signal});
  return ()=>ac.abort();
}
function pillarMarkup(i, id, modality = 'seletiva') {
  const item = (id === 'q3' ? ruptureClips : id === 'q2' ? overloadClips : pillarClips)[i]; if (!item) return '';
  const isAnulacao = id === 'q1' && i === 0;
  const passive = isAnulacao && modality === 'passiva';
  const isActivation = id === 'q3' && i === 0;
  const partial = isActivation && modality === 'parcial';
  const hidden = passive || partial;
  const [slug, originalCaption] = item;
  const caption = partial ? 'Animação ilustrativa da ativação e do encerramento da Rupture parcial.' : passive ? 'Animação ilustrativa.' : originalCaption;
  const base = new URL(passive ? passiveVideo.slice(0,-4) : partial ? 'assets/video/rupture/parcial-v3' : 'assets/video/' + (id === 'q3' ? 'rupture/' + slug + '-v1' : id === 'q2' ? 'sobrecarga/' + slug + '-v1' : 'pilares/' + slug + '-v5'), document.baseURI).href;
  return '<div class="pillar-demo" data-pillar-base="'+base+'"'+(isAnulacao?' data-anulacao-demo="'+modality+'"':'')+(isActivation?' data-rupture-demo="'+(partial?'parcial':'completa')+'"':'')+(hidden?' hidden':'')+' style="display:'+(hidden?'none':'block')+';clear:both;width:100%;max-width:420px;margin:16px auto 2px;text-align:center">' +
    '<div data-close-on-video style="cursor:pointer;display:block;position:relative;width:100%;aspect-ratio:4/3;overflow:hidden;background:#fff;border-radius:8px">'+
    '<video data-pillar-video poster="'+base+'.png" width="1920" height="1440" muted playsinline webkit-playsinline loop preload="none" aria-label="'+caption+'" style="pointer-events:none;display:block;position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#fff;image-rendering:auto;filter:none;transform:none"></video>'+
    '<img data-pillar-fallback alt="'+caption+'" width="1920" height="1440" style="pointer-events:none;display:none;position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#fff;image-rendering:auto;filter:none;transform:none">'+
    '</div><small style="display:block;font:400 .68rem/1.35 sans-serif;letter-spacing:normal;margin-top:5px;color:var(--mut,inherit)">'+caption+'</small>'+ 
    '<small data-pillar-status role="status" style="display:none;font-size:.72rem;color:var(--mut,inherit)"></small></div>';
}
function setupPillarPlayback(g) {
  const entries = [...g.querySelectorAll('[data-pillar-base]')].map(box => ({box,base:box.dataset.pillarBase,video:box.querySelector('video'),fallback:box.querySelector('img'),fallbackUrl:box.dataset.anulacaoDemo==='passiva'?new URL(passiveFallback,document.baseURI).href:box.dataset.pillarBase+'.webp',status:box.querySelector('[data-pillar-status]'),card:box.closest('.q'),mode:'native',timer:0,pending:false,blob:null,attempt:0}));
  for(const e of entries)e.surface=attachIllustrationSurface(e.video,{desktop:()=>env.isDesktop()});
  let disposed=false,raf=0;
  const ac=new AbortController();
  const listen=(el,name,fn,opts={})=>el.addEventListener(name,fn,{...opts,signal:ac.signal});
  function active(e){return !disposed&&!document.hidden&&!e.box.hidden&&e.card.classList.contains('open')&&(!g.closest('section')||g.closest('section').classList.contains('on'));}
  function visible(e){const r=e.box.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth;}
  function stop(e){e.surface.setActive(false);clearTimeout(e.timer);e.timer=0;e.video.pause();if(e.mode==='fallback'){e.fallback.removeAttribute('src');e.fallback.style.display='none';e.video.style.visibility='visible';}}
  function fallback(e){
    if(disposed||e.mode==='fallback')return;
    e.surface.setActive(false);clearTimeout(e.timer);e.timer=0;e.mode='fallback';e.video.pause();e.video.style.visibility='hidden';
    if(active(e)&&visible(e)&&env.motion()){e.fallback.src=e.fallbackUrl;e.fallback.style.display='block';}
    else {e.fallback.src=e.base+'.png';e.fallback.style.display='block';}
  }
  async function retry(e){
    if(disposed||e.mode==='fallback'||e.pending)return;
    if(e.mode==='blob'){fallback(e);return;}
    e.mode='blob';e.pending=true;clearTimeout(e.timer);e.timer=0;
    try{
      const response=await fetch(e.base+'.mp4',{signal:ac.signal,cache:'reload'});
      if(!response.ok||!/video\/mp4|application\/octet-stream/i.test(response.headers.get('content-type')||''))throw Error('MP4 indisponível');
      const bytes=await response.blob();if(disposed)return;
      e.blob=URL.createObjectURL(new Blob([bytes],{type:'video/mp4'}));
      e.video.src=e.blob;e.video.load();
    }catch(err){if(!disposed)fallback(e);}
    finally{e.pending=false;if(!disposed)sync(e,true);}
  }
  function sync(e,start=false){
    if(!active(e)){stop(e);return;}
    if(!e.video.hasAttribute('src')&&e.mode!=='fallback'){
      e.video.defaultMuted=true;e.video.muted=true;e.video.playsInline=true;
      e.video.preload='auto';e.video.src=e.base+'.mp4';e.video.load();
    }
    if(!env.motion()||(!start&&!visible(e))){stop(e);if(e.mode==='fallback'){e.fallback.src=e.base+'.png';e.fallback.style.display='block';}return;}
    if(e.mode==='fallback'){
      const url=e.fallbackUrl;if(e.fallback.getAttribute('src')!==url)e.fallback.src=url;
      e.fallback.style.display='block';e.video.style.visibility='hidden';return;
    }
    if(e.pending)return;
    e.surface.setActive(true);
    if(e.video.paused){
      e.video.muted=true;
      const p=e.video.play();p?.catch(err=>{if(!active(e)||!visible(e)||err.name==='AbortError')return;if(err.name==='NotAllowedError')fallback(e);else if(e.video.error || err.name==='NotSupportedError')retry(e);});
    }
    // Não trocar o MP4 HD por WebP apenas porque a decodificação demora.
  }
  const refresh=()=>{if(!disposed&&!raf)raf=requestAnimationFrame(()=>{raf=0;entries.forEach(e=>sync(e));});};
  const ro=typeof ResizeObserver==='function'?new ResizeObserver(refresh):null;ro?.observe(g);
  const io=typeof IntersectionObserver==='function'?new IntersectionObserver(refresh):null;
  for(const e of entries){
    io?.observe(e.box);
    listen(e.card,'q:opened',()=>{sync(e,true);refresh();});
    listen(e.card,'q:closed',()=>{stop(e);if(e.video.readyState>0){try{e.video.currentTime=0;}catch(_){}}});
    listen(e.video,'playing',()=>{clearTimeout(e.timer);e.timer=0;});
    listen(e.video,'error',()=>{if(active(e))retry(e);});
    listen(e.fallback,'error',()=>{e.fallback.style.display='none';e.video.style.visibility='visible';e.status.textContent='Não foi possível carregar a animação. Verifique os arquivos da atualização.';e.status.style.display='block';});
  }
  // Os controles permanecem no texto inclusive quando o detalhe é movido ao painel desktop.
  const modes = [...g.querySelectorAll('[data-anulacao-mode]')];
  function selectModality(mode) {
    if (disposed || !['seletiva','passiva'].includes(mode)) return;
    const options = entries.filter(e=>e.box.dataset.anulacaoDemo);
    const chosen = options.find(e=>e.box.dataset.anulacaoDemo===mode);
    if (!chosen || !chosen.box.hidden) return;
    // Pausar antes de exibir a outra modalidade; nenhuma alternativa toca oculta.
    for (const e of options) {
      stop(e);e.box.hidden=true;e.box.style.display='none';
      if(e.video.readyState>0){try{e.video.currentTime=0;}catch(_){}}
    }
    for(const el of modes){
      const selected=el.dataset.anulacaoMode===mode;
      el.setAttribute('aria-pressed',String(selected));
      el.style.background='';
      el.style.outline=selected?'1px solid var(--pu2)':'';
      el.style.outlineOffset=selected?'2px':'';
    }
    chosen.box.hidden=false;chosen.box.style.display='block';
    sync(chosen);refresh();
  }
  for(const el of modes){
    const activate=event=>{event.preventDefault();event.stopPropagation();selectModality(el.dataset.anulacaoMode);};
    listen(el,'click',activate);
    listen(el,'keydown',event=>{if(event.key==='Enter'||event.key===' ')activate(event);});
  }
  const partialToggle = g.querySelector('[data-rupture-partial-toggle]');
  if (partialToggle) {
    const options = entries.filter(e=>e.box.dataset.ruptureDemo);
    const activate=event=>{
      event.preventDefault();event.stopPropagation();
      if(disposed)return;
      const partial=partialToggle.getAttribute('aria-pressed')!=='true';
      const chosen=options.find(e=>e.box.dataset.ruptureDemo===(partial?'parcial':'completa'));
      if(!chosen)return;
      for(const e of options){
        stop(e);e.box.hidden=true;e.box.style.display='none';
        if(e.video.readyState>0){try{e.video.currentTime=0;}catch(_){}}
      }
      partialToggle.setAttribute('aria-pressed',String(partial));
      partialToggle.style.outline=partial?'1px solid var(--pu2)':'';
      partialToggle.style.outlineOffset=partial?'2px':'';
      chosen.box.hidden=false;chosen.box.style.display='block';
      sync(chosen);refresh();
    };
    listen(partialToggle,'click',activate);
    listen(partialToggle,'keydown',event=>{if(event.key==='Enter'||event.key===' ')activate(event);});
  }
  listen(window,'resize',refresh,{passive:true});listen(window,'scroll',refresh,{passive:true,capture:true});
  listen(document,'visibilitychange',refresh);listen(document,'fearness:tab',refresh);listen(document,'fearness:preferences',refresh);
  refresh();
  return()=>{disposed=true;ac.abort();cancelAnimationFrame(raf);ro?.disconnect();io?.disconnect();for(const e of entries){stop(e);e.surface.destroy();e.video.removeAttribute('src');e.video.load();if(e.blob)URL.revokeObjectURL(e.blob);}};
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
  if (g.id === 'q1') return 2;
  if (g.id === 'q3b') return 3;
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
const mobileDetailControls = 'a,button:not(.q),input,select,textarea,label,summary,video[controls],audio[controls],[role=button]:not(.q),[role=tab],[role=link],[role=slider],[role=checkbox],[contenteditable]:not([contenteditable=false]),.hs,.ref,.abtn';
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
    const isAnulacao = id === 'q1' && i === 0;
    const isDissipacao = id === 'q1' && i === 3 && !!img;
    const isActivation = id === 'q3' && i === 0 && /Rupture parcial/i.test(d[2]);
    const highlighted = isActivation ? partialRuptureCopy(d[2],d[4]) : highlight(d[2], d[4]);
    const copy = isAnulacao ? modalityCopy(highlighted) : isDissipacao ? dissipationCopy(highlighted) : highlighted;
    const content = visual ? '<div class="visual-detail-clip"><div class="visual-detail-content"><div class="visual-detail-copy">' + copy + '</div>' + img + '</div></div>' : '<div class="quadrant-inline-clip"><div class="quadrant-inline-content">' + (isDissipacao ? '' : img) + copy + ((id === 'q1' || id === 'q2' || id === 'q3') ? pillarMarkup(i, id) + (isAnulacao ? pillarMarkup(i, id, 'passiva') : '') + (isActivation ? pillarMarkup(i, id, 'parcial') : '') : '') + (isDissipacao ? dissipationImage(img) : '') + '</div></div>';
    const title = id === 'q3' && RUPTURE_TITLE_LINES[i]?.join(' ') === d[0] ? RUPTURE_TITLE_LINES[i].map(line => '<span class="q-title-line">' + line + '</span>').join(' ') : d[0];
    b.innerHTML = (ROMAN.has(id) ? '<span class="n">' + ['I', 'II', 'III'][i] + '</span>' : '') + '<b>' + title + '</b><span class="t">' + d[1] + '</span><i></i><div class="d">' + content + '</div>';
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
      if (!o) { b.querySelectorAll('img[data-src]').forEach(img=>{if(!img.closest('[data-dissipation-image]'))loadImg(img);}); qOpen(b); b.dispatchEvent(new Event('q:opened')); const rec=widePanels.get(g);{scrollRecords.set(b,before);if(rec?.b===b)rec.scrollRecord=before;followQuadrant(b,{opening:true,detail:rec?.b===b?rec.panel:b.querySelector('.d'),record:before,motion:env.motion(),mobile:!env.isDesktop()});} }
    };
    const detail = b.querySelector('.d');
    detail.addEventListener('click', e => {
      // Uma única ação: o clique no conteúdo não deve subir até o botão do cartão.
      e.stopPropagation();
      if (!b.classList.contains('open')) return;
      // O quadro do vídeo recebe o clique mesmo quando o navegador captura
      // eventos de mídia nativos. Controles e miniabas ficam fora desse quadro.
      if (!e.defaultPrevented && e.button === 0 && e.target.closest('[data-close-on-video]')) {
        qClose(b, true); return;
      }
      if (env.isDesktop()) {
        // Imagens estáticas também fecham o detalhe no desktop; controles continuam protegidos.
        if (e.target.closest('video[controls],a,button:not(.q),input,select,textarea,[role=button],[role=tab],.hs,.ref,.abtn') || String(getSelection() || '').trim()) return;
      } else if (!canCloseMobileDetail(e, detail)) return;
      qClose(b, true);
    });
    detail.id = id + '-detail-' + i; detail.setAttribute('aria-hidden', 'true'); detail.inert = true; b.setAttribute('aria-controls', detail.id);
    g.appendChild(b);
  });
  const cleanupPillars = (id === 'q1' || id === 'q2' || id === 'q3') ? setupPillarPlayback(g) : () => {};
  const cleanupDissipation = id === 'q1' ? setupDissipationImage(g) : () => {};
  return () => { cleanupDissipation(); cleanupPillars(); const rec = widePanels.get(g); if (rec) wideRestore(rec); g.replaceChildren(); };
}

// Uniformiza os cabeçalhos dentro de cada grupo sem medir o detalhe aberto.
// A largura real e a fonte carregada determinam as alturas; nenhum texto é truncado.
export function installQuadrantMetrics(root) {
  // Mobile tem uma única coluna: alturas naturais e nenhuma medição por grupo.
  // O layout é remontado ao trocar de dispositivo, sem alterar o desktop.
  if (!env.isDesktop()) return { refresh() {}, destroy() {} };
  const groups = [...root.querySelectorAll('.qg')].filter(g => g.querySelectorAll(':scope > .q').length > 1);
  const widths = new WeakMap();
  let raf = 0, disposed = false, force = false;
  function equalize(g, all) {
    const w = g.clientWidth;
    if (!w || (!all && widths.get(g) === w)) return;
    widths.set(g, w);
    const cards = [...g.querySelectorAll(':scope > .q')];
    const titles = cards.map(q => q.querySelector(':scope > b')).filter(Boolean);
    const summaries = cards.map(q => q.querySelector(':scope > .t')).filter(Boolean);
    if (g.id === 'q3') {
      // Mantém duas linhas e o tamanho vertical da fonte; comprime apenas a
      // largura das letras se a coluna estreita não comportar a linha inteira.
      let scale = 1;
      for (const title of titles) for (const line of title.querySelectorAll('.q-title-line')) {
        if (line.offsetWidth) scale = Math.min(scale, title.clientWidth / line.offsetWidth);
      }
      g.style.setProperty('--q-title-fit', String(Math.min(1, scale)));
    }
    for (const nodes of [titles, summaries]) {
      nodes.forEach(n => n.style.removeProperty('min-height'));
      const h = Math.max(0, ...nodes.map(n => n.getBoundingClientRect().height));
      nodes.forEach(n => n.style.minHeight = h + 'px');
    }
  }
  function schedule(all = false) {
    if (disposed) return;
    force ||= all;
    if (!raf) raf = requestAnimationFrame(() => {
      raf = 0; const all = force; force = false;
      groups.forEach(g => equalize(g, all));
    });
  }
  const refresh = () => schedule(true);
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(() => schedule()) : null;
  groups.forEach(g => observer?.observe(g));
  window.addEventListener('resize', refresh, {passive:true});
  document.addEventListener('fearness:tab', refresh);
  document.fonts?.addEventListener('loadingdone', refresh);
  document.fonts?.ready.then(refresh);
  refresh();
  return { refresh, destroy() {
    disposed = true; cancelAnimationFrame(raf); observer?.disconnect();
    window.removeEventListener('resize', refresh);
    document.removeEventListener('fearness:tab', refresh);
    document.fonts?.removeEventListener('loadingdone', refresh);
    groups.forEach(g => {
      g.style.removeProperty('--q-title-fit');
      g.querySelectorAll(':scope > .q > b, :scope > .q > .t').forEach(n => n.style.removeProperty('min-height'));
    });
  } };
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
