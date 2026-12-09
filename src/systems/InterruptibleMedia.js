import {playbackHealth,boundedPlay} from './playbackHealth.js';
import {SETTINGS_EVENT} from './preferences.js';
// Controlador de transições interrompíveis (olhos, máscara e selo).
// "Estado solicitado" (desired) e "quadro visível" são independentes: as setas e
// os interruptores nunca ficam bloqueados enquanto um vídeo roda; um novo pedido
// reencaminha o clipe em andamento para o quadro equivalente do clipe seguinte/inverso.
// Estados 0, 1, 2. Clipes por par: '01' '12' '21' '10' '02' '20' (diretos e inversos).
import maps from './data/transitionMaps.json';
import { combinedUrls } from './data/media.shared.js';
import * as loader from './MediaLoader.js';
import {resolveMedia} from './mediaPolicy.js';

const KEYS = ['01', '12', '21', '10', '02', '20'];

/**
 * @param {object} o
 *  root, frame, im           elementos (raiz do componente, moldura, <img> de repouso)
 *  images[3]                 imagem estática de cada estado
 *  family                    'olhos' | 'mascara' | 'selo'
 *  urls[4]                   clipes 01, 12, 21, 10 (os dois diretos 02/20 vêm de combinedUrls)
 *  rate                      velocidade base
 *  onTarget(n,old) onSettled(n) onFailure(n)
 *  noticeRoot                onde mostrar avisos
 *  deps                      injeção: isActive, motion, foreground, bgYield, bgSchedule,
 *                            fullWarm, warmAllowed (padrões inofensivos)
 */
export function createInterruptibleMedia({ root, frame, im, images, family, urls, rate, onTarget, onSettled, onFailure, noticeRoot = root, initial=0, deps = {} }) {
  const d = {
    isActive: () => !document.hidden,
    motion: () => true,
    foreground: t => t,
    bgYield: () => {}, bgSchedule: () => {},
    fullWarm: () => true, warmAllowed: () => !document.hidden,
    ...deps
  };
  const map = maps[family];
  // Apenas olhos e máscara: manter o clipe visível em movimento durante a preparação.
  const continuous = family === 'olhos' || family === 'mascara';
  const paths = Object.fromEntries(KEYS.map((k, i) => [k, [...urls, ...combinedUrls[family]][i]]));
  let desired = initial, settled = initial, current = null, cover = null, revision = 0, quick = false;
  let requestAt=null;let releaseTimer = 0, warmTimer = 0, stopNotice = null, preparingKey = null;
  const pool = new Map(),health=playbackHealth();let dead=false,healthPending=false;
  frame.style.position = 'relative'; im.style.transition = 'none';
  // A mesma superfície RGB para repouso e movimento, sem troca de compositor.
  // Máscara mantém o comportamento anterior: esta revisão é só olhos e selos.
  const unified = family === 'olhos' || family === 'selo';
  const surface = unified ? document.createElement('canvas') : null;
  const ctx = surface?.getContext('2d', {alpha:false,colorSpace:'srgb'});
  const stills = new Map();
  let paintId=0, lastVideoTime=-1, fadeFrom=null, fadeStart=0;
  const W=family==='selo'?660:1124, H=family==='selo'?720:840;
  if(ctx){surface.width=W;surface.height=H;surface.setAttribute('aria-hidden','true');surface.className='interaction-surface';surface.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:center;z-index:4;pointer-events:none;visibility:hidden';frame.appendChild(surface);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';}
  function getStill(n){const task=loader.decodedImage(images[n]);task.then(img=>stills.set(n,img),()=>{});return task;}
  if(ctx) getStill(initial).then(img=>{if(!dead&&!current&&settled===initial)paintStill(img)},()=>{});
  function paintStill(img){if(!ctx||!img)return;ctx.globalAlpha=1;ctx.drawImage(img,0,0,W,H);surface.style.visibility='visible';}
  function stopPaint(){cancelAnimationFrame(paintId);paintId=0;fadeFrom=null;lastVideoTime=-1;}
  function startPaint(record){if(!ctx)return;stopPaint();if(surface.style.visibility==='visible'){fadeFrom=document.createElement('canvas');fadeFrom.width=W;fadeFrom.height=H;fadeFrom.getContext('2d').drawImage(surface,0,0);}
    fadeStart=performance.now();const v=record.v;
    const paint=now=>{if(dead||current!==record)return;if(v.readyState>=2&&!v.seeking){const time=v.currentTime;
      if(time!==lastVideoTime||fadeFrom){lastVideoTime=time;ctx.globalAlpha=1;try{ctx.drawImage(v,0,0,W,H);}catch(e){surface.style.visibility='hidden';paintId=requestAnimationFrame(paint);return;}
        // Apenas uma curta concordância nos encontros, sem sobrepor todo o movimento.
        if(fadeFrom){const a=Math.max(0,1-(now-fadeStart)/100);if(a>0){ctx.globalAlpha=a;ctx.drawImage(fadeFrom,0,0);}else fadeFrom=null;}
        const tail=stills.get(+record.k[1]),remain=(v.duration-time)/Math.max(.1,v.playbackRate);if(tail&&Number.isFinite(remain)&&remain<.12){ctx.globalAlpha=Math.max(0,Math.min(1,1-remain/.12));ctx.drawImage(tail,0,0,W,H);}
        ctx.globalAlpha=1;surface.style.visibility='visible';}}
      paintId=requestAnimationFrame(paint);
    };paint(performance.now());
  }

  const valid = t => !dead && t === revision && d.isActive(root);
  const displayNotice = () => { if (!stopNotice) stopNotice = loader.waitNotice(noticeRoot, 'Preparando transição…'); };
  const clearNotice = () => { if (stopNotice) { stopNotice(); stopNotice = null; } };
  const prime = n => { if (im.getAttribute('src') !== images[n]) { im.loading = 'eager'; im.src = images[n]; } };
  const hide = v => { if (v) { v.pause(); v.style.opacity = '0'; v.style.zIndex = '0'; v.onended = null; v.onerror = null; } };

  function finishStill(n) {
    settled = n; quick = false; root.removeAttribute('aria-busy');
    onSettled?.(n); clearNotice(); d.bgSchedule(100); scheduleWarm();
  }

  function waitMedia(v, ev, ready, ms = 12000) {
    let clean = () => {};
    return new Promise((resolve, reject) => {
      let timer;
      const fail = () => { clean(); reject(Error('Vídeo indisponível')); };
      const check = () => { if (ready()) { clean(); resolve(v); } };
      clean = () => { clearTimeout(timer); ev.forEach(e => v.removeEventListener(e, check)); v.removeEventListener('error', fail); };
      ev.forEach(e => v.addEventListener(e, check)); v.addEventListener('error', fail);
      timer = setTimeout(fail, ms); check();
    });
  }

  function prepare(k, urgent = false) {
    if (pool.has(k)) return pool.get(k).task;
    const v = document.createElement('video');
    v.className = family === 'selo' ? 'seal-clip' : 'ev';
    v.muted = true; v.defaultMuted = true; v.volume = 0; v.playsInline = true; v.controls = false; v.loop = false;
    v.preload = 'auto'; v.disablePictureInPicture = true; v.disableRemotePlayback = true;
    v.setAttribute('aria-hidden', 'true'); v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.tabIndex = -1;
    v.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:center;background:' + (family === 'selo' ? '#fff' : 'transparent') + ';opacity:0;pointer-events:none;transition:none;z-index:0';
    frame.appendChild(v);
    const record = { v, task: null }; pool.set(k, record);
    record.task = (async () => {
      try {
        // A cold request can decode the first frame while the remainder streams.
        // Prepared clips are reused; no full-blob download on the critical path.
        if (pool.get(k) !== record) throw Error('cancelled');
        const blob=loader.cachedClip(paths[k]);if(blob){const source=URL.createObjectURL(blob);loader.setOwnedSource(v,source);v.src=source;}else v.src=resolveMedia(paths[k]);
        await waitMedia(v, ['loadeddata', 'canplay'], () => v.readyState >= 2);
        return v;
      } catch (e) {
        if (pool.get(k) === record) { pool.delete(k); loader.clearVideo(v); v.remove(); }
        throw e;
      }
    })();
    return record.task;
  }

  const frameIndex = r => Math.max(0, Math.min(map.counts[r.k] - 1, Math.round(r.v.currentTime * 60)));
  const normalRate = k => (k === '02' || k === '20') ? (family === 'selo' ? 1.5 : 1) : (family === 'olhos' && (k === '12' || k === '21')) ? rate * 2 : rate;

  function resume(record, fast = false) {
    if (current !== record) return;
    record.v.playbackRate = normalRate(record.k) * (fast ? 1.8 : 1); record.v.defaultPlaybackRate = record.v.playbackRate;
    boundedPlay(record.v).catch(() => { if (current === record && d.isActive(root)) fallback(revision); });
  }

  // Decide, para o pedido novo, o clipe e o quadro equivalentes ao ponto em que o atual está.
  function route(record, target) {
    const k = record.k, a = +k[0], b = +k[1], f = frameIndex(record), p = f / Math.max(1, map.counts[k] - 1);
    if (target === b) return { keep: true };
    if (target === a) return { k: k[1] + k[0], f: map.reverse[k][f] };
    if (Math.abs(a - b) === 2) { const [edge, j] = map.middle[k][f]; return { k: edge, f: j }; }
    if (a === 1) return { k: k[1] + k[0], f: map.reverse[k][f], fast: true };
    const join = map.join[k];
    if (join && p <= join.max) return { k: join.to, f: join.frames[f] };
    return { keep: true, fast: true };
  }

  async function showStill(n, t) {
    // A imagem anterior continua visível até o vídeo terminar; o quadro final cobre a troca.
    const targetImage = await getStill(n); if (!valid(t)) return; prime(n);
    if (im.decode) await loader.mediaTimeout(im.decode(), 8000);
    if (!valid(t)) return;
    if(ctx){stopPaint();paintStill(targetImage);}
    if (cover) { await loader.nextPaint(); if (!valid(t)) return; for (const r of pool.values()) hide(r.v); cover = null; }
    finishStill(n);
  }

  function ended(record) {
    if (current !== record) return;
    record.v.pause(); record.v.onended = null; record.v.onerror = null;
    settled = +record.k[1]; current = null; cover = record.v;
    if(ctx){stopPaint();const img=stills.get(settled);if(img)paintStill(img);else if(record.v.readyState>=2)paintStill(record.v);}
    const t = ++revision; drive(t);
  }

  async function start(k, f, t, fast = false, source = null) {
    preparingKey = k; const pending = prepare(k, true);
    // Não mostrar aviso de espera enquanto outro clipe continua visível e ativo.
    if (!source && (!pool.get(k)?.v || pool.get(k).v.readyState < 2)) displayNotice();
    const v = await d.foreground(pending); if (!valid(t)) return;
    const seekFrame = async frameNumber => {
      const last = Math.max(0, map.counts[k] - 1) / 60;
      const at = Math.max(0, Math.min(last, frameNumber / 60));
      v.pause();
      if (Math.abs(v.currentTime - at) > .009 || v.ended) v.currentTime = at;
      if (v.seeking || v.readyState < 2) await waitMedia(v, ['seeked', 'loadeddata', 'canplay'], () => !v.seeking && v.readyState >= 2, 6000);
    };
    // A posição de origem pode ter avançado enquanto o vídeo seguinte carregava.
    // Recalcular com o relógio atual, inclusive quando a rota direta já não serve.
    if (source) {
      if (current !== source) return;
      const r = route(source, desired);
      if (r.keep || r.k !== k) { preparingKey = null; return drive(t); }
      f = r.f; fast = !!r.fast;
    }
    await seekFrame(f);
    if (!valid(t)) return;
    if (source) {
      if (current !== source) return;
      let r = route(source, desired);
      if (r.keep || r.k !== k) { preparingKey = null; return drive(t); }
      // Uma correção limitada evita a busca infinita atrás de um vídeo em movimento.
      if (Math.abs(r.f - f) > 4) {
        await seekFrame(r.f);
        if (!valid(t) || current !== source) return;
        r = route(source, desired);
        if (r.keep || r.k !== k) { preparingKey = null; return drive(t); }
      }
      fast = !!r.fast;
    }
    preparingKey = null; clearNotice();
    const record = { k, v }; const old = cover; current = record;
    v.onended = () => ended(record); v.onerror = () => { if (current === record) fallback(revision); };
    // O quadro anterior permanece sob o novo vídeo até este apresentar seu primeiro quadro.
    for (const r of pool.values()) if (r.v !== v && r.v !== old) hide(r.v);
    if (old && old !== v) old.style.zIndex = '2';
    v.style.zIndex = '3';
    let revealed = false;
    const reveal = () => { if (current !== record || revealed) return; revealed = true; if(requestAt!==null){root.dataset.transitionLatencyMs=String(Math.round(performance.now()-requestAt));requestAt=null;} v.style.opacity = '1'; cover = v; if(ctx)startPaint(record); if (old && old !== v) hide(old); };
    if(ctx || continuous) reveal();
    else if (v.requestVideoFrameCallback) { v.requestVideoFrameCallback(reveal); setTimeout(() => { if (v.readyState >= 2 && !v.seeking) reveal(); }, 120); }
    else loader.nextPaint().then(reveal);
    // Pré-decodificar sem modificar o src da imagem visível: impede o flash do destino.
    getStill(+k[1]).catch(() => {});
    const reverse = k[1] + k[0];
    // Priorizar a continuação direta quando o próximo clique pode saltar um estado.
    const next = continuous && map.join[k] ? map.join[k].to : reverse;
    if (d.fullWarm() || loader.hasClip(paths[next])) prepare(next).catch(() => {});
    v.playbackRate = normalRate(k) * (fast ? 1.8 : 1); v.defaultPlaybackRate = v.playbackRate;
    try { await boundedPlay(v); } catch (e) { if (valid(t) && current === record) throw e; }
    if (!valid(t)) return;
    if (v.ended && current === record) ended(record); else scheduleWarm();
  }

  async function fallback(t) {
    if (!valid(t)) return;
    const n = desired; if(ctx)stopPaint(); if (current) { current.v.pause(); current = null; }
    clearNotice();
    try { await loader.decodedImage(images[n]); if (valid(t)) await showStill(n, t); }
    catch (_) {
      if (!valid(t)) return;
      for (const r of pool.values()) hide(r.v);
      cover = null; prime(settled); if(ctx){stopPaint();surface.style.visibility='hidden';} desired = settled; onTarget?.(desired, desired); onFailure?.(desired);
      root.removeAttribute('aria-busy'); loader.mediaNotice(noticeRoot, 'Não foi possível preparar a transição. Tente novamente.');
    }
  }

  async function drive(t) {
    if (!valid(t)) return;
    try {
      if (!d.motion()) { if (current) { current.v.pause(); current = null; } await showStill(desired, t); return; }
      if (current && current.v.ended) { ended(current); return; }
      if (current) {
        const record = current, r = route(record, desired);
        if (r.keep) { if(requestAt!==null){root.dataset.transitionLatencyMs=String(Math.round(performance.now()-requestAt));requestAt=null;} quick = !!r.fast; clearNotice(); resume(record, quick); scheduleWarm(); return; }
        quick = !!r.fast;
        if (!continuous) record.v.pause();
        await start(r.k, r.f, t, quick, continuous ? record : null); return;
      }
      if (desired === settled) { await showStill(settled, t); return; }
      const k = String(settled) + String(desired);
      await start(k, 0, t, quick && Math.abs(desired - settled) === 1);
    } catch (e) { if (valid(t)) fallback(t); }
  }

  function request(n) {
    n = Math.max(0, Math.min(2, n | 0)); if (n === desired) return;
    const old = desired; desired = n;requestAt=performance.now(); preparingKey = null; clearNotice(); onTarget?.(n, old);
    root.setAttribute('aria-busy', 'true'); loader.mediaNotice(noticeRoot, ''); d.bgYield(350, true);
    if(!d.isActive(root)){deactivate();return;}const t = ++revision; drive(t);
  }

  function scheduleWarm(delay=40) {
    clearTimeout(warmTimer);
    if (!d.isActive(root) || !d.motion()) return;
    warmTimer = setTimeout(() => {
      if (!d.isActive(root))return;if(!d.warmAllowed() || document.querySelector('.face-zoom-open')){scheduleWarm(500);return;}
      const k = current?.k;
      const adjacent = k && continuous && map.join[k] ? [map.join[k].to, k[1]+k[0]] : k ? [k[1]+k[0], ...(map.join[k] ? [map.join[k].to] : [])] : [];
      const order = k ? [...adjacent, ...(k === '02' || k === '20' ? ['01', '21'] : []), String(+k[1]) + String(2 - +k[0])]
        : desired === 0 ? ['01', '02', '10'] : desired === 2 ? ['21', '20', '12'] : ['10', '12', '01', '21'];
      const likely = [...new Set(order.filter(x=>paths[x]))].slice(0,d.fullWarm()?2:1);
      const candidate = likely.find(x => paths[x] && !pool.has(x));
      if (candidate) prepare(candidate).then(() => scheduleWarm(), () => {});
      // No máximo quatro decodificadores pausados, além do ativo e do quadro de cobertura.
      const limit=3; if (pool.size > limit) {
        for (const [key, r] of pool) {
          if (pool.size <= limit) break;
          if (key === preparingKey || r.v === cover || r.v === current?.v || likely.includes(key)) continue;
          pool.delete(key); loader.clearVideo(r.v); r.v.remove();
        }
      }
    }, delay);
  }

  function deactivate() {
    ++revision; preparingKey = null; clearNotice(); clearTimeout(warmTimer);
    for (const r of pool.values()) hide(r.v);
    current = cover = null; settled = desired; quick = false; prime(desired);
    if(ctx){stopPaint();surface.style.visibility='hidden';const n=desired;getStill(n).then(img=>{if(!dead&&!current&&settled===n)paintStill(img)},()=>{});}
    root.removeAttribute('aria-busy'); onSettled?.(desired);
    clearTimeout(releaseTimer);
    releaseTimer = setTimeout(() => { if (!d.isActive(root)) for (const [k, r] of pool) { pool.delete(k); loader.clearVideo(r.v); r.v.remove(); } }, 800);
  }

  // Chamado pelo layout quando a aba muda ou a página fica visível/oculta.
  function refresh() {
    if (d.isActive(root)) {
      clearTimeout(releaseTimer);
      if (!current && !cover) prime(settled);
      loader.decodedImage(images[desired === 0 ? 1 : desired === 2 ? 1 : 0]).catch(() => {});
      scheduleWarm();
    } else deactivate();
  }
  const onVis = () => { if (document.hidden) deactivate(); else if (d.isActive(root)) scheduleWarm(); };
  let previousMotion=d.motion();const onPrefs=()=>{const m=d.motion();if(!m&&previousMotion)deactivate();else if(m&&!previousMotion)refresh();previousMotion=m;};document.addEventListener(SETTINGS_EVENT,onPrefs);document.addEventListener('visibilitychange', onVis);prime(initial);scheduleWarm();

  const watch=setInterval(()=>{
    if(dead||healthPending)return;
    const record=current,action=health.check(record?.v,performance.now(),!!record&&d.isActive(root)&&d.motion());
    if(!action)return;if(record.v.ended){ended(record);return;}
    if(action==='reload'){fallback(revision);return;}
    healthPending=true;record.v.pause();boundedPlay(record.v).catch(()=>{}).finally(()=>{healthPending=false;});
  },1000);
  return {
    request, refresh,
    get target() { return desired; },
    get settled() { return settled; },
    destroy() { dead=true;stopPaint();surface?.remove();clearInterval(watch);++revision; clearTimeout(warmTimer); clearTimeout(releaseTimer); document.removeEventListener('visibilitychange', onVis);document.removeEventListener(SETTINGS_EVENT,onPrefs); for (const [k, r] of pool) { pool.delete(k); loader.clearVideo(r.v); r.v.remove(); } }
  };
}
