import {test} from 'node:test';
import assert from 'node:assert/strict';
import {elementPath,isElementPair} from '../../src/systems/elementRoutes.js';
import {route} from '../../src/systems/stageRoutes.js';
import {stageFraming} from '../../src/systems/stageFraming.js';
import {LOOP_FRAMES} from '../../src/systems/elementPhasePlan.js';
import {STAGE_WIDTH,STAGE_HEIGHT} from '../../src/systems/StageSurface.js';

test('integração das rotas: 56 pedidos, intermediários e caminhos inversos válidos',()=>{
 const adjacent=new Set(['0-3','0-4','3-5','4-5','2-6']);let total=0;
 for(let a=0;a<8;a++)for(let b=0;b<8;b++){
  const p=elementPath(a,b);assert.equal(p[0],a);assert.equal(p.at(-1),b);assert.equal(new Set(p).size,p.length);
  if(a===b)continue;total++;
  for(let i=1;i<p.length;i++){
   const x=p[i-1],y=p[i];assert(isElementPair(x,y)||adjacent.has([x,y].sort((m,n)=>m-n).join('-')),`${x}-${y}`);
   assert(route(x,y).length>0,`fallback ausente ${x}-${y}`);
  }
 }
 assert.equal(total,56);
 assert.deepEqual(elementPath(0,2),[0,3,5,2]);assert.deepEqual(elementPath(2,0),[2,5,3,0]);
 assert.deepEqual(elementPath(0,1),[0,3,1]);assert.deepEqual(elementPath(2,7),[2,6,7]);
 assert.deepEqual(elementPath(1,2),[1,2]);assert.deepEqual(elementPath(2,1),[2,1]);
});
test('enquadramento de repouso e extremos da composição usam a mesma geometria nativa em todos os quadros',()=>{
 assert.deepEqual([STAGE_WIDTH,STAGE_HEIGHT],[1440,2560]);
 for(const [k,n] of Object.entries(LOOP_FRAMES))for(let f=0;f<n;f++)assert.deepEqual(stageFraming(+k,f/60),{sx:1,sy:1,dx:0,dy:0});
});
