// Gera módulos de dados a partir do JSON extraído (cópia fiel; nada é redigitado).
import fs from 'node:fs';import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..'),dir=path.join(root,'src','systems','data'),content=path.join(root,'src','content');
const D=JSON.parse(fs.readFileSync(path.join(dir,'_desktop.raw.json'))),M=JSON.parse(fs.readFileSync(path.join(dir,'_mobile.raw.json')));
const w=(f,s)=>{fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,s)};
const js=(o)=>JSON.stringify(o,null,1);
// 1) tabelas de sincronização de quadros (idênticas ao legado)
w(path.join(dir,'stageFrameMap.json'),JSON.stringify(D.ST_MAP));
w(path.join(dir,'transitionMaps.json'),JSON.stringify(D.TRANSITION_MAPS));
// 2) conteúdo textual compartilhado entre os dois layouts (verificado como idêntico)
w(path.join(content,'quadrants.js'),`// Textos dos quadrantes. 'highlight' indica qual expressão de destaque o layout aplica:\n// 0/ausente = padrão (KR), "KV" = vontade/obsessão, "KP" = poder.\n// Formato de cada item: [título, resumo, corpo HTML, imagem?, destaque?]\nexport const quadrants = ${js(D.quads)};\n`);
w(path.join(content,'power.js'),`export const powerCycle = ${js(D.C)};\nexport const eyesPower = ${js(D.EP)};\nexport const eyesMask = ${js(D.ER)};\nexport const eyesPowerHint = ${js(D.EH)};\nexport const eyesMaskHint = ${js(D.EHR)};\n`);
w(path.join(content,'highlights.js'),`export const highlightWords = ${js(D.KW)};\n`);
w(path.join(content,'tabs.js'),`export const desktopTabs = ${js(D.tabs)};\nexport const mobileTabs = ${js(M.tabs)};\n`);
w(path.join(content,'stage.js'),`export const stageCaptions = ${js(D.ST_CAPS)};\nexport const stageZoom = ${js(D.ST_ZOOM)};\n`);
// 3) listas de mídia por layout (cada layout mantém a sua; o legado diferia de fato)
const media=o=>({bodyVideos:o.BV,imageSizes:o.imageSizes,mediaGroups:o.mediaGroups,mainBodies:o.mainBodies,exposedMedia:o.exposedMedia,interactionMedia:o.interactionMedia});
w(path.join(dir,'media.desktop.js'),`export default ${js(media(D))};\n`);
w(path.join(dir,'media.mobile.js'),`export default ${js(media(M))};\n`);
w(path.join(dir,'media.shared.js'),`export const sealVideos = ${js(D.SEAL_VIDEOS)};\nexport const combinedUrls = ${js(D.COMBINED_URLS)};\nexport const eyeVideos = ${js(D.EV)};\nexport const maskVideos = ${js(D.EVR)};\nexport const stageEnd = 83/60;\nexport const stageReserve = 18/60;\n`);
console.log('ok');
