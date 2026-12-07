import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PALETTE_MS,STAGE_PALETTES,resolvePaletteStage,paletteForStage,createPaletteTween,paletteTokens} from '../../src/systems/StatePalette.js';
import {initialVisualState,reduce} from '../../src/systems/visualState.js';
const state=(energy=0,removed=false,surplus=false,maskEnergy=0,activeTab=0)=>reduce(initialVisualState(),{energy,maskEnergy,seals:{removed,surplus},activeTab});
test('seis paletas nos oito estados aprovados',()=>{assert.equal(PALETTE_MS,760);assert.equal(STAGE_PALETTES.length,8);assert.deepEqual(STAGE_PALETTES[0],STAGE_PALETTES[4]);assert.deepEqual(STAGE_PALETTES[3],STAGE_PALETTES[5]);assert.equal(new Set(STAGE_PALETTES.map(x=>x.join())).size,6);});
test('desktop: alvo corporal, independentemente da aba',()=>{const states=[state(),state(2),state(0,true,true),state(1),state(0,true),state(1,true),state(0,true,true,1),state(0,true,true,2)];for(let i=0;i<8;i++)for(let tab=0;tab<3;tab++)assert.equal(resolvePaletteStage({...states[i],activeTab:tab},'desktop'),i);});
test('mobile: corpo convencional em Personagem/Poder; corpo Rupture em Transformação',()=>{for(let e=0;e<3;e++)for(let m=0;m<3;m++)for(let tab=0;tab<3;tab++)assert.equal(resolvePaletteStage(state(e,true,true,m,tab),'mobile'),tab===2?[2,6,7][m]:[0,3,1][e]);});
test('760 ms, interpolação gradual e todos os pares de estados',()=>{for(let a=0;a<8;a++)for(let b=0;b<8;b++){const t=createPaletteTween(a);t.request(b,100);assert.deepEqual(t.sample(100),paletteForStage(a));assert.deepEqual(t.sample(860),paletteForStage(b));assert.equal(t.active(860),false);for(const k of ['bg','panel','accent'])for(let j=0;j<3;j++){const x=t.sample(480)[k][j],lo=Math.min(paletteForStage(a)[k][j],paletteForStage(b)[k][j]),hi=Math.max(paletteForStage(a)[k][j],paletteForStage(b)[k][j]);assert(x>=lo&&x<=hi);}}});
test('redirecionamento e reversão iniciam na cor atual, sem espera',()=>{for(let a=0;a<8;a++)for(let b=0;b<8;b++)for(let c=0;c<8;c++){const t=createPaletteTween(a);t.request(b,0);const before=t.sample(230);t.request(c,230);assert.deepEqual(t.sample(230),before);assert.deepEqual(t.sample(990),paletteForStage(c));}});
test('troca de aba sem alteração do alvo não reinicia o relógio; modo reduzido é imediato',()=>{const t=createPaletteTween(0);t.request(1,0);assert.equal(t.request(1,350),false);assert.deepEqual(t.sample(760),paletteForStage(1));t.request(2,400,true);assert.deepEqual(t.sample(400),paletteForStage(2));assert(!t.active(400));});
const lum=c=>c.map(x=>{x=x/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0);const contrast=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
test('contraste dos títulos sobre os cartões e do texto branco sobre preenchimentos ativos',()=>{for(let s=0;s<8;s++){const p=paletteTokens(paletteForStage(s));assert(contrast(p.text,p.panel)>=4.5);assert(contrast([255,255,255],p.fill)>=4.5);}});
test('selos não reiniciam uma transição cromática equivalente',()=>{const t=createPaletteTween(0);t.request(3,0);assert.equal(t.request(5,400),false);assert.equal(t.target,5);assert.deepEqual(t.sample(760),paletteForStage(5));});
test('os dois layouts recebem paleta; região branca e marcador permanecem',()=>{for(const n of ['desktop','mobile']){const css=readFileSync(new URL('../../src/styles/'+n+'.css',import.meta.url),'utf8');assert.match(css,/html\[data-layout\] body #bg\{background-color:var\(--bg\)!important;transition:none\}/);assert.match(css,/\.fr\{background:#fff;border:2px solid #fff/);assert.match(css,/\.mk\{[^}]*#fff/);}const context=readFileSync(new URL('../../src/context/VisualStateContext.jsx',import.meta.url),'utf8');assert.match(context,/resolvePaletteStage\(state,layout\)/);});

// 15.43 — estados neutros, títulos independentes e escopo mobile.
test('Títulos dos blocos brancos em todos os oito estados',()=>{for(let i=0;i<8;i++){const p=paletteTokens(paletteForStage(i));assert.deepEqual(p.blockTitle,[255,255,255]);assert.deepEqual(p.romanTitle,[255,255,255]);assert(contrast(p.blockTitle,p.panel)>=4.5);assert(contrast(p.romanTitle,p.panel)>=4.5);assert.deepEqual(p.accent,paletteForStage(i).accent);}});
test('títulos ficam brancos durante interpolação e reversão de 760 ms',()=>{for(let a=0;a<8;a++)for(let b=0;b<8;b++){const t=createPaletteTween(a);t.request(b,0);const mid=paletteTokens(t.sample(380));for(let ms=0;ms<=760;ms+=19){const p=paletteTokens(t.sample(ms));assert.deepEqual(p.blockTitle,[255,255,255]);assert.deepEqual(p.romanTitle,[255,255,255]);}const from=paletteTokens(paletteForStage(a));const to=paletteTokens(paletteForStage(b));assert.deepEqual(paletteTokens(t.sample(0)),from);assert.deepEqual(paletteTokens(t.sample(760)),to);t.request(a,380);assert.deepEqual(paletteTokens(t.sample(380)),mid);assert.deepEqual(paletteTokens(t.sample(1140)),from);}});
test('mobile: todos os estados dos dois corpos, selos e abas são independentes',()=>{for(let e=0;e<3;e++)for(let m=0;m<3;m++)for(const removed of [false,true])for(const surplus of [false,true])for(let tab=0;tab<3;tab++){const s=state(e,removed,surplus,m,tab);assert.equal(resolvePaletteStage(s,'mobile'),tab===2?[2,6,7][m]:[0,3,1][e]);}});
test('mobile: alterar corpo oculto ou trocar Personagem/Poder não reinicia a paleta',()=>{const t=createPaletteTween(0);t.request(resolvePaletteStage(state(1,false,false,0,0),'mobile'),0);for(const tab of [0,1])for(let m=0;m<3;m++)assert.equal(t.request(resolvePaletteStage(state(1,true,true,m,tab),'mobile'),230),false);assert.deepEqual(t.sample(760),paletteForStage(3));const before=t.sample(760);assert(t.request(resolvePaletteStage(state(1,true,true,2,2),'mobile'),760));assert.deepEqual(t.sample(760),before);for(let e=0;e<3;e++)assert.equal(t.request(resolvePaletteStage(state(e,false,false,2,2),'mobile'),900),false);assert.deepEqual(t.sample(1520),paletteForStage(7));});
test('CSS limita branco aos títulos dos blocos, não aos cabeçalhos nem números romanos',()=>{for(const n of ['desktop','mobile']){const css=readFileSync(new URL('../../src/styles/'+n+'.css',import.meta.url),'utf8');assert.match(css,/\.q > b,\.ref > b,\.pc > b\{color:rgb\(var\(--theme-blockTitle-rgb\)\)\}/);assert.match(css,/#q0 \.q > b,#q2 \.q > b,#q3 \.q > b\{color:rgb\(var\(--theme-romanTitle-rgb\)\)\}/);assert.match(css,/#q0 \.q \.n,#q2 \.q \.n,#q3 \.q \.n\{[^}]*color:#fff/);assert.match(css,/section>h2\{color:var\(--pu-title\)!important/);}const css=readFileSync(new URL('../../src/styles/experience.css',import.meta.url),'utf8');assert.match(css,/--theme-blockTitle-rgb:255,255,255;--theme-romanTitle-rgb:255,255,255/);});

// 15.44 — marca principal não usa tokens cromáticos.
test('FEARNESS branco e subtítulo original fixos em ambos os layouts e startup',()=>{
 for(const n of ['desktop','mobile']){
  const css=readFileSync(new URL('../../src/styles/'+n+'.css',import.meta.url),'utf8');
  assert.match(css,/html\[data-layout\] h1\{color:#fff!important\}/);
  assert.match(css,/\.sub\{text-align:center;color:#b78bff;/);
  assert.doesNotMatch(css,/html\[data-layout\] h1,html\[data-layout\] section>h2/);
  assert.match(css,/html\[data-layout\] section>h2\{color:var\(--pu-title\)!important\}/);
 }
 const html=readFileSync(new URL('../../index.html',import.meta.url),'utf8');
 assert.match(html,/#startup-title\{position:relative;display:inline-block;color:#fff;/);
 assert.match(html,/#startup-subtitle\{display:inline-block;color:#b78bff;/);
});

// V6.10.1 — reduzir a intensidade das superfícies sem inverter a hierarquia.
test('superfícies energéticas mais escuras, Sobrecarga mais intensa que Reserva',()=>{
 const old={1:[35,18,55],3:[23,14,36],5:[23,14,36],6:[20,10,31],7:[29,13,46]};
 for(const [i,previous] of Object.entries(old)){const p=paletteForStage(Number(i));assert(lum(p.panel)<lum(previous));assert(p.panel[2]-p.panel[1]<previous[2]-previous[1]);}
 for(const [reserve,overload] of [[3,1],[5,1],[6,7]]){const a=paletteForStage(reserve).panel,b=paletteForStage(overload).panel;assert(lum(b)>lum(a));assert(b[2]-b[1]>a[2]-a[1]);}
});

// Fundo geral mais escuro, sem alterar superfície, destaque ou hierarquia energética.
test('fundo energético escurecido e distinção Reserva/Sobrecarga preservada',()=>{
 const previous={1:'#0D0616',3:'#090610',5:'#090610',6:'#06040A',7:'#09040F'};
 const surface={0:'#141416',1:'#120B1A',2:'#101013',3:'#110B17',4:'#141416',5:'#110B17',6:'#0E0913',7:'#110914'};
 const asRgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
 for(const [stage,hex] of Object.entries(previous)){const p=paletteForStage(Number(stage));assert(lum(p.bg)<lum(asRgb(hex)));}
 for(const [stage,hex] of Object.entries(surface))assert.deepEqual(paletteForStage(Number(stage)).panel,asRgb(hex));
 for(const [r,o] of [[3,1],[5,1],[6,7]]){const a=paletteForStage(r).bg,b=paletteForStage(o).bg;assert(lum(b)>lum(a));assert(b[2]-b[1]>a[2]-a[1]);}
 assert.deepEqual(paletteForStage(0).bg,asRgb('#08080A'));assert.deepEqual(paletteForStage(2).bg,asRgb('#050505'));
});
