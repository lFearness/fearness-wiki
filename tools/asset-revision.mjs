// Revisão baseada no conteúdo de cada mídia, incluindo nomes e caminho. Não altera bytes dos arquivos.
import { createHash } from 'node:crypto';
import { readdirSync,readFileSync,existsSync } from 'node:fs';
import { join,relative } from 'node:path';
export function assetRevision(dir,worker=''){
 const h=createHash('sha256');h.update(worker);
 function walk(d){if(!existsSync(d))return;for(const ent of readdirSync(d,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){const p=join(d,ent.name);if(ent.isDirectory())walk(p);else if(ent.isFile()){h.update(relative(dir,p).replaceAll('\\','/'));h.update('\0');h.update(createHash('sha256').update(readFileSync(p)).digest())}}}
 walk(dir);return h.digest('hex').slice(0,20);
}
export function assetManifest(dir,prefix="assets"){const out={};function walk(d){for(const ent of readdirSync(d,{withFileTypes:true})){const p=join(d,ent.name);if(ent.isDirectory())walk(p);else if(ent.isFile()&&(prefix!=='assets'||/\.(mp4|webp)$/i.test(p)||relative(dir,p).replaceAll('\\','/').startsWith('elements/')&&/\.(png|json|bin)$/i.test(p))){const bytes=readFileSync(p);out[prefix+'/'+relative(dir,p).replaceAll('\\','/')]={hash:createHash('sha256').update(bytes).digest('hex').slice(0,24),bytes:bytes.length}}}}walk(dir);return out;}
