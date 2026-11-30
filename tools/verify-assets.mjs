// Confere caminhos estáticos de mídia em todo o código React, inclusive fora dos manifestos.
import fs from 'node:fs';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..'), urls=new Set();
function scan(file){
 const s=fs.readFileSync(file,'utf8');
 for(const m of s.matchAll(/assets\/(?:img|video)\/[A-Za-z0-9_.\/-]+\.(?:webp|mp4)\b/g))urls.add(m[0]);
}
function walk(dir){for(const ent of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,ent.name);if(ent.isDirectory())walk(p);else if(/\.(?:js|jsx|json|css)$/.test(p))scan(p)}}
walk(path.join(root,'src'));scan(path.join(root,'index.html'));
const miss=[...urls].filter(u=>!fs.existsSync(path.join(root,'public',u)));
console.log(urls.size+' caminhos estáticos de mídia referenciados;',miss.length?'AUSENTES:\n'+miss.join('\n'):'todos presentes');
process.exit(miss.length?1:0);
