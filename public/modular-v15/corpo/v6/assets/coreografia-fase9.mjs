export const STABLE_STATES={
  normal:{seal:0,iris:0,over:0,mask:0,marks:0,rupReserve:0,rupOver:0,entryRound:0,preset:'normal',label:'Normal'},
  reserva:{seal:0,iris:1,over:0,mask:0,marks:0,rupReserve:0,rupOver:0,entryRound:0,preset:'normal',label:'Reserva'},
  sobrecarga:{seal:0,iris:1,over:1,mask:0,marks:0,rupReserve:0,rupOver:0,entryRound:0,preset:'sobrecarga',label:'Sobrecarga'},
  'sem-selo':{seal:1,iris:0,over:0,mask:0,marks:0,rupReserve:0,rupOver:0,entryRound:0,preset:'normal',label:'Normal sem selo'},
  'reserva-sem-selo':{seal:1,iris:1,over:0,mask:0,marks:0,rupReserve:0,rupOver:0,entryRound:0,preset:'normal',label:'Reserva sem selo'},
  rupture:{seal:1,iris:0,over:0,mask:1,marks:1,rupReserve:0,rupOver:0,entryRound:0,preset:'rupture',label:'Rupture'},
  'rupture-reserva':{seal:1,iris:1,over:0,mask:1,marks:1,rupReserve:1,rupOver:0,entryRound:0,preset:'rupture',label:'Rupture Reserva'},
  'rupture-sobrecarga':{seal:1,iris:1,over:1,mask:1,marks:1,rupReserve:0,rupOver:1,entryRound:0,preset:'rupture-sobrecarga',label:'Rupture Sobrecarga'}
};

export const stateNames=Object.keys(STABLE_STATES);

export function cloneControls(c){return {...c};}
export function stableControls(name){return cloneControls(STABLE_STATES[name]||STABLE_STATES.normal);}
export function presetForState(name){return (STABLE_STATES[name]||STABLE_STATES.normal).preset;}

export const ruptureReady=c=>c.mask>=.999999&&c.marks>=.999999&&c.seal>=.999999;
export function maxRupture(c){return Math.max(c.mask||0,c.marks||0,c.rupReserve||0,c.rupOver||0);}
export function deriveStateMix(c){return [c.seal||0,c.iris||0,c.over||0,maxRupture(c)];}
export function deriveRuptureParts(c){return [c.mask||0,c.marks||0,c.rupReserve||0,c.rupOver||0];}

export function nearestStableStateName(c){
  let best='normal',score=1e9;
  for(const [name,state] of Object.entries(STABLE_STATES)){
    let d=0; for(const k of ['seal','iris','over','mask','marks','rupReserve','rupOver']) d+=(state[k]- (c[k]||0))**2;
    if(d<score){score=d;best=name;}
  }
  return best;
}

function step(to,duration,label,preset){return {to:cloneControls(to),duration,label,preset};}

function withChanges(base,changes){return {...cloneControls(base),...changes};}

function planConventional(source,target,targetName){
  const steps=[];
  const goal=stableControls(targetName);
  const reserveNeeded=goal.iris>0 || goal.over>0;
  if(source.over>0 && goal.over===0){
    steps.push(step(withChanges(source,{over:0,entryRound:0}),0.42,'Dissipando Sobrecarga',presetForState(targetName)));
    source=steps.at(-1).to;
  }
  if(goal.over>0){
    if(source.seal!==0||source.iris!==1){
      steps.push(step(withChanges(source,{seal:0,iris:1}),0.35,'Ajustando base da Sobrecarga','normal'));
      source=steps.at(-1).to;
    }
    steps.push(step(goal,0.76,'Ativando Sobrecarga','sobrecarga'));
    return steps;
  }
  if(source.seal!==goal.seal || source.iris!==goal.iris){
    steps.push(step(withChanges(source,{seal:goal.seal,iris:reserveNeeded?1:goal.iris}),0.34,'Ajustando selos e olhos',presetForState(targetName)));
    source=steps.at(-1).to;
  }
  if(source.iris!==goal.iris){
    steps.push(step(withChanges(source,{iris:goal.iris}),0.24,goal.iris?'Ativando Reserva':'Retornando ao Normal',presetForState(targetName)));
    source=steps.at(-1).to;
  }
  if(JSON.stringify(source)!==JSON.stringify(goal))steps.push(step(goal,0.2,'Concluindo estado',presetForState(targetName)));
  return steps;
}

function enterRupture(source,targetName){
  const steps=[];let cur=cloneControls(source);
  const add=(changes,d,label,preset='rupture')=>{cur=withChanges(cur,changes);steps.push(step(cur,d,label,preset));};
  // Entrada direta da Sobrecarga: o excesso só desaparece depois da máscara e marcas.
  // entryRound é um controle exclusivamente visual, independente da intensidade da sombra.
  if(cur.over>0 && cur.rupOver===0){
    if(cur.seal<1) add({seal:1},.30,'Retirando selos em Sobrecarga','sobrecarga');
    if(cur.entryRound<1) add({entryRound:1},.22,'Arredondando os olhos da Sobrecarga','sobrecarga');
    add({mask:1,marks:1,rupReserve:0,rupOver:0},.70,'Materializando máscara e marcas sob as sombras');
    add({iris:0,over:0,entryRound:0,rupReserve:0,rupOver:0},.42,'Dissipando as sombras após a transformação');
  }else{
    if(cur.over>0) add({over:0,rupOver:0,entryRound:0},.42,'Dissipando Sobrecarga','normal');
    if(cur.seal<1) add({seal:1},.30,'Retirando selos','normal');
    if(cur.iris<1) add({iris:1},.18,'Preparando os olhos','normal');
    add({mask:1,marks:1,rupReserve:0,rupOver:0},.70,'Materializando máscara e propagando marcas');
    // A entrada sempre passa pelo estado Rupture convencional, inclusive se o alvo for Reserva.
    add({iris:0,over:0,entryRound:0,rupReserve:0,rupOver:0},.16,'Concluindo Rupture');
  }
  if(targetName==='rupture-reserva')add({iris:1,rupReserve:1},.28,'Acendendo olhos internos');
  steps.push(step(stableControls(targetName),.16,'Concluindo estado',presetForState(targetName)));
  return steps;
}

function leaveRupture(source,targetName){
  const goal=stableControls(targetName); const steps=[];
  let cur=cloneControls(source);
  // Return to conventional overload by reversing the dedicated entry, not
  // by dissolving the transformation into a conventional reserve first.
  if(targetName==='sobrecarga'){
    const add=(changes,d,label,preset='sobrecarga')=>{cur=withChanges(cur,changes);steps.push(step(cur,d,label,preset));};
    add({iris:1,over:1,entryRound:1,rupReserve:0,rupOver:0},.42,'Restaurando as sombras antes de encerrar a Rupture');
    add({mask:0,marks:0},.70,'Recolhendo máscara e marcas sob as sombras');
    add({entryRound:0},.22,'Retornando aos olhos da Sobrecarga');
    add({seal:0},.30,'Recolocando selos em Sobrecarga');
    return steps;
  }
  if(cur.rupOver>0||cur.over>0){
    steps.push(step(withChanges(cur,{rupOver:0,over:0,entryRound:0}),0.22,'Dissipando os olhos da Rupture Sobrecarga','rupture'));
    cur=steps.at(-1).to;
  }
  if(cur.rupReserve>0 && !goal.rupReserve){
    steps.push(step(withChanges(cur,{rupReserve:0}),0.18,'Apagando a energia da Rupture Reserva','rupture'));
    cur=steps.at(-1).to;
  }
  steps.push(step(withChanges(cur,{marks:Math.min(cur.marks,.35),mask:Math.min(cur.mask,.65)}),0.34,'Retraindo as marcas negras','rupture'));
  cur=steps.at(-1).to;
  steps.push(step(withChanges(cur,{marks:0,mask:0,rupReserve:0,rupOver:0}),0.42,'Desmaterializando a máscara','normal'));
  cur=steps.at(-1).to;
  // Other conventional destinations retain their original choreography.
  steps.push(...planConventional(cur,goal,targetName));
  return steps;
}

function transitionWithinRupture(source,targetName){
  const goal=stableControls(targetName);
  // Both overload visuals use the same reversible progress. Mask and marks never restart.
  return [step(goal, targetName==='rupture-sobrecarga'||source.over>0||source.rupOver>0?.76:.28,
    targetName==='rupture-sobrecarga'?'Transformando globos nos olhos da Rupture Sobrecarga':'Convertendo energia interna',presetForState(targetName))];
}

export function buildTransition(sourceName,targetName,sourceControls){
  const source=cloneControls(sourceControls||stableControls(sourceName));
  if(targetName==='rupture-sobrecarga'&&!ruptureReady(source)) return {sourceName,targetName,steps:[],blocked:true,label:'Ative a Rupture primeiro'};
  if(sourceName===targetName&&['seal','iris','over','mask','marks','rupReserve','rupOver','entryRound'].every(k=>Math.abs(source[k]-STABLE_STATES[targetName][k])<1e-8)) return {sourceName,targetName,steps:[],label:`${STABLE_STATES[targetName].label} já ativo`};
  let steps=[];
  const sourceR=maxRupture(source)>0.000001;
  const targetR=targetName.startsWith('rupture');
  if(!sourceR && !targetR) steps=planConventional(source,stableControls(targetName),targetName);
  else if(!ruptureReady(source) && targetR) steps=enterRupture(source,targetName);
  else if(sourceR && !targetR) steps=leaveRupture(source,targetName);
  else steps=transitionWithinRupture(source,targetName);
  return {sourceName,targetName,steps,label:`${STABLE_STATES[sourceName].label} → ${STABLE_STATES[targetName].label}`};
}
