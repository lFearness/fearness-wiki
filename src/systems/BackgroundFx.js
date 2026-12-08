import {interactionBusy,INTERACTION_EVENT} from './interactionBudget.js';
import {paletteFxColors} from './StatePalette.js';
import {motionAllowed,getPreferences,activeQuality,SETTINGS_EVENT} from './preferences.js';
// Uma única correspondência de estados para os dois layouts. Estado 4 = normal sem selos.
export function backgroundProfileForStage(stage){return [0,2,3,1,0,1,4,5][Number(stage)]??0;}
export function resolveBackgroundStage({mobile=false,tab=0,desktopStage=0,characterStage=0,ruptureStage=2}={}){
 return mobile?(Number(tab)===2?ruptureStage:characterStage):desktopStage;
}
// Cadência em tempo real, independente da velocidade das chamas e da leitura.
const MOBILE_BASE_MS=[0,650,500,950,650,500];
const DESKTOP_SPAWN_MS=[0,1250,950,1700,1250,950];
const DESKTOP_CAPS=[0,3,4,2,3,4];
export function backgroundCadenceMs(profile,{mobile=false,soft=false}={}){
 return Math.round(((mobile?MOBILE_BASE_MS:DESKTOP_SPAWN_MS)[profile]??0)*(mobile?.82:1)*(soft?1.25:1));
}
// Perfis e desenho dos relâmpagos portados do legado; ciclo de vida isolado.
export function installBackgroundFx({mobile=false}={}){
const wide=!mobile;
const cv=document.createElement('canvas');cv.id='fx';cv.setAttribute('aria-hidden','true');document.body.prepend(cv);const x=cv.getContext('2d');if(!x){cv.remove();return ()=>{};}
let W,H,fxTimer=0,fxFrame=0,scrollingUntil=0,clock=0,last=0,lastDraw=0,next=0,fxTab=-1,bolts=[];
const ac=new AbortController();const listen=(target,event,fn,options={})=>target.addEventListener(event,fn,{...options,signal:ac.signal});
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),desktopMotion=matchMedia('(min-width:1000px), (hover:hover) and (pointer:fine)');
const ambientMotion=()=>motionAllowed();
// Movimento reduzido desacelera e atenua os efeitos; o desligamento explícito continua respeitado.
const softMotion=()=>reduced.matches;
const modeNow=()=>{
 const body=document.body,stage=document.getElementById('stagefig');
 const desktopStage=stage?.dataset.modularReady==='true'?(stage.dataset.presented??body.dataset.st):body.dataset.st;
 // No mobile os corpos são independentes. Poder acompanha o corpo convencional da aba Personagem.
 const characterStage=document.querySelector('#s0 figure[data-state]')?.dataset.state??0;
 const ruptureStage=document.querySelector('#s2 figure[data-state]')?.dataset.state??2;
 return backgroundProfileForStage(resolveBackgroundStage({mobile,tab:body.dataset.t,desktopStage,characterStage,ruptureStage}));
};
const mobileFX=matchMedia('(hover:none) and (pointer:coarse)').matches;
const rand=(a,b)=>a+Math.random()*(b-a),tau=Math.PI*2;
// Quantidade máxima, intervalo, comprimento relativo, desvio, ramificações, duração, intensidade.
const profiles=[
 {max:0,flame:false}, // Normal e Normal sem selos: nenhum efeito energético.
 {max:3,gap:[420,850],length:[.27,.54],jag:.80,branch:.10,life:[1100,1650],grow:[210,340],alpha:.86,width:1.15,flame:false},
 {max:4,gap:[340,720],length:[.30,.60],jag:1.10,branch:.16,life:[1150,1700],grow:[250,400],alpha:.94,width:1.25,flame:false},
 {max:2,gap:[750,1200],length:[.25,.48],jag:.96,branch:.10,life:[1450,2200],grow:[350,480],alpha:.72,width:1.05,flame:true},
 {max:3,gap:[400,900],length:[.30,.64],jag:.96,branch:.13,life:[1450,2200],grow:[250,410],alpha:.88,width:1.16,flame:true},
 {max:4,gap:[340,740],length:[.32,.66],jag:1.06,branch:.16,life:[1350,2100],grow:[230,350],alpha:.98,width:1.22,flame:true}
];
function rs(){const d=Math.min(devicePixelRatio||1,mobileFX||activeQuality()==='performance'?1:1.5);W=innerWidth;H=innerHeight;cv.width=Math.round(W*d);cv.height=Math.round(H*d);x.setTransform(d,0,0,d,0,0);bolts=[];next=0}
let rsT=0;rs();listen(window,'resize',()=>{clearTimeout(rsT);rsT=setTimeout(()=>{if(innerWidth!==W||Math.abs(innerHeight-H)>=120){rs();wakeFX()}},180)});
// Cada manifestação nasce na borda e termina dentro da tela. Reservar sua área,
// incluindo ramificações e brilho, impede a sobreposição entre raios independentes.
let side=0;
function mk(mode,compact=false,forcedSide=null){const p=profiles[mode],scale=Math.min(Math.min(W,H)*1.14,Math.max(W,H)*.70),len=scale*rand(...p.length)*(compact?.55:1)*(wide?1.12:1);
 const k=forcedSide??(wide?(Math.random()<.76?(side++%2)*2:(Math.random()<.5?1:3)):mobileFX&&Math.random()<.90?(side++%2)*2:Math.floor(rand(0,4)));
 const vertical=k===0||k===2,span=vertical?H:W,depth=vertical?W:H;
 const inward=wide&&vertical?rand(.42,.88):mobileFX&&vertical?rand(.15,.40):rand(.35,.85),along=Math.sqrt(1-inward*inward),sgn=Math.random()<.5?-1:1;
 const tangent=along*sgn,room=len*along+12;if(room>span-16||len*inward>depth-12)return null;
 const u=sgn>0?rand(8,span-room):rand(room,span-8);
 const sx=vertical?(k===0?0:W):u,sy=vertical?u:(k===1?0:H);
 const dx=vertical?(k===0?inward:-inward):tangent,dy=vertical?tangent:(k===1?inward:-inward),px=-dy,py=dx;
 const fit=(xx,yy)=>[Math.max(2,Math.min(W-2,xx)),Math.max(2,Math.min(H-2,yy))];
 const pts=[[sx,sy]],br=[],count=Math.max(5,Math.min(28,Math.round(len/rand(13,24))));let drift=0;
 for(let i=1;i<=count;i++){const q=i/count,step=len/count;drift=drift*.52+rand(-1,1)*step*p.jag;const [xx,yy]=fit(sx+dx*len*q+px*drift,sy+dy*len*q+py*drift);pts.push([xx,yy]);if(i>1&&i<count-1&&br.length<3&&Math.random()<p.branch*(wide?1.12:1)){const B=[[xx,yy]],sign=Math.random()<.5?-1:1,n=Math.floor(rand(2,5));let bx=xx,by=yy;for(let j=0;j<n;j++){const f=step*rand(.35,.65),d=step*rand(.2,.7)*sign;bx+=dx*f+px*d;by+=dy*f+py*d;B.push(fit(bx,by))}br.push(B)}}
 const all=[[pts,1],...br.map(b=>[b,.48])],points=all.flatMap(([q])=>q),pad=p.flame?34:22;
 const bounds=[Math.min(...points.map(q=>q[0]))-pad,Math.min(...points.map(q=>q[1]))-pad,Math.max(...points.map(q=>q[0]))+pad,Math.max(...points.map(q=>q[1]))+pad];
 if(bolts.some(b=>bounds[0]<b.bounds[2]&&bounds[2]>b.bounds[0]&&bounds[1]<b.bounds[3]&&bounds[3]>b.bounds[1]))return null;
 return{pts,all,bounds,side:k,fl:p.flame?all.map(([a,w])=>[prep(a),w]):null,t0:clock,life:rand(...p.life),grow:rand(...p.grow),alpha:p.alpha*rand(.82,1),width:p.width*rand(.86,1.23),ph:Array.from({length:4},()=>rand(0,tau)),mode};
}
// Atenuar o fundo na área de leitura visível, sem modificar o conteúdo.
let reading=1,readingTarget=1,readingAt=-Infinity;
function measureReading(t){
 if(t-readingAt<180)return;readingAt=t;
 const section=document.querySelector('section.on');if(!section){readingTarget=1;return}
 const top=Math.max(0,document.querySelector('nav')?.getBoundingClientRect().bottom||0),bottom=innerHeight,area=Math.max(1,(bottom-top)*(innerWidth-(document.getElementById('content')?.getBoundingClientRect().left||0)));
 let open=false,coverage=0;
 const visibleArea=e=>{const r=e.getBoundingClientRect();return Math.max(0,Math.min(bottom,r.bottom)-Math.max(top,r.top))*Math.max(0,Math.min(innerWidth,r.right)-Math.max(0,r.left))};
 for(const el of section.querySelectorAll('.q.open,.desk-detail.is-open,.ref.open,details[open]'))if(visibleArea(el)>800){open=true;break}
 for(const el of section.querySelectorAll('p,li,.q:not(.open) .t,#ctxt,.pv,.ref .more')){
  if(el.hidden||el.textContent.trim().length<45||el.closest('.q.open,.desk-detail.is-open,.ref.open,details[open]'))continue;
  if(el.matches('.ref .more')&&!el.closest('.ref.open'))continue;
  coverage+=visibleArea(el);
 }
 readingTarget=open?.23:1-.62*Math.min(1,coverage/area/.36);
}
listen(document,'click',()=>{readingAt=-Infinity});
function prep(p){let q=p;for(let it=0;it<1;it++){const r=[q[0]];for(let i=0;i<q.length-1;i++){const a=q[i],b=q[i+1];r.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75])}r.push(q[q.length-1]);q=r}
const c=[0];for(let i=1;i<q.length;i++)c.push(c[i-1]+Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1]));const L=c[c.length-1],A=[];let j=0;
for(let s=0;s<=L;s+=5){while(j<c.length-2&&c[j+1]<s)j++;const u=(s-c[j])/((c[j+1]-c[j])||1);A.push({x:q[j][0]+(q[j+1][0]-q[j][0])*u,y:q[j][1]+(q[j+1][1]-q[j][1])*u,s})}
A.forEach((o,k)=>{const a=A[Math.max(0,k-3)],b=A[Math.min(A.length-1,k+3)],tx=b.x-a.x,ty=b.y-a.y,m=Math.hypot(tx,ty)||1;o.nx=-ty/m;o.ny=tx/m});return{A,L}}
const saw=z=>{z-=Math.floor(z);return z<.7?Math.pow(z/.7,1.7):Math.pow((1-z)/.3,1.3)};
function flame(pr,sc,gg,t,ph){const A=pr.A,L=pr.L,Lg=L*gg,Lp=[],Rp=[];
for(const q of A){if(q.s>Lg)break;const env=Math.min(1,(Lg-q.s)/42+.05)*Math.pow(Math.max(.04,Math.min(1,(L-q.s)/(L*.4))),.75),n=.5+.5*Math.sin(q.s*.05+ph[0]+t*.0065),m=.5+.5*Math.sin(q.s*.13+ph[1]-t*.011),b=1.9+1.8*n+.8*m,hl=(b+9*saw(q.s/40+ph[2]-t*.0012))*sc*env,hr=(b+9*saw(q.s/33+ph[3]-t*.0014))*sc*env;Lp.push([q.x+q.nx*hl,q.y+q.ny*hl]);Rp.push([q.x-q.nx*hr,q.y-q.ny*hr])}
if(Lp.length<2)return null;const P=Lp.concat(Rp.reverse()),o=new Path2D();o.moveTo((P[0][0]+P[P.length-1][0])/2,(P[0][1]+P[P.length-1][1])/2);
for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];o.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2)}o.closePath();return o}

function path(p,g){const n=(p.length-1)*g,i=Math.floor(n);x.beginPath();x.moveTo(...p[0]);for(let k=1;k<=i;k++)x.lineTo(...p[k]);if(i<p.length-1){const u=n-i;x.lineTo(p[i][0]+(p[i+1][0]-p[i][0])*u,p[i][1]+(p[i+1][1]-p[i][1])*u)}}
function draw(b){const age=clock-b.t0,g=Math.min(1,age/b.grow),fade=Math.max(0,1-Math.max(0,age-b.grow)/(b.life-b.grow)),dk=profiles[b.mode].flame,unstable=b.mode===2||b.mode===5;
 const a=b.alpha*fade*(unstable?.94+.06*Math.sin(age*.003+b.ph[0]):1);if(a<=0)return;
 const colors=paletteFxColors();
 const st=b.pts[0],en=b.pts[b.pts.length-1],G=(rgb,al)=>{const k=x.createLinearGradient(...st,...en);k.addColorStop(0,`rgba(${rgb},${al*a*.70})`);k.addColorStop(.25,`rgba(${rgb},${al*a})`);k.addColorStop(1,`rgba(${rgb},${al*a*.34})`);return k};
 x.lineCap=x.lineJoin='round';x.shadowBlur=0;
 if(dk){const fs=b.fl.map(([pr,w])=>[flame(pr,w*b.width,g,clock,b.ph),w]).filter(o=>o[0]);for(const[o,w]of fs){x.strokeStyle=G(colors.halo,.32);x.lineWidth=9*Math.max(w,.55);x.stroke(o);x.strokeStyle=G(colors.edge,1);x.lineWidth=2.8*Math.max(w,.6);x.stroke(o);x.fillStyle=G('0,0,0',1);x.fill(o)}}
 else{for(const [pts,w] of b.all){path(pts,g);x.strokeStyle=G(colors.halo,.22);x.lineWidth=18*w*b.width;x.stroke();x.strokeStyle=G(colors.halo,.84);x.lineWidth=8*w*b.width;x.stroke();x.strokeStyle=G(unstable?colors.core:colors.edge,unstable?.80:.80);x.lineWidth=2.6*w*b.width;x.stroke()}}
}
function clearFX(){bolts=[];x.clearRect(0,0,W,H);delete cv.dataset.fxAnimated;}
function wakeFX(delay=0){clearTimeout(fxTimer);if(fxFrame)cancelAnimationFrame(fxFrame);fxFrame=0;if(document.hidden||!ambientMotion()){clearFX();return;}if(delay>0)fxTimer=setTimeout(()=>{fxFrame=requestAnimationFrame(f)},delay);else fxFrame=requestAnimationFrame(f)}
function f(t){fxFrame=0;if(document.hidden||!ambientMotion()){clearFX();last=0;return}
 if(interactionBusy()){last=0;lastDraw=0;return;}
 const mode=modeNow(),p=profiles[mode],soft=softMotion();
 if(mode!==fxTab){
  // Nunca deixar um raio convencional sobreviver à entrada na Rupture, nem qualquer efeito no Normal.
  const previous=profiles[fxTab];
  if(!previous||!mode||previous.flame!==p.flame)clearFX();
  else bolts.forEach(b=>{b.life=Math.min(b.life,Math.max(b.grow+1,clock-b.t0+240))});
  fxTab=mode;cv.dataset.fxProfile=String(mode);readingAt=-Infinity;next=0;last=0;lastDraw=0;
 }
 if(!mode){ // O normal não desenha, nem faz medições de leitura ou cálculos de trajetórias.
  fxTimer=setTimeout(()=>{fxFrame=requestAnimationFrame(f)},80);return;
 }
 cv.dataset.fxAnimated='';
 const busy=document.documentElement.classList.contains('nav-swiping')||document.documentElement.classList.contains('nav-swipe-commit')||(mobileFX&&t<scrollingUntil);
 const effect=getPreferences().effects;const interval=busy||effect==='low'||activeQuality()==='performance'||soft?40:document.querySelector('.face-zoom-open')?50:effect==='normal'||mobileFX?25:16;
 if(lastDraw&&t-lastDraw<interval-2){fxFrame=requestAnimationFrame(f);return}lastDraw=t;
 clock+=last?Math.min(120,t-last)*(soft?.65:1):0;last=t;bolts=bolts.filter(b=>clock-b.t0<b.life);
 measureReading(t);reading+=(readingTarget-reading)*.12;
 const limit=wide?DESKTOP_CAPS[mode]:p.max;
 const max=soft||effect==='low'?1:effect==='normal'?Math.min(2,limit):wide?limit:mobileFX?Math.min(3,limit):limit;
 // Se não houver nenhum elemento, não aguardar outro intervalo sorteado.
 // Com a tela ocupada, o prazo fica vencido até existir espaço; jamais forçar colisão.
 if(((!wide&&!bolts.length)||t>=next)&&bolts.length<max){
  let bolt=null;for(let attempt=0;attempt<18&&!bolt;attempt++)bolt=mk(mode);
  // Em uma tela estreita/vazia, tentar uma trajetória menor sem alterar o estilo.
  if(!bolt&&(!bolts.length||wide))for(let attempt=0;attempt<12&&!bolt;attempt++)bolt=mk(mode,true);
  if(bolt){bolts.push(bolt);next=t+backgroundCadenceMs(mode,{mobile,soft});
   // Desktop: um segundo raio nasce na borda oposta, no mesmo quadro.
   // Mantém os limites de efeitos e a proteção contra colisões.
   if(wide&&!soft&&bolts.length<max){
    const opposite=(bolt.side+2)%4;let pair=null;
    for(let attempt=0;attempt<12&&!pair;attempt++)pair=mk(mode,attempt>=6,opposite);
    if(pair)bolts.push(pair);
   }
  }
  else if(bolts.length)next=t+80; // Reavaliar espaço, sem sortear uma nova espera.
 }
 x.clearRect(0,0,W,H);x.globalAlpha=reading*(soft?.42:effect==='low'?.45:effect==='normal'?.75:1);for(const b of bolts)draw(b);x.globalAlpha=1;fxFrame=requestAnimationFrame(f);
}
if(mobileFX)listen(window,'scroll',()=>{scrollingUntil=performance.now()+150},{passive:true});
function fxVisibility(){last=0;lastDraw=0;if(document.hidden||!ambientMotion()){clearTimeout(fxTimer);cancelAnimationFrame(fxFrame);fxFrame=0;clearFX();fxTab=-1}else{next=0;wakeFX(0)}}
// Atributos dos corpos são alterados pelo React e pelo renderizador; ler apenas quando necessário.
let activeProfile=modeNow();const profileObserver=new MutationObserver(()=>{const mode=modeNow();if(mode!==activeProfile){activeProfile=mode;if(!mode||profiles[mode].flame!==profiles[fxTab]?.flame)clearFX();wakeFX(0)}});
profileObserver.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['data-st','data-state','data-presented','data-modular-ready','data-t']});
listen(document,INTERACTION_EVENT,e=>{if(e.detail){clearTimeout(fxTimer);cancelAnimationFrame(fxFrame);fxFrame=0;last=0;lastDraw=0;}else wakeFX(0);});
listen(document,SETTINGS_EVENT,()=>{const d=Math.min(devicePixelRatio||1,mobileFX||activeQuality()==='performance'?1:1.5);if(cv.width!==Math.round(W*d)||cv.height!==Math.round(H*d))rs();fxVisibility()});listen(document,'visibilitychange',fxVisibility);listen(reduced,'change',fxVisibility);listen(desktopMotion,'change',fxVisibility);listen(document,'fearness:tab',()=>{last=0;wakeFX(0)});wakeFX(0);
return ()=>{profileObserver.disconnect();ac.abort();clearTimeout(rsT);clearTimeout(fxTimer);cancelAnimationFrame(fxFrame);cv.remove();};
}
