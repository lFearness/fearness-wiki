import assert from 'node:assert/strict';
import {makeEngine,motionProfile,same} from './motor-fase9.mjs';
import {stateNames,stableControls,buildTransition,ruptureReady} from './coreografia-fase9.mjs';
import {makeClocks} from './modulacao.mjs';
const dt=1/60;let assertions=0;
function check(x,msg){assert(x,msg);assertions++}
function settle(e,target){for(let k=0;k<600&&e.active;k++)e.advance(dt);check(!e.active,`não terminou ${target}`);check(same(e.controls,stableControls(target)),`destino ${target}`)}
function valid(e,t){return t!=='rupture-sobrecarga'||ruptureReady(e.controls)}
let routes=0,reversals=0,redirects=0,phaseChecks=0;
for(const from of stateNames)for(const to of stateNames){if(from===to)continue;let e=makeEngine(from);if(!valid(e,to))continue;
 const start=e.controls;e.request(to);check(same(start,e.controls),'salto ao solicitar');settle(e,to);routes++;
 for(const elapsed of [1,3,8,13,21]){e=makeEngine(from);e.request(to);for(let i=0;i<elapsed&&e.active;i++)e.advance(dt);if(!e.active||!valid(e,from))continue;
 const before=e.controls;e.request(from);check(same(before,e.controls),'salto na reversão');settle(e,from);reversals++;
 for(const third of stateNames){e=makeEngine(from);e.request(to);for(let i=0;i<elapsed&&e.active;i++)e.advance(dt);if(!e.active||!valid(e,third))continue;const v=e.controls;e.request(third);check(same(v,e.controls),'salto no redirecionamento');settle(e,third);redirects++}
 }
}
// stable cadence; hair/fur never change rate or amplitude
const expected={normal:[.75,.85],reserva:[1,.85],sobrecarga:[1.5,.85],'sem-selo':[.75,.85],'reserva-sem-selo':[1,.85],rupture:[.75,1.2],'rupture-reserva':[1,1.2],'rupture-sobrecarga':[1.5,1.2]};
for(const name of stateNames){let p=motionProfile(stableControls(name));check(p[0].every((v,i)=>Math.abs(v-expected[name][i])<1e-9),'cadência '+name);check(p[1].every(v=>v===1)&&p[2].every(v=>v===1),'cabelo/pelagem')}
// Enter through reserve, then through the stable normal Rupture before internal reserve.
let plan=buildTransition('normal','rupture-reserva',stableControls('normal'));let idx=plan.steps.findIndex(s=>s.to.mask===1);check(idx>0,'preparação');check(plan.steps[idx-1].to.iris===1&&plan.steps[idx-1].to.seal===1,'Reserva sem selos antes da máscara');check(plan.steps.some(s=>same(s.to,stableControls('rupture'))),'passagem por Rupture');
// exercise repeated interruptions and continuous source clock including cyclic wrap
const e=makeEngine('reserva'),clocks=makeClocks(1196,60);clocks.sync(1180);let source=1180;
for(let i=0;i<900;i++){if(i%13===0){const t=stateNames[(i/13|0)%8];if(valid(e,t)){const old=e.controls;e.request(t);check(same(old,e.controls),'salto em cliques sucessivos')}}
 e.advance(dt);motionProfile(e.controls).forEach(([r,a],g)=>clocks.set(g,r,a));let old=clocks.phases.slice();source=(source+1)%1196;clocks.advance(source);clocks.smoothAmps(dt);
 for(let g=0;g<3;g++){let delta=(clocks.phases[g]-old[g]+1196)%1196;check(delta>.39&&delta<2.01,'fase fora da continuidade');if(g>0)check(Math.abs(delta-1)<1e-7,'cabelo/pelagem perderam cadência');phaseChecks++} }
console.log(JSON.stringify({routes,reversals,redirects,phaseChecks,assertions,resultado:'aprovado em testes de lógica; sem teste visual WebGL'},null,2));
