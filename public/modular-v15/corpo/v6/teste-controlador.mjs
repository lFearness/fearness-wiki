import assert from 'node:assert/strict';
import {makeEngine} from './assets/motor-fase9.mjs';
const e=makeEngine();assert(e.request('rupture-sobrecarga').blocked);
for(const s of ['reserva','sem-selo','reserva-sem-selo','rupture','rupture-reserva','rupture-sobrecarga','rupture-reserva','rupture','normal','sobrecarga','normal']){assert(!e.request(s).blocked);let n=0;while(e.active&&n++<300)e.advance(1/60);assert(!e.active);assert.equal(e.state,s);console.log('OK',s);}
e.request('rupture');e.advance(.15);const c=e.controls;assert(e.request('normal').reversed);assert.deepEqual(e.controls,c);while(e.active)e.advance(1/60);assert.equal(e.state,'normal');console.log('OK reversão');
