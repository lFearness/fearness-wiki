import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const hint=read('src/components/FaceZoomHint.jsx');
test('indicações de mouse e toque, com estado de fechamento mobile',()=>{
 assert.match(hint,/Passe o mouse sobre o rosto para ampliar\./);
 assert.match(hint,/Toque no rosto para ampliar\./);
 assert.match(hint,/Toque no rosto para fechar\./);
 assert.match(hint,/\.68rem/);
});
test('indicação segue o nome do corpo no modular e em ambas as contingências',()=>{
 for(const [path,pattern] of [
 ['src/components/ModularStage.jsx',/<figcaption[^>]*><span className="stage-caption-name"[^>]*>.*stageCaptions\[presented\].*<FaceZoomHint mobile=\{mobile\} open=\{open\}\/>/],
 ['src/layouts/mobile/LegacyMobileBody.jsx',/<figcaption><span className="stage-caption-name"[^>]*>.*stageCaptions\[index\].*<FaceZoomHint mobile open=\{open\}\/>/],
 ['src/layouts/desktop/LegacyStageView.jsx',/<figcaption id="stcap"><span className="stage-caption-name"[^>]*>.*stageCaptions\[presented\].*<FaceZoomHint\/>/]])assert.match(read(path),pattern,path);
 assert.match(read('src/styles/desktop.css'),/#stcap \.stage-caption-name::after\{content:" · preparando…"/);
});
