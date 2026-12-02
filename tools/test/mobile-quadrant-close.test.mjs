import {test} from 'node:test';
import assert from 'node:assert/strict';
import {canCloseMobileDetail} from '../../src/systems/QuadrantGroup.js';
import {readFileSync} from 'node:fs';
const detail={contains:n=>!!n?.inside};
const target=control=>({inside:true,closest:()=>control?{inside:true}:null});
const evt=(over={})=>({target:target(false),button:0,defaultPrevented:false,...over});
test('toque no texto, imagem estática ou espaço livre fecha a área',()=>{
 for(const kind of ['texto','imagem','espaço']) assert.equal(canCloseMobileDetail(evt({target:{...target(false),kind}}),detail,null),true);
});
test('links e controles internos não fecham o cartão',()=>assert.equal(canCloseMobileDetail(evt({target:target(true)}),detail,null),false));
test('clique cancelado ou secundário não fecha',()=>{
 assert.equal(canCloseMobileDetail(evt({defaultPrevented:true}),detail,null),false);
 assert.equal(canCloseMobileDetail(evt({button:2}),detail,null),false);
});
test('seleção no próprio conteúdo preservada; seleção externa não impede toque',()=>{
 const selection=inside=>({isCollapsed:false,anchorNode:{inside},focusNode:{inside},toString:()=> 'texto'});
 assert.equal(canCloseMobileDetail(evt(),detail,selection(true)),false);
 assert.equal(canCloseMobileDetail(evt(),detail,selection(false)),true);
});
test('evento fora da área não fecha',()=>assert.equal(canCloseMobileDetail(evt({target:{inside:false,closest:()=>null}}),detail,null),false));
test('integração mantém política desktop e reutiliza fechamento com rolagem',()=>{
 const s=readFileSync(new URL('../../src/systems/QuadrantGroup.js',import.meta.url),'utf8');
 assert.match(s,/detail\.addEventListener\('click', e => \{[\s\S]*?e\.stopPropagation\(\);[\s\S]*?if \(env\.isDesktop\(\)\) \{[\s\S]*?else if \(!canCloseMobileDetail\(e, detail\)\) return;\s*qClose\(b, true\);/);
 assert.match(s,/if \(visual\) \{ if \(o\) qClose\(b, true\); \}/);
});
