/* Fearness — cache de mídia. O Vite injeta a revisão dos arquivos no build. Revisão interna Rupture: invalida os caches anteriores. */
'use strict';
const REVISION='__FEARNESS_ASSET_REVISION__';
const CACHE='fearness-media-individual-v5';
const MANIFEST=/*__ASSET_MANIFEST__*/{};
const MAX_BYTES=128*1024*1024;
const MAX_AGE=12*60*60*1000;
const SCOPE=new URL(self.registration.scope);
const MAX_ENTRIES=96;
function mediaKey(input){
 const u=new URL(input);
 if(u.origin!==SCOPE.origin)return null;
 const modular=u.pathname.startsWith(SCOPE.pathname+'modular-v15/')&&Object.hasOwn(MANIFEST,u.pathname.slice(SCOPE.pathname.length));
 if(modular&&/\.(?:html|mjs|js)$/i.test(u.pathname))return null;
 if(!modular&&(!u.pathname.startsWith(SCOPE.pathname+'assets/')||!(/\.(webp|mp4)$/i.test(u.pathname)||u.pathname.startsWith(SCOPE.pathname+'assets/elements/')&&/\.(png|json|bin)$/i.test(u.pathname))))return null;
 // As variantes ?v= antigas referem-se ao mesmo arquivo físico no build.
 u.search='';u.hash='';const entry=MANIFEST[u.pathname.slice(SCOPE.pathname.length)];if(entry)u.searchParams.set('__fr',entry.hash);return u.href;
}
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 try{for(const name of await caches.keys())if((name.startsWith('fearness-essential-')||name.startsWith('fearness-react-media-')||name.startsWith('fearness-media-individual-'))&&name!==CACHE)await caches.delete(name)}catch(_){}try{const c=await caches.open(CACHE);for(const req of await c.keys()){const u=new URL(req.url);if(mediaKey(u.href)!==u.href)await c.delete(req)}}catch(_){}await self.clients.claim();
})()));
function fresh(r){const d=Date.parse(r.headers.get('date')||'');return Number.isFinite(d)&&Date.now()-d<MAX_AGE}
async function cachedRange(r,range){
 const m=/^bytes=(\d*)-(\d*)$/i.exec(range.trim());if(!m||(!m[1]&&!m[2]))return null;
 const blob=await r.blob(),size=blob.size;
 const start=m[1]?Number(m[1]):Math.max(0,size-Number(m[2]));
 const end=m[1]&&m[2]?Math.min(size-1,Number(m[2])):size-1;
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=size||start>end||size===0)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${size}`,'Accept-Ranges':'bytes'}});
 const h=new Headers(r.headers);h.delete('Content-Encoding');h.delete('Transfer-Encoding');h.set('Content-Range',`bytes ${start}-${end}/${size}`);h.set('Content-Length',String(end-start+1));h.set('Accept-Ranges','bytes');
 return new Response(blob.slice(start,end+1,blob.type),{status:206,statusText:'Partial Content',headers:h});
}
async function store(cache,key,response){
 try{const relative=k=>new URL(k).pathname.slice(SCOPE.pathname.length);const weight=k=>MANIFEST[relative(k)]?.bytes||0;const size=weight(key)||Number(response.headers.get('content-length'))||0;if(size>MAX_BYTES/2)return;await cache.put(key,response);const keys=await cache.keys();let total=keys.reduce((n,k)=>n+weight(k.url),0),count=keys.length;for(const k of keys){if(total<=MAX_BYTES&&count<=MAX_ENTRIES)break;await cache.delete(k);total-=weight(k.url);count--}}catch(_){}
}
async function serve(event,key){
 const req=event.request,range=req.headers.get('range');let cache,cached;
 try{cache=await caches.open(CACHE);cached=await cache.match(key)}catch(_){}
 if(cached&&(new URL(key).searchParams.has('__fr')||fresh(cached))){
  if(!range)return cached;
  try{const p=await cachedRange(cached.clone(),range);if(p)return p}catch(_){}
 }
 try{
  // O pedido mantém os cabeçalhos Range do navegador. Nunca transformar 206 em cache completo.
  const r=await fetch(req,{cache:'no-cache'});
  if(cache&&r.status===200&&!r.headers.has('Content-Range')&&r.type!=='opaque'&&(/^(image\/|video\/|application\/(?:octet-stream|json))/i.test(r.headers.get('content-type')||'')||new URL(req.url).pathname.startsWith(SCOPE.pathname+'modular-v15/')&&Object.hasOwn(MANIFEST,new URL(req.url).pathname.slice(SCOPE.pathname.length))))event.waitUntil(store(cache,key,r.clone()));
  return r;
 }catch(err){if(cached){if(!range)return cached;const p=await cachedRange(cached,range);if(p)return p}throw err}
}
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url);if(u.origin===SCOPE.origin&&u.pathname.startsWith(SCOPE.pathname+'modular-v15/')&&/\.(?:html|mjs|js)$/i.test(u.pathname)){e.respondWith(fetch(e.request,{cache:'no-store'}));return;}const key=mediaKey(e.request.url);if(key)e.respondWith(serve(e,key))});
