import {activeQuality} from './preferences.js';
import optimized from './data/optimizedVideos.js';
// Os nomes de rotas originais não mudam. A variante tem os mesmos frames, duração e composição.
export function resolveMedia(url,quality=activeQuality()){
 if(typeof url!=='string'||quality==='high')return url;
 const m=/^(.*assets\/video\/)([^/?#]+\.mp4)([?#].*)?$/.exec(url);
 return m&&optimized.includes(m[2])?m[1]+'leve/'+m[2]+(m[3]||''):url;
}
