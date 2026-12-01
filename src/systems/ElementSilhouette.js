import {mediaTimeout} from './MediaLoader.js';
import {LOOP_FRAMES} from './elementPhasePlan.js';
export const FIELD_WIDTH=135,FIELD_HEIGHT=240,FIELD_SIZE=FIELD_WIDTH*FIELD_HEIGHT;
const cache=new Map();
export function fieldFrame(bytes,k,frame){if(!Number.isInteger(frame)||frame<0||frame>=LOOP_FRAMES[k]||bytes.length!==LOOP_FRAMES[k]*FIELD_SIZE)throw Error('Silhueta não corresponde ao loop: '+k);return bytes.subarray(frame*FIELD_SIZE,(frame+1)*FIELD_SIZE);}
export function loadSilhouette(k){if(!cache.has(k)){const ac=new AbortController();const promise=mediaTimeout((async()=>{const r=await fetch(`assets/elements/silhouette-${k}.bin`,{cache:'no-cache',signal:ac.signal});if(!r.ok)throw Error('Silhueta indisponível: '+k);const bytes=new Uint8Array(await r.arrayBuffer());const unpacked=bytes[0]===31&&bytes[1]===139?new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()):bytes;fieldFrame(unpacked,k==='5-rupture'?5:k,0);return unpacked;})(),12000).finally(()=>ac.abort()).catch(e=>{cache.delete(k);throw e});cache.set(k,promise);}return cache.get(k);}
export async function loadSilhouettes(keys){return Object.fromEntries(await Promise.all(keys.map(async k=>[k,await loadSilhouette(k)])));}
export const identityGrid=[[0,540],[0,960]],identityOffsets=[[0,0],[0,0],[0,0],[0,0]];
