import {activeQuality} from './preferences.js';
import {resolveMedia} from './mediaPolicy.js';
// Utilitários de carregamento usados pelos controladores de animação.
// A fila de pré-carregamento completa (prioridades, rede, memória) vem na fase 5;
// aqui ficam as peças que os controladores já exigem, com o mesmo comportamento do site anterior.

const lowMemory = typeof navigator !== 'undefined' && typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 4;
const clipLimit = () => (lowMemory || activeQuality()==='performance' ? 16 : 32) * 1024 * 1024;

const clipCache = new Map();   // url -> Blob (LRU por inserção)
const clipPending = new Map(); // url -> Promise<Blob>
const ownedVideo = new WeakMap(); // <video> -> objectURL criado por nós
let clipBytes = 0;

function rememberClip(url, blob) {
  if (clipCache.has(url)) { clipBytes -= clipCache.get(url).size; clipCache.delete(url); }
  while (clipBytes + blob.size > clipLimit() && clipCache.size) {
    const k = clipCache.keys().next().value; clipBytes -= clipCache.get(k).size; clipCache.delete(k);
  }
  if (blob.size <= clipLimit()) { clipCache.set(url, blob); clipBytes += blob.size; }
  return blob;
}

export function getClip(url, urgent = false) {
  const original=url; url=resolveMedia(url);
  if (clipCache.has(url)) { const b = clipCache.get(url); clipCache.delete(url); clipCache.set(url, b); return Promise.resolve(b); }
  if (clipPending.has(url)) return clipPending.get(url);
  const ac = new AbortController(), timer = setTimeout(() => ac.abort(), 45000);
  const task = (async () => {
    try {
      let r = await fetch(url, { signal: ac.signal, cache: 'default', priority: urgent ? 'high' : 'low' });
      if(url!==original&&(!r.ok||r.headers.get('content-type')?.includes('text/html')))r=await fetch(original,{signal:ac.signal,priority:urgent?'high':'low'});
      if (!r.ok || r.headers.get('content-type')?.includes('text/html')) throw Error('Vídeo indisponível');
      return rememberClip(url, await r.blob());
    } finally { clearTimeout(timer); clipPending.delete(url); }
  })();
  clipPending.set(url, task); return task;
}
export function cachedClip(url){url=resolveMedia(url);const b=clipCache.get(url);if(b){clipCache.delete(url);clipCache.set(url,b);}return b||null;}
export const hasClip = url => clipCache.has(resolveMedia(url)) || clipPending.has(resolveMedia(url));
export const setOwnedSource = (v, src) => ownedVideo.set(v, src);

export function clearVideo(v) {
  v.pause(); v.removeAttribute('src'); v.preload = 'none'; v.load();
  const src = ownedVideo.get(v); if (src) { URL.revokeObjectURL(src); ownedVideo.delete(v); }
}

export function mediaTimeout(task, ms = 45000) {
  let t;
  return Promise.race([task, new Promise((_, rej) => { t = setTimeout(() => rej(new Error('Tempo de carregamento excedido')), ms); })]).finally(() => clearTimeout(t));
}

const decoded = new Map(); // url -> Promise<HTMLImageElement>
const IMAGE_KEEP = lowMemory ? 5 : 9;
export function decodedImage(url) {
  if (decoded.has(url)) { const p = decoded.get(url); decoded.delete(url); decoded.set(url, p); return p; }
  const img = new Image(); img.decoding = 'async'; img.loading = 'eager';
  const task = new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
  const ready = mediaTimeout(task.then(async () => { if (img.decode) await img.decode(); return img; })).catch(err => { decoded.delete(url); throw err; });
  decoded.set(url, ready);
  ready.then(() => { while (decoded.size > IMAGE_KEEP) { const k = decoded.keys().next().value; if (k === url) break; decoded.delete(k); } }, () => {});
  return ready;
}

export const nextPaint = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

// Avisos acessíveis ("Preparando transição…"), só depois de 250 ms de espera.
export function mediaNotice(root, message) {
  let n = root.querySelector('.media-notice');
  if (!n) { n = document.createElement('p'); n.className = 'media-notice'; n.setAttribute('role', 'status'); n.style.cssText = 'font-size:.8rem;color:var(--mut);margin:6px 0'; n.hidden = true; root.appendChild(n); }
  n.textContent = message; n.hidden = !message;
}
export function waitNotice(root, message) {
  const timer = setTimeout(() => mediaNotice(root, message), 250);
  return () => { clearTimeout(timer); mediaNotice(root, ''); };
}
