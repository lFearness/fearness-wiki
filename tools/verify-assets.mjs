// Valida mídias do grafo executado pelo React, não fontes históricas desconectadas.
import fs from 'node:fs';
import path from 'node:path';
import {retiredMedia} from './retired-media.mjs';
const root=path.resolve(import.meta.dirname,'..'), urls=new Set(),visited=new Set();
function scan(file){
 if(visited.has(file))return;visited.add(file);
 const s=fs.readFileSync(file,'utf8');
 for(const m of s.matchAll(/(?:assets\/(?:img|video)\/[A-Za-z0-9_.\/-]+\.(?:webp|mp4)|modular-v15\/[A-Za-z0-9_.\/-]+\.(?:webp|png|mp4|bin|f32|mjs|html))\b/g))urls.add(m[0]);
 for(const m of s.matchAll(/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?)["'](\.[^"']+)["']/g)){
  const p=path.resolve(path.dirname(file),m[1].split('?')[0]);if(fs.existsSync(p)&&fs.statSync(p).isFile())scan(p);
 }
}
// O ícone HTML é conferido separadamente por verify-dist.mjs, como antes.
scan(path.join(root,'src/main.jsx'));scan(path.join(root,'index.html'));
// Posters gerados por mapa de estados não aparecem como caminhos literais.
for(const n of ['normal','sobrecarga','rupture','reserva','sem-selo','reserva-sem-selo','rupture-reserva','rupture-sobrecarga'])urls.add(`modular-v15/corpo/posters/${n}.webp`);
for(const n of ['normal','sobrecarga','rupture','reserva','rupture-reserva','rupture-sobrecarga'])urls.add(`modular-v15/rosto/posters/${n}.webp`);
const miss=[...urls].filter(u=>!fs.existsSync(path.join(root,'public',u))),old=[...urls].filter(retiredMedia);
console.log(`${visited.size} fontes ativas; ${urls.size} caminhos de mídia; ${miss.length} ausentes; ${old.length} obsoletos`);
if(miss.length||old.length)console.error([...new Set([...miss,...old])].join('\n'));
process.exit(miss.length||old.length?1:0);
