import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {advanceReserveClock, RESERVE_SPEED} from '../../src/systems/ReserveBars.js';
const root=new URL('../../',import.meta.url),read=n=>readFileSync(new URL(n,root),'utf8');
test('reserva autônoma: relógio 40% mais rápido em 30/60/120/144 Hz',()=>{
 assert.equal(RESERVE_SPEED,1.4);
 for(const fps of [30,60,120,144]){let t=0;for(let i=0;i<fps;i++)t=advanceReserveClock(t,1000/fps);assert(Math.abs(t-1400)<.00001);}
 assert.equal(advanceReserveClock(0,0),0);assert.equal(advanceReserveClock(0,200),140);
 const s=read('src/systems/ReserveBars.js');assert(!s.includes('t - last < 32'));assert.match(s,/p === p1\) continue/);assert.match(s,/toFixed\(3\)/);
});
test('cartões sem mínimo global e mesmo enquadramento de imagem e vídeo',()=>{
 const s=read('src/systems/QuadrantGroup.js');assert(!s.includes('function syncRoman'));assert(!s.includes('function syncPower'));
 for(const n of ['desktop','mobile']){const css=read('src/styles/'+n+'.css');assert.match(css,/#q3b > \.q \{ min-height:0; \}/);assert.match(css,/#eyeP \.fr > \.ei, #eyeP \.fr > \.ev/);assert.match(css,/aspect-ratio:660\/720;object-fit:contain/);assert.match(css,/align-items:stretch/);}
});
