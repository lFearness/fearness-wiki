import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {followQuadrant,stopQuadrantScroll,mobileScrollTarget,openScrollTarget,QUADRANT_DURATION} from '../../src/systems/QuadrantScroll.js';
const base={top:400,bottom:550,viewport:780,current:1000,offset:68,opening:true};
test('bloco curto fica no lugar quando totalmente visível',()=>assert.equal(mobileScrollTarget(base),1000));
test('bloco abaixo da tela rola somente a distância necessária',()=>assert.equal(mobileScrollTarget({...base,bottom:850}),1094));
test('bloco longo preserva o começo abaixo da navegação',()=>assert.equal(mobileScrollTarget({...base,bottom:1800}),1332));
test('fechamento retoma a posição anterior relativa ao bloco',()=>assert.equal(mobileScrollTarget({...base,opening:false,top:68,previousOffset:400}),668));
test('não retorna para baixo da navegação nem para scroll negativo',()=>assert.equal(mobileScrollTarget({...base,opening:false,current:20,top:10,previousOffset:0}),0));
function simulation({fps=60,opening=true,cancelAt=null,height=800,startScroll=1000,cardTop=1400,previousOffset=400,motion=true}={}){
 let y=startScroll,now=0,seq=0;const frames=new Map(),positions=[],classes=new Set();const w=new EventTarget(),d=new EventTarget();w.visualViewport={height:780,scale:1};
 d.documentElement={classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k)}};d.scrollingElement={scrollHeight:5000};d.querySelector=()=>({offsetHeight:56});
 const card={isConnected:true,closest:()=>true,getBoundingClientRect:()=>({top:cardTop-y,bottom:cardTop-y+120+(height-120)*(opening?Math.min(1,now/QUADRANT_DURATION):1-Math.min(1,now/QUADRANT_DURATION))})};
 const globals={window:w,document:d,innerHeight:780,getComputedStyle:()=>({top:'0px'}),requestAnimationFrame:fn=>{frames.set(++seq,fn);return seq},cancelAnimationFrame:i=>frames.delete(i),scrollTo:({top})=>{y=top;positions.push({now,y})}};
 Object.assign(globalThis,globals);Object.defineProperty(globalThis,'scrollY',{configurable:true,get:()=>y});
 try{followQuadrant(card,{mobile:true,opening,record:{offset:previousOffset},motion});let canceled=false;while(frames.size&&now<QUADRANT_DURATION+750){now+=1000/fps;if(cancelAt!==null&&!canceled&&now>=cancelAt){w.dispatchEvent(new Event('touchstart'));canceled=true}const next=[...frames.values()];frames.clear();next.forEach(fn=>fn(now));}return {positions,y,classes};}finally{stopQuadrantScroll();Object.keys(globals).forEach(k=>delete globalThis[k]);delete globalThis.scrollY;}
}
test('abertura acompanha altura real, sem salto final, em 60 e 120 Hz',()=>{for(const fps of [60,120]){const r=simulation({fps});assert(Math.abs(r.y-1332)<2);assert(r.positions.length>10);assert(r.positions.every((p,i)=>!i||p.y>=r.positions[i-1].y));assert(Math.max(...r.positions.slice(1).map((p,i)=>p.y-r.positions[i].y))<30);assert(!r.classes.has('quadrant-follow'));}});
test('fechamento gradual retorna à posição anterior',()=>{const r=simulation({opening:false,startScroll:1332});assert(Math.abs(r.y-1000)<2);assert(r.positions.length>10);assert(r.positions.every((p,i)=>!i||p.y<=r.positions[i-1].y));});
test('novo toque cancela a rolagem assistida',()=>{const r=simulation({cancelAt:300});assert(r.y<1332);assert(r.positions.every(p=>p.now<300));assert(!r.classes.has('quadrant-follow'));});
test('sem rolagem desnecessária quando bloco cabe na tela',()=>{const r=simulation({height:200});assert.equal(r.positions.length,0);assert.equal(r.y,1000)});
test('integração usa o controlador mobile só quando não desktop',()=>{const s=readFileSync(new URL('../../src/systems/QuadrantGroup.js',import.meta.url),'utf8');assert.equal((s.match(/mobile:!env\.isDesktop\(\)/g)||[]).length,2);assert.match(s,/restoreScroll&&env\.isDesktop\(\)/);assert.equal(openScrollTarget({top:500,bottom:1080,viewport:900,current:1000}),1204);});
