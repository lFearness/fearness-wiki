import {activeQuality} from './preferences.js';
import optimized from './data/optimizedVideos.js';
// Os nomes de rotas originais não mudam. A variante tem os mesmos frames, duração e composição.
export function resolveMedia(url,quality){
 if(typeof url!=='string')return url;
 // O corpo inteiro e suas transições têm prioridade visual em ambos os layouts.
 // O perfil automático ainda reduz efeitos e pré-carregamento, não estes vídeos.
 const body=/\/video\/(?:corpo|rupture)-[^/?#]+\.mp4(?:[?#].*)?$/.test(url);
 if(quality===undefined)quality=body?'high':activeQuality();
 if(quality==='high')return url;
 const m=/^(.*assets\/video\/)([^/?#]+\.mp4)([?#].*)?$/.exec(url);
 return m&&optimized.includes(m[2])?m[1]+'leve/'+m[2]+(m[3]||''):url;
}
