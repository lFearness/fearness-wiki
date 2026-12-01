import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createStageSurface,STAGE_WIDTH,STAGE_HEIGHT} from '../../src/systems/StageSurface.js';
import {createStageHqRenderer} from '../../src/systems/StageHqRenderer.js';
import {ElementPainter} from '../../src/systems/ElementPainter.js';

function harness(){
 const old=Object.fromEntries(['document','requestAnimationFrame','cancelAnimationFrame','MutationObserver'].map(k=>[k,globalThis[k]]));
 const queue=new Map(),canvases=[];let id=0;
 class Canvas{constructor(){this.width=300;this.height=150;this.dataset={};this.classes=new Set();this.classList={add:k=>this.classes.add(k)};this.calls=[];this.ctx={save(){},restore(){},setTransform(){},fillRect(){},drawImage:(source,...args)=>{if(source.bad)throw Error('frame indisponível');this.calls.push({source,args});this.last=source;}};canvases.push(this)}getContext(){return this.ctx}setAttribute(){}remove(){this.removed=true}}
 const frame={children:[],append(x){this.children.push(x)}};
 globalThis.document={hidden:false,createElement:()=>new Canvas(),addEventListener(){}};
 globalThis.MutationObserver=class{constructor(fn){this.fn=fn}observe(){}disconnect(){}};
 globalThis.requestAnimationFrame=fn=>{queue.set(++id,fn);return id};globalThis.cancelAnimationFrame=k=>queue.delete(k);
 const flush=()=>{const f=[...queue.values()];queue.clear();f.forEach(fn=>fn(0))};
 const restore=()=>{for(const [k,v] of Object.entries(old)){if(v===undefined)delete globalThis[k];else globalThis[k]=v}};
 return {frame,canvases,flush,restore};
}
function video(k=0){return {dataset:{k},style:{opacity:'1',zIndex:'1'},classList:{contains:()=>true},readyState:4,videoWidth:1440,videoHeight:2560,currentTime:0,seeking:false,paused:true,addEventListener(){},requestVideoFrameCallback(){},cancelVideoFrameCallback(){}}}

test('uma única superfície visível, resolução estável e propriedade atômica',()=>{const h=harness();try{
 const surface=createStageSurface(h.frame),c=surface.canvas,a={},b={},bad={bad:true};let released=0;surface.onRelease(()=>released++);
 assert.equal(h.frame.children.length,1);assert.deepEqual([c.width,c.height],[STAGE_WIDTH,STAGE_HEIGHT]);assert(!c.classes.has('painted'));
 assert(surface.present(a));assert.equal(c.last,a);assert.equal(c.dataset.frames,'1');assert.throws(()=>surface.present(bad,'elements'));assert.equal(surface.owner,'base');assert.equal(c.last,a);
 assert(surface.present(b,'elements'));assert.equal(surface.owner,'elements');assert.equal(c.last,b);assert.equal(surface.present(a),false);assert.equal(c.last,b);
 surface.release('elements');assert.equal(released,1);assert.equal(surface.owner,'base');assert(c.classes.has('painted'));assert.equal(c.last,b);assert.deepEqual([c.width,c.height],[1440,2560]);
 assert(surface.present(a));assert.equal(c.last,a);assert.equal(c.dataset.frames,'3');surface.destroy();assert.equal(surface.present(b),false);
 }finally{h.restore()}});

test('troca real entre renderizador convencional e pintor: mantém quadro até decodificação',()=>{const h=harness();try{
 const surface=createStageSurface(h.frame),c=surface.canvas,v=video(),stop=createStageHqRenderer(h.frame,[v],surface);h.flush();assert.equal(c.last,v);assert.equal(c.dataset.producer,'base');
 const painter=new ElementPainter(surface);painter.begin();assert.equal(h.frame.children.length,1);assert.equal(surface.owner,'base');
 painter.show();assert.equal(c.last,painter.canvas);assert.equal(surface.owner,'elements');
 v.seeking=true;painter.hide();h.flush();assert.equal(c.last,painter.canvas);assert(c.classes.has('painted'));assert.equal(surface.owner,'base');
 v.seeking=false;painter.show();painter.hide();h.flush();assert.equal(c.last,v);assert.equal(c.dataset.producer,'base');assert.equal(h.frame.children.length,1);assert.deepEqual([c.width,c.height],[1440,2560]);
 painter.destroy();stop();surface.destroy();
 }finally{h.restore()}});

test('mistura convencional espera todas as camadas e usa o mesmo retângulo 9:16',()=>{const h=harness();try{
 const surface=createStageSurface(h.frame),a=video(),b=video(3);b.style.opacity='.5';b.style.zIndex='2';b.seeking=true;
 surface.present(a);const stop=createStageHqRenderer(h.frame,[a,b],surface);h.flush();assert.equal(surface.canvas.last,a);
 b.seeking=false;surface.present({},'elements');surface.release('elements');h.flush();const buffer=surface.canvas.last;assert.notEqual(buffer,a);assert.equal(buffer.width,1440);assert.equal(buffer.height,2560);assert.equal(buffer.calls.length,2);assert.deepEqual(buffer.calls.map(x=>x.args.slice(-4)),[[0,0,1440,2560],[0,0,1440,2560]]);assert.equal(h.frame.children.length,1);
 stop();surface.destroy();
 }finally{h.restore()}});


test('renderizador recupera callback de vídeo perdido sem trocar o quadro por fundo branco',()=>{const h=harness();const si=globalThis.setInterval,ci=globalThis.clearInterval,perf=globalThis.performance;let tick,now=0,stop;try{
 globalThis.setInterval=fn=>{tick=fn;return 99};globalThis.clearInterval=()=>{};Object.defineProperty(globalThis,'performance',{configurable:true,value:{now:()=>now}});
 const surface=createStageSurface(h.frame),v=video();v.paused=false;let callbacks=0,cancels=0;v.requestVideoFrameCallback=()=>++callbacks;v.cancelVideoFrameCallback=()=>cancels++;
 stop=createStageHqRenderer(h.frame,[v],surface);h.flush();assert.equal(callbacks,1);assert.equal(surface.canvas.last,v);
 now=1000;tick();h.flush();assert.equal(callbacks,1);
 now=2000;v.currentTime=2;tick();h.flush();assert.equal(callbacks,2);assert.equal(cancels,1);assert.equal(surface.canvas.dataset.frames,'2');assert.equal(surface.canvas.last,v);assert.equal(surface.canvas.width,1440);
 }finally{stop?.();globalThis.setInterval=si;globalThis.clearInterval=ci;Object.defineProperty(globalThis,'performance',{configurable:true,value:perf});h.restore();}});
