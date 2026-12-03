import {makeCoatControl} from './vestimenta-controle.mjs';
import {routeTarget} from '../site-state.mjs';
import {createSync} from '../sincronizacao.mjs';
import {makeScheduler,qualitySize} from './desempenho-fase10.mjs';
import {makeEngine,motionProfile,same} from './motor-fase9.mjs';
import {GROUPS,PRESETS,makeModel,makeClocks,packDisplacement} from './modulacao.mjs';
import {STABLE_STATES,stateNames,stableControls,presetForState,deriveStateMix,deriveRuptureParts,nearestStableStateName,buildTransition,cloneControls,ruptureReady} from './coreografia-fase8.mjs';
'use strict';

const smooth=t=>t*t*(3-2*t);
const lerp=(a,b,t)=>a+(b-a)*t;
const PROPS=['seal','iris','over','mask','marks','rupReserve','rupOver'];
const lerpControls=(a,b,t)=>Object.fromEntries(PROPS.map(k=>[k,lerp(a[k]||0,b[k]||0,t)]));

(async()=>{
  const $=id=>document.getElementById(id);
  const v=$('source'),canvas=$('out'),status=$('status');
  try{
    const fetchOk=async p=>{const r=await fetch(p);if(!r.ok)throw Error('Arquivo indisponível: '+p);return r;};
    const bytes=async p=>{let a=new Uint8Array(await (await fetchOk(p)).arrayBuffer());if(a[0]===31&&a[1]===139)a=new Uint8Array(await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());return a.buffer;};
    const image=src=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error('Elemento ausente: '+src));im.src=src;});

    const json=p=>fetchOk(p).then(r=>r.json());
    const [meta,rb,ob,cb,motionMeta,bb,rr,tb,armImage,irisImage,overImage,overMeta,rupMeta,shadowMeta]=await Promise.all([
      json('dados/manifesto.json'),bytes('dados/rotulos-rle.u16.gz'),bytes('dados/offsets.u32'),bytes('dados/centros.json.gz'),
      json('dados/modulacao.json'),bytes('dados/modulacao-respiracao.f32'),bytes('dados/modulacao-residuos.f32.gz'),bytes('dados/malha-corporal.i16.gz'),
      image('elementos/bracos-sem-selo.png'),image('elementos/rupture-atlas.png'),image('elementos/sobrecarga-atlas.png'),
      json('dados/sobrecarga.json'),json('dados/rupture.json'),json('dados/sombra-fase10.json')
    ]);
    const {maskWidth:w,maskHeight:h,frames,fps,labels,colorsRGB}=meta;
    const runs=new Uint16Array(rb),offsets=new Uint32Array(ob),centers=JSON.parse(new TextDecoder().decode(cb));
    if(offsets.length!==frames+1||offsets[frames]!==runs.length||centers.length!==frames)throw Error('Dados incompletos');
    const motion=makeModel(motionMeta,new Float32Array(bb),new Float32Array(rr)),clocks=makeClocks(frames,fps);
    const [wardrobeImage,wardrobeStaticBuffer,wardrobeMotionBuffer,wardrobeSignalBuffer]=await Promise.all([
      image('elementos/vestimenta-v9.png'),bytes('dados/vestimenta-v9-estatico.rgba'),bytes('dados/vestimenta-v9-movimento.rgba.gz'),bytes('dados/vestimenta-v9-respiracao.f32')]);
    const wardrobeStatic=new Uint8Array(wardrobeStaticBuffer),wardrobeMotion=new Uint8Array(wardrobeMotionBuffer),wardrobeSignal=new Float32Array(wardrobeSignalBuffer),wardrobeStride=61*109*4;
    if(wardrobeStatic.length!==3*wardrobeStride||wardrobeMotion.length!==frames*wardrobeStride||wardrobeSignal.length!==frames)throw Error('Dados da vestimenta incompletos');
    const coat=makeCoatControl();
    const rigidFace=new Float32Array(await bytes('dados/ancoragem-facial.f32'));
    if(rigidFace.length!==frames*2||!rigidFace.every(Number.isFinite))throw Error('Ancoragem facial incompleta');
    const rigidCells=[];for(let y=0;y<motion.gh;y++)for(let x=0;x<motion.gw;x++){const px=x*(w-1)/(motion.gw-1),py=y*(h-1)/(motion.gh-1);if(px>=237&&px<=286&&py>=130&&py<=165)rigidCells.push(2*(y*motion.gw+x));}
    const rigidDelta=new Float32Array(2);
    const shift=new Float32Array(motion.k),packed=new Uint8Array(motion.k*2);
    const track=new Int16Array(tb);if(track.length!==frames*motion.k)throw Error('Malha incompleta');
    const refFlow=new Float32Array(motion.k),refPacked=new Uint8Array(motion.k*2);
    if(shadowMeta.resolution.join(',')!=='1440,2560'||shadowMeta.atlasSize.join(',')!==overMeta.size.join(','))throw Error('Máscara de sombra incompatível');
    const reserveFX=rupMeta.reserveFlames;
    if(!reserveFX||reserveFX.frames!==overMeta.frames||reserveFX.fps!==overMeta.fps)throw Error('Dados das chamas da Rupture incompatíveis');
    if(irisImage.width!==2880||irisImage.height!==2560)throw Error('Atlas da Rupture incompatível');
    if(overImage.width!==overMeta.size[0]||overImage.height!==overMeta.size[1])throw Error('Atlas incompatível');

    // UI state
    const engine=makeEngine();
    let embedConfig={target:"normal",visible:false,motion:true,mobile:false,face:"hidden",coat:true},desired="normal",configured=false;
    const shared=window.fearnessSync=createSync();
    window.dispatchEvent(new Event("fearness-sync-ready"));
    let currentStateName=engine.state,currentControls=engine.controls,transition=null;
    function refreshEngine(){currentStateName=engine.state;currentControls=engine.controls;transition=engine.route;shared.state(currentStateName,engine.active,currentControls);}
    let lastMedia=-1,current=-1,ready=false,drag=false,lastT=null,flamePhase=0;
    let paletteDirty=true,videoSize="",motionDirty=true,lastUI=-Infinity,draws=0,uploads=0,uiDirty=true,lastVideoProgress=performance.now(),lastVideoCallback=-Infinity,playPending=false,stallAttempts=0;

    const checks=labels.map((n,i)=>{
      const l=document.createElement('label'),c=document.createElement('input');
      c.type='checkbox';c.checked=true;
      const sw=document.createElement('span');
      sw.style.cssText=`width:11px;height:11px;background:rgb(${colorsRGB[i].join(',')});border-radius:3px`;
      l.append(c,sw,document.createTextNode(n.replaceAll('-',' ')));
      $('layers').append(l);
      const op=document.createElement('option');op.value=i;op.textContent=n.replaceAll('-',' ');$('pick').append(op);
      return c;
    });
    $('pick').value=15;

    function formatState(name){return (STABLE_STATES[name]||STABLE_STATES.normal).label;}
    function syncStateButtons(){
      document.querySelectorAll('[data-state]').forEach(el=>{el.setAttribute('aria-pressed',String(el.dataset.state===currentStateName&&!transition&&same(currentControls,stableControls(currentStateName))));if(el.dataset.state==='rupture-sobrecarga'){el.disabled=!ruptureReady(currentControls);el.title=el.disabled?'Ative a Rupture primeiro':'';}});
      $('current-state').textContent=transition?`Em transformação → ${formatState(transition.target)}`:same(currentControls,stableControls(currentStateName))?formatState(currentStateName):'Composição intermediária';
    }
    function syncMixUI(){
      $('seal-mix').value=currentControls.seal.toFixed(3);
      $('iris-mix').value=currentControls.iris.toFixed(3);
      $('over-mix').value=currentControls.over.toFixed(3);
      $('rupture-mask-mix').value=currentControls.mask.toFixed(3);
      $('rupture-marks-mix').value=currentControls.marks.toFixed(3);
      $('rupture-reserve-mix').value=currentControls.rupReserve.toFixed(3);
      $('rupture-over-mix').value=currentControls.rupOver.toFixed(3);
      $('cancel-transition').disabled=!transition;
      const route=transition?`${transition.reverse?'Reversão · ':''}${transition.label} · etapa ${transition.index+1}/${transition.count} · ${Math.round(transition.progress*100)}%`:'Sem transição automática';
      $('transition-info').textContent=route;
    }
    function stateSummary(){
      const mix=deriveStateMix(currentControls),parts=deriveRuptureParts(currentControls);
      return `Selos: ${Math.round(mix[0]*100)}% · Reserva: ${Math.round(mix[1]*100)}% · Sobrecarga: ${Math.round(mix[2]*100)}% · Máscara: ${Math.round(parts[0]*100)}% · Marcas: ${Math.round(parts[1]*100)}% · Rupture Reserva: ${Math.round(parts[2]*100)}% · Rupture Sobrecarga: ${Math.round(parts[3]*100)}%`;
    }
    function setPreset(name){(PRESETS[name]||PRESETS.normal).forEach(([r,a],i)=>setGroup(i,r,a));}
    function applyMotion(updateUI=true){motionProfile(currentControls).forEach(([r,a],i)=>setGroup(i,r,a,updateUI));}
    function cancelTransition(){engine.cancel();refreshEngine();syncStateButtons();syncMixUI();render();}
    function requestDesired(){
      // O estado React é a autoridade: se a máscara ainda não está formada, a
      // rota desktop para Rupture Sobrecarga obrigatoriamente passa por Rupture.
      const intermediate=routeTarget(desired,ruptureReady(engine.controls));
      startTransition(intermediate);
    }
    function startTransition(targetName){
      const result=engine.request(targetName);if(result.blocked)return;
      refreshEngine();applyMotion();syncStateButtons();syncMixUI();if(ready)render();
    }

    // WebGL setup
    const gl=canvas.getContext('webgl',{premultipliedAlpha:false,alpha:false});
    if(!gl)throw Error('WebGL indisponível');
    const shader=(type,src)=>{const o=gl.createShader(type);gl.shaderSource(o,src);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o;};
    const p=gl.createProgram();
    gl.attachShader(p,shader(gl.VERTEX_SHADER,`attribute vec2 pos;attribute vec2 anatomyUV;varying vec2 uv;varying vec2 screenUV;void main(){gl_Position=vec4(pos,0.,1.);uv=anatomyUV;screenUV=vec2((pos.x+1.)*.5,(1.-pos.y)*.5);}`));
    gl.attachShader(p,shader(gl.FRAGMENT_SHADER,`precision highp float;varying vec2 uv;varying vec2 screenUV;
      uniform sampler2D video,mask,palette,displacement,tracking,armPatch,irisPatch,overloadAtlas;
      uniform float highlight,flameFrame,reserveMaskOffset,refinedShadow,coatProgress,wardrobeBreath,wardrobeDelta,wardrobeEnabled;
      uniform vec2 grid,analysis,atlasSize,reserveFlameScale,faceBack,faceMotion;
      uniform vec4 stateMix,globeCenters,reserveTargetCenters,reserveDonorCenters,ruptureParts;
      uniform vec3 flameColorGrade,reserveCore;
      float shadowAt(vec2 px,vec2 rp){
        if(refinedShadow<.5)return texture2D(overloadAtlas,(vec2(3456.,0.)+rp+.5)/atlasSize).r;
        if(px.x>=570.&&px.x<830.&&px.y>=235.&&px.y<675.)return texture2D(overloadAtlas,(px-vec2(570.,235.)+vec2(3458.,962.))/atlasSize).r;
        if(px.x>=195.&&px.x<425.&&px.y>=1310.&&px.y<1570.)return texture2D(overloadAtlas,(px-vec2(195.,1310.)+vec2(3458.,1406.))/atlasSize).r;
        if(px.x>=980.&&px.x<1210.&&px.y>=1310.&&px.y<1570.)return texture2D(overloadAtlas,(px-vec2(980.,1310.)+vec2(3458.,1670.))/atlasSize).r;
        return 0.;
      }
      float regionAt(vec2 s){return floor(texture2D(mask,s).r*255.+.5);}
      vec3 flameAt(vec2 q,float j){vec2 tile=vec2(mod(j,12.),floor(j/12.))*vec2(288.,144.);return texture2D(overloadAtlas,(tile+clamp(q,vec2(.5),vec2(287.5,143.5)))/atlasSize).rgb;}
      vec3 reserveFlame(vec2 px){bool left=px.x<697.;vec2 center=left?reserveTargetCenters.xy:reserveTargetCenters.zw;vec2 donor=left?reserveDonorCenters.xy:reserveDonorCenters.zw;
        vec2 q=(px-center)/reserveFlameScale+donor;
        if(q.y<.5||q.y>143.5||(left?(q.x<.5||q.x>140.):(q.x<148.||q.x>287.5)))return vec3(0.);
        float j=floor(flameFrame);vec3 f=mix(flameAt(q,j),flameAt(q,mod(j+1.,180.)),fract(flameFrame));
        float lum=max(max(f.r,f.g),f.b);float violet=max(f.b-max(f.r,f.g),0.);float neutral=min(min(f.r,f.g),f.b);
        float intensity=pow(clamp((lum-.035)/.965,0.,1.),.88)*max(smoothstep(.015,.12,violet),smoothstep(.18,.60,neutral));
        return reserveCore*intensity;
      }
      float ruptureMaskReveal(vec2 px,float progress){
        vec2 e1=vec2(635.,317.),e2=vec2(758.,317.);
        float d=min(distance(px,e1),distance(px,e2));
        if(progress<=0.)return 0.;if(progress>=1.)return 1.;
        float radius=mix(4.,327.,progress);
        return 1.-smoothstep(radius-5.,radius+5.,d);
      }
      float ruptureMarkReveal(vec2 px,float progress){
        if(progress<=0.)return 0.;if(progress>=1.)return 1.;
        // Actual nontransparent marks in reference atlas: hands/forearms y912–1521,
        // chest y510–639, neck y383–509. A feathered travelling front, not a full-layer fade.
        float order=px.y>850.?mix(.04,.56,clamp((1521.-px.y)/609.,0.,1.)):
          (px.y>=510.?mix(.60,.77,clamp((639.-px.y)/129.,0.,1.)):
           mix(.79,.95,clamp((509.-px.y)/126.,0.,1.)));
        return smoothstep(order-.035,order+.035,progress);
      }
      float morphProgress(float p){return smoothstep(.34,.88,p);}
      float globeWeight(float p){return smoothstep(.08,.31,p)*(1.-smoothstep(.52,.98,p));}
      float eyeWeight(float p){return smoothstep(.30,.91,p);}
      vec3 globeMorph(vec2 px,vec2 a,vec2 b,float p,vec2 startSize,vec2 endSize){
        float m=morphProgress(p);vec2 size=mix(startSize,endSize,m);
        vec2 l=(px-a)/size,r=(px-b)/size;
        float d=min(dot(l,l),dot(r,r));
        return (vec3(.38,.06,1.)*exp(-d*.85)+vec3(.93,.91,1.)*exp(-d*4.))*globeWeight(p);
      }

      // The atlas shares the palette texture unit, keeping WebGL1's eight-unit limit.
      vec4 layer(float k,vec2 q){
        vec2 o=vec2(mod(k,3.)*724.+2.,floor(k/3.)*1284.+2.);
        if(any(lessThan(q,vec2(0.)))||any(greaterThan(q,vec2(539.,959.))))return vec4(0.);
        return texture2D(palette,(o+q*vec2(719./539.,1279./959.)+.5)/vec2(2560.,2600.));
      }
      vec2 mapWardrobe(float k,vec2 q){
        vec2 uvw=clamp(q/vec2(539.,959.),0.,1.);
        vec4 z=texture2D(palette,(vec2(2200.,k*110.)+uvw*vec2(60.,108.)+.5)/vec2(2560.,2600.))*255.;
        return (vec2(z.r*256.+z.g,z.b*256.+z.a)-32768.)/256.;
      }
      vec3 onto(vec3 back,vec4 a){return mix(back,a.rgb,a.a);}
      vec4 premul(vec4 a){return vec4(a.rgb*a.a,a.a);}
      vec4 overLayer(vec4 a,vec4 b){return b+a*(1.-b.a);}
      float warmSkin(vec3 rgb){return smoothstep(.025,.09,rgb.r-rgb.g)*smoothstep(.035,.12,rgb.r-rgb.b);}
      float armShade(vec3 rgb){return smoothstep(2./255.,10./255.,rgb.r-rgb.g)*smoothstep(6./255.,21./255.,rgb.r-rgb.b);}
      float coatRegion(float k,vec2 q){return ((k>=1.&&k<=2.)||(k>=5.&&k<=10.))?1.:((k>=18.&&q.y<397.)?1.-stateMix.x:0.);}
      vec3 wardrobeComposite(vec3 old,vec2 sampleUV){
        vec2 q=screenUV*vec2(539.,959.);
        // Same source frame/phase for both outfits. Independent cloth field; no coat flow in pants or shirt.
        vec2 fld=mapWardrobe(0.,q);
        vec4 shirt=layer(2.,q+wardrobeBreath*fld);
        vec4 pants=layer(1.,q),boots=layer(0.,q);
        vec2 deltaCoef=q.x<263.?vec2(1.4961458,2.0377591):vec2(-1.6951724,2.0267987);
        vec2 armShift=mapWardrobe(3.,q)+wardrobeDelta*deltaCoef;
        // Enforce rigid hand translations, including interpolation between grid cells.
        vec2 wristAnchor=vec2(q.x<263.?116.:409.,535.);
        armShift=mix(armShift,mapWardrobe(3.,wristAnchor)+wardrobeDelta*deltaCoef,smoothstep(464.,502.,q.y));
        armShift=mix(armShift,wardrobeBreath*fld,1.-smoothstep(386.,410.,q.y));
        vec2 aq=q+armShift;
        vec4 sealed=layer(4.,aq),bare=layer(5.,aq);
        vec2 ap=(aq+mapWardrobe(1.,aq))*vec2(1440./539.,2560./959.);
        vec4 mark=texture2D(irisPatch,ap/vec2(2880.,2560.));
        float mw=ruptureMarkReveal(ap,ruptureParts.y);
        bare.rgb=mix(bare.rgb,mix(bare.rgb*.085,mark.rgb,mark.a),mw);
        sealed.rgb*=1.-.965*smoothstep(0.,.55,stateMix.z)*armShade(sealed.rgb);
        bare.rgb*=1.-.965*smoothstep(0.,.55,stateMix.z)*armShade(bare.rgb);
        vec4 arm=mix(premul(sealed),premul(bare),stateMix.x);
        vec3 plain=vec3(1.);
        if(coatProgress>0.){plain=onto(onto(plain,boots),pants);plain=arm.rgb+plain*(1.-arm.a);plain=onto(plain,shirt);}
        vec3 body=plain;
        if(coatProgress<1.){
        // Original tracked garment only. Head, hands, seals and boots are shared.
        vec2 eps=1./analysis;
        float ca=coatRegion(regionAt(sampleUV),q);
        float cov=(ca*4.+coatRegion(regionAt(sampleUV+vec2(eps.x,0.)),q)+coatRegion(regionAt(sampleUV-vec2(eps.x,0.)),q)+coatRegion(regionAt(sampleUV+vec2(0.,eps.y)),q)+coatRegion(regionAt(sampleUV-vec2(0.,eps.y)),q))/8.;
        // Reconstruct only the narrow garment margin formerly occluded by the original hands/boots.
        float r0=regionAt(sampleUV);
        if(coatProgress<1.&&q.y>475.&&max(arm.a,boots.a)<.99&&((r0>=3.&&r0<=4.)||(r0>=11.&&r0<=12.)||r0>=18.)){
          float found=0.;vec3 restored=old;
          for(int j=1;j<=6;j++){
            if(found>.5)break;
            float radius=float(j)*2.;
            for(int k=0;k<8;k++){
              float angle=float(k)*.78539816;
              vec2 pos=sampleUV+vec2(cos(angle),sin(angle))*radius*eps;
              if(coatRegion(regionAt(pos),q)>.99){restored=texture2D(video,pos).rgb;found=1.;break;}
            }
          }
          old=mix(old,restored,found);cov=max(cov,found);
        }
        vec3 coated=mix(vec3(1.),old,cov);coated=arm.rgb+coated*(1.-arm.a);
        coated=mix(coated,old,cov*(1.-smoothstep(380.,403.,q.y)));
        body=mix(onto(coated,boots),plain,coatProgress);
        }
        if(q.y<260.&&q.x>150.&&q.x<380.){
          vec2 hq=q+mapWardrobe(3.,q)+wardrobeDelta*vec2(.0009002,1.370295);
          vec2 fp=(hq+mapWardrobe(2.,hq))*vec2(1440./539.,2560./959.);
          vec4 head=layer(3.,hq);float skin=warmSkin(head.rgb);
          vec4 eye=texture2D(irisPatch,(fp+vec2(1440.,1800.))/vec2(2880.,2560.));
          if(hq.y>=100.&&hq.y<=140.)head.rgb=mix(head.rgb,eye.rgb,eye.a*stateMix.y*(1.-ruptureParts.x));
          vec4 neck=texture2D(irisPatch,fp/vec2(2880.,2560.));
          head.rgb=mix(head.rgb,neck.rgb,neck.a*skin*head.a*smoothstep(153.,163.,hq.y)*ruptureMarkReveal(fp,ruptureParts.y));
          head.rgb*=1.-.965*smoothstep(0.,.55,stateMix.z)*skin;
          head=premul(head);
          float op=stateMix.z;vec2 e=fp*vec2(539./1440.,959./2560.);
          if(op>0.&&ruptureParts.x<1.){
            vec3 glow=globeMorph(e,globeCenters.xy,globeCenters.zw,op,vec2(10.,8.),vec2(13.,3.2));
            vec2 fq=(e-vec2(260.61,117.345))*(8./3.)+vec2(144.,96.);
            if(all(greaterThanEqual(fq,vec2(0.)))&&all(lessThan(fq,vec2(288.,144.)))){float j=floor(flameFrame);vec3 f=mix(flameAt(fq,j),flameAt(fq,mod(j+1.,180.)),fract(flameFrame));float ch=max(f.b-f.g,0.);f=clamp(f+ch*vec3(-flameColorGrade.x,-flameColorGrade.y,flameColorGrade.z*(1.-f.b)),0.,1.);glow=1.-(1.-clamp(glow,0.,1.))*(1.-f*eyeWeight(op));}
            head.rgb+=(vec3(head.a)-head.rgb)*clamp(glow,0.,1.)*(1.-ruptureParts.x);
          }
          if(ruptureParts.x>0.){
            vec4 bone=texture2D(irisPatch,(fp+vec2(1440.,0.))/vec2(2880.,2560.));
            head=overLayer(head,premul(bone)*ruptureMaskReveal(fp,ruptureParts.x));
            if(fp.x>=575.&&fp.x<820.&&fp.y>=245.&&fp.y<365.){
              float rsv=ruptureParts.z*(1.-ruptureParts.w);
              vec4 r=texture2D(irisPatch,(fp+vec2(1440.,755.))/vec2(2880.,2560.));head=overLayer(head,premul(r)*rsv);
              float socket=texture2D(irisPatch,(fp+vec2(1440.,reserveMaskOffset))/vec2(2880.,2560.)).a;
              head.rgb=mix(head.rgb,reserveFlame(fp)*head.a,socket*rsv);
              vec4 o=texture2D(irisPatch,(fp+vec2(1440.,1155.))/vec2(2880.,2560.));head=overLayer(head,premul(o)*eyeWeight(ruptureParts.w));
            }
            vec3 rg=globeMorph(fp,reserveTargetCenters.xy,reserveTargetCenters.zw,ruptureParts.w,vec2(26.,21.),vec2(34.,8.5));head.rgb+=(vec3(head.a)-head.rgb)*clamp(rg,0.,1.);
          }
          body=head.rgb+body*(1.-head.a);
        }
        return body;
      }
      void main(){
        if(wardrobeEnabled>.5&&coatProgress>=1.){gl_FragColor=vec4(wardrobeComposite(vec3(1.),vec2(0.)),1.);return;}
        vec4 d=texture2D(displacement,(uv*(grid-1.)+.5)/grid)*255.;
        vec2 off=(vec2(d.r*256.+d.g,d.b*256.+d.a)-32768.)/256.;
        vec2 sampleUV=clamp(uv+off/(analysis-1.),0.,1.);
        vec3 c=texture2D(video,sampleUV).rgb;
        // Selective highlight roll-off: original video pixels, no texture replacement.
        // Fade at approximate tracked-label boundaries; keep shadows and midtones.
        float sr=regionAt(sampleUV);
        if(sr==18.||sr==19.){
          vec2 e=1./analysis;
          float coverage=1.;
          float l=regionAt(sampleUV-vec2(2.*e.x,0.));
          float r=regionAt(sampleUV+vec2(2.*e.x,0.));
          float t=regionAt(sampleUV-vec2(0.,2.*e.y));
          float b=regionAt(sampleUV+vec2(0.,2.*e.y));
          coverage+=((l==18.||l==19.)?1.:0.)+((r==18.||r==19.)?1.:0.)+((t==18.||t==19.)?1.:0.)+((b==18.||b==19.)?1.:0.);
          float edge=smoothstep(.2,1.,coverage/5.);
          float warm=max(smoothstep(6./255.,15./255.,c.r-c.g),smoothstep(14./255.,33./255.,c.r-c.b));
          float lum=dot(c,vec3(.2126,.7152,.0722));
          float strength=.48*smoothstep(22./255.,65./255.,lum)*(1.-smoothstep(120./255.,170./255.,lum))*(1.-warm)*edge;
          float target=lum-strength*max(lum-22./255.,0.);
          c*=target/max(lum,.000001);
        }
        // Face and mask use the same rigid reference, independent of optical-flow deformation of individual features.
        vec2 faceUV=clamp(uv+(faceMotion+faceBack)/(analysis-1.),0.,1.);
        vec2 facePx=faceUV*vec2(1440.,2560.);
        if(facePx.x>=570.&&facePx.x<840.&&facePx.y>=255.&&facePx.y<495.){
          vec4 fixedFace=texture2D(irisPatch,(facePx-vec2(570.,255.)+vec2(2000.,2210.))/vec2(2880.,2560.));
          float hairGuard=facePx.y<330.?smoothstep(.015,.16,max(c.r,max(c.g,c.b))):1.;
          c=mix(c,fixedFace.rgb,fixedFace.a*hairGuard);
        }
        bool effects=any(greaterThan(stateMix,vec4(0.)))||any(greaterThan(ruptureParts,vec4(0.)));
        if(effects){
        vec4 f=texture2D(tracking,(sampleUV*(grid-1.)+.5)/grid)*255.;
        vec2 back=(vec2(f.r*256.+f.g,f.b*256.+f.a)-32768.)/256.;
        vec2 refUV=clamp(sampleUV+back/(analysis-1.),0.,1.);
        vec2 px=refUV*vec2(1440.,2560.);
        float rup=max(max(ruptureParts.x,ruptureParts.y),max(ruptureParts.z,ruptureParts.w));
        if(stateMix.x>0.){vec4 arm=texture2D(armPatch,refUV);c=mix(c,arm.rgb,arm.a*stateMix.x);}
        if(stateMix.y>0.&&ruptureParts.x<1.&&facePx.y<400.){vec4 eye=texture2D(irisPatch,(facePx+vec2(1440.,1800.))/vec2(2880.,2560.));c=mix(c,eye.rgb,eye.a*stateMix.y);}
        if(ruptureParts.y>0.){vec4 mark=texture2D(irisPatch,px/vec2(2880.,2560.));float markMix=ruptureMarkReveal(px,ruptureParts.y);c=mix(c,mark.rgb,mark.a*markMix);}
        if(stateMix.z>0.){
          float p=stateMix.z;vec2 rp=refUV*(analysis-1.);float shade=smoothstep(0.,.55,p);
          float matte=shadowAt(px,rp);
          bool skinArea=(rp.x>222.&&rp.x<301.&&rp.y>96.&&rp.y<245.)||(rp.x>80.&&rp.x<150.&&rp.y>500.&&rp.y<580.)||(rp.x>375.&&rp.x<445.&&rp.y>500.&&rp.y<580.);
          float warm=skinArea?smoothstep(2./255.,10./255.,c.r-c.g)*smoothstep(6./255.,21./255.,c.r-c.b):0.;
          float skin=max(matte,warm);c=mix(c,c*.035,skin*shade);
          float flames=eyeWeight(p);
          vec2 eyeRP=faceUV*(analysis-1.);
          vec3 glow=globeMorph(eyeRP,globeCenters.xy,globeCenters.zw,p,vec2(10.,8.),vec2(13.,3.2));
          vec2 fq=(eyeRP-vec2(260.61,117.345))*(8./3.)/mix(.65,1.,flames)+vec2(144.,96.);
          if(fq.x>=0.&&fq.x<288.&&fq.y>=0.&&fq.y<144.){float j=floor(flameFrame);vec3 ff=mix(flameAt(fq,j),flameAt(fq,mod(j+1.,180.)),fract(flameFrame));float chroma=max(ff.b-ff.g,0.);ff=clamp(ff+chroma*vec3(-flameColorGrade.x,-flameColorGrade.y,flameColorGrade.z*(1.-ff.b)),0.,1.);glow=1.-(1.-clamp(glow,0.,1.))*(1.-ff*flames);}
          c=1.-(1.-c)*(1.-clamp(glow*(1.-rup),0.,1.));
        }
        if(rup>0.&&facePx.y<500.){
          vec4 bone=texture2D(irisPatch,(facePx+vec2(1440.,0.))/vec2(2880.,2560.));
          float boneMix=ruptureMaskReveal(facePx,ruptureParts.x);
          c=mix(c,bone.rgb,bone.a*boneMix);
          if(facePx.x>=575.&&facePx.x<820.&&facePx.y>=245.&&facePx.y<365.){
            vec4 reserve=texture2D(irisPatch,(facePx+vec2(1440.,755.))/vec2(2880.,2560.));
            vec4 over=texture2D(irisPatch,(facePx+vec2(1440.,1155.))/vec2(2880.,2560.));
            float reserveMix=ruptureParts.z*(1.-ruptureParts.w);
            c=mix(c,reserve.rgb,reserve.a*reserveMix);
            if(reserveMix>0.){float socket=texture2D(irisPatch,(facePx+vec2(1440.,reserveMaskOffset))/vec2(2880.,2560.)).a;if(socket>0.)c=mix(c,reserveFlame(facePx),socket*reserveMix);}
            float op=ruptureParts.w;
            c=mix(c,over.rgb,over.a*eyeWeight(op));
          }
          if(ruptureParts.w>0.){
            // Same globe-to-eye morph in mask reference coordinates, centred on its sockets.
            vec3 rg=globeMorph(facePx,reserveTargetCenters.xy,reserveTargetCenters.zw,ruptureParts.w,vec2(26.,21.),vec2(34.,8.5));
            c=1.-(1.-c)*(1.-clamp(rg,0.,1.));
          }
        }
        }
        float region=regionAt(sampleUV);
        vec4 entry=texture2D(palette,(vec2(2400.+region,0.)+.5)/vec2(2560.,2600.));
        if(highlight>.5&&region>.5)c=mix(c,entry.rgb,.40);
        gl_FragColor=vec4(wardrobeEnabled>.5?wardrobeComposite(c,sampleUV):mix(vec3(.92),c,entry.a),1.);
      }`));
    gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));gl.useProgram(p);

    // Independent, constant anatomy UV mesh. Original reference/tracking/animation coordinates remain intact.
    const anatomyW=61,anatomyH=109;
    const anatomyVertices=new Float32Array(await bytes('dados/anatomia-uv.f32'));
    if(anatomyVertices.length!==anatomyW*anatomyH*4||!anatomyVertices.every(Number.isFinite))throw Error('Malha anatômica incompatível');
    const anatomyIndices=new Uint16Array((anatomyW-1)*(anatomyH-1)*6);
    let kAnatomy=0;for(let y=0;y<anatomyH-1;y++)for(let x=0;x<anatomyW-1;x++){const a=y*anatomyW+x,b=a+1,c=a+anatomyW,d=c+1;anatomyIndices.set([a,c,b,b,c,d],kAnatomy);kAnatomy+=6;}
    const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,anatomyVertices,gl.STATIC_DRAW);
    const loc=gl.getAttribLocation(p,'pos'),anatomyLoc=gl.getAttribLocation(p,'anatomyUV');
    gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,16,0);
    gl.enableVertexAttribArray(anatomyLoc);gl.vertexAttribPointer(anatomyLoc,2,gl.FLOAT,false,16,8);
    const anatomyIBO=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,anatomyIBO);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,anatomyIndices,gl.STATIC_DRAW);
    function tex(unit,fmt,ww,hh,filter){const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);for(const n of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,n,filter);for(const n of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,n,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,fmt,ww,hh,0,fmt,gl.UNSIGNED_BYTE,null);return t;}
    gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
    const vt=tex(0,gl.RGBA,1,1,gl.LINEAR),mt=tex(1,gl.LUMINANCE,w,h,gl.NEAREST),pt=tex(2,gl.RGBA,2560,2600,gl.LINEAR),dtTex=tex(3,gl.RGBA,motion.gw,motion.gh,gl.LINEAR),tr=tex(4,gl.RGBA,motion.gw,motion.gh,gl.LINEAR),at=tex(5,gl.RGBA,1,1,gl.LINEAR),et=tex(6,gl.RGBA,1,1,gl.LINEAR),ot=tex(7,gl.RGBA,1,1,gl.LINEAR);
    if(gl.getParameter(gl.MAX_TEXTURE_SIZE)<Math.max(...overMeta.size))throw Error('GPU não comporta o atlas de Sobrecarga');
    for(const [unit,t,img] of [[5,at,armImage],[6,et,irisImage],[7,ot,overImage]]){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);}

    gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,pt);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,wardrobeImage);
    for(let k=0;k<3;k++)gl.texSubImage2D(gl.TEXTURE_2D,0,2200,k*110,61,109,gl.RGBA,gl.UNSIGNED_BYTE,wardrobeStatic.subarray(k*wardrobeStride,(k+1)*wardrobeStride));
    const uniforms=new Map();const u=n=>{if(!uniforms.has(n))uniforms.set(n,gl.getUniformLocation(p,n));return uniforms.get(n);};
    gl.uniform1i(u('video'),0);gl.uniform1i(u('mask'),1);gl.uniform1i(u('palette'),2);gl.uniform1i(u('displacement'),3);gl.uniform1i(u('tracking'),4);gl.uniform1i(u('armPatch'),5);gl.uniform1i(u('irisPatch'),6);gl.uniform1i(u('overloadAtlas'),7);
    gl.uniform2f(u('grid'),motion.gw,motion.gh);gl.uniform2f(u('analysis'),w,h);gl.uniform2f(u('atlasSize'),...overMeta.size);
    gl.uniform4f(u('globeCenters'),...overMeta.globeCenters.flat());gl.uniform3f(u('flameColorGrade'),...overMeta.flameColorGrade);
    gl.uniform1f(u('reserveMaskOffset'),reserveFX.maskOffset);gl.uniform4f(u('reserveTargetCenters'),...reserveFX.targetCenters.flat());gl.uniform4f(u('reserveDonorCenters'),...reserveFX.donorCenters.flat());gl.uniform2f(u('reserveFlameScale'),...reserveFX.scale);gl.uniform3f(u('reserveCore'),...reserveFX.coreRGB.map(x=>x/255));
    const hi=u('highlight'),sm=u('stateMix'),ff=u('flameFrame'),rpU=u('ruptureParts'),shadowU=u('refinedShadow');
    const pixels=new Uint8Array(w*h),palette=new Uint8Array(labels.length*4);

    function info(){if(current<0)return;const [x,y,n]=centers[current][+$('pick').value];$('trackinfo').textContent=`Centro na fonte: ${x.toFixed(1)}, ${y.toFixed(1)} · ${n} pixels da máscara`;}
    function render(){uiDirty=true;scheduler.invalidate();}
    let pendingRaster=null, startupPlayTimer=0;
    function draw(){
      if(!ready)return;
      // Change the framebuffer only immediately before drawing, never in a separate paint.
      if(pendingRaster){const [width,height]=pendingRaster;pendingRaster=null;if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}}
      if(motionDirty){motionDirty=false;
      motion.delta(current,clocks.phases,clocks.amps,shift);packDisplacement(shift,packed);
      rigidDelta.fill(0);for(const k of rigidCells){rigidDelta[0]+=shift[k];rigidDelta[1]+=shift[k+1];}for(let j=0;j<2;j++)rigidDelta[j]/=Math.max(1,rigidCells.length);
      gl.uniform2f(u('faceBack'),rigidFace[2*current],rigidFace[2*current+1]);gl.uniform2f(u('faceMotion'),...rigidDelta);
      gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,dtTex);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,motion.gw,motion.gh,gl.RGBA,gl.UNSIGNED_BYTE,packed);
      }
      if(paletteDirty){paletteDirty=false;colorsRGB.forEach((c,i)=>palette.set([...c,checks[i].checked?255:0],i*4));
      gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,pt);gl.texSubImage2D(gl.TEXTURE_2D,0,2400,0,labels.length,1,gl.RGBA,gl.UNSIGNED_BYTE,palette);
      }
      gl.viewport(0,0,canvas.width,canvas.height);gl.uniform1f(shadowU,$('refined-shadow').checked?1:0);gl.uniform1f(hi,$('overlay').checked?1:0);
      const mix=deriveStateMix(currentControls),parts=deriveRuptureParts(currentControls);
      gl.uniform4f(sm,...mix);gl.uniform4f(rpU,...parts);gl.uniform1f(ff,flamePhase);
      const bp=clocks.phases[0],bi=Math.floor(bp),bt=bp-bi;
      const br=(wardrobeSignal[bi]*(1-bt)+wardrobeSignal[(bi+1)%frames]*bt)*clocks.amps[0];
      gl.uniform1f(u('wardrobeBreath'),br);gl.uniform1f(u('wardrobeDelta'),br-wardrobeSignal[current]);gl.uniform1f(u('coatProgress'),coat.progress);
      gl.uniform1f(u('wardrobeEnabled'),window.siteEmbed?1:0);
      gl.drawElements(gl.TRIANGLES,anatomyIndices.length,gl.UNSIGNED_SHORT,0);draws++;
      if(draws===1){window.fearnessBodyDrawn=true;window.dispatchEvent(new Event("fearness-body-first-draw"));} if(window.siteEmbed)window.siteEmbed.drawn();
      // Desktop: primeiro compor o quadro inicial parado, depois iniciar a reprodução.
      if(draws===1&&window.siteEmbed&&!embedConfig.mobile){clearTimeout(startupPlayTimer);startupPlayTimer=0;requestAnimationFrame(()=>resumeEmbedded());}
    }
    function decode(i){let row=0,prev=0;for(let j=offsets[i];j<offsets[i+1];j++){const v=runs[j],end=v&1023,k=v>>>10;if(end<=prev||end>w||k>=labels.length||row>=h)throw Error('Mapa inválido, quadro '+i);pixels.fill(k,row*w+prev,row*w+end);prev=end;if(end===w){row++;prev=0;}}if(row!==h||prev!==0)throw Error('Mapa incompleto');}
    function update(time,force=false){
      if(v.readyState<2||v.seeking&&!force)return;
      const i=Math.min(frames-1,Math.max(0,Math.round(time*fps)));
      if(i===current&&ready&&!force)return;
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,vt);const size=v.videoWidth+'x'+v.videoHeight;
      if(videoSize!==size){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,v);videoSize=size;}else gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,v);uploads++;
      if(i!==current){
        lastVideoProgress=performance.now();stallAttempts=0;
        for(let j=0;j<motion.k;j++)refFlow[j]=track[i*motion.k+j]/16;
        packDisplacement(refFlow,refPacked);gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,tr);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,motion.gw,motion.gh,gl.RGBA,gl.UNSIGNED_BYTE,refPacked);
        gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,pt);gl.texSubImage2D(gl.TEXTURE_2D,0,2200,330,61,109,gl.RGBA,gl.UNSIGNED_BYTE,wardrobeMotion.subarray(i*wardrobeStride,(i+1)*wardrobeStride));
        decode(i);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,mt);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,w,h,gl.LUMINANCE,gl.UNSIGNED_BYTE,pixels);
        if(current>=0){const d=(i-current+frames)%frames;if(d<frames/2)flamePhase=(flamePhase+d)%overMeta.frames;}
        current=i;clocks.advance(i);motionDirty=true;
        shared.media(i,frames,fps,flamePhase);
      }
      ready=true;uiDirty=true;render();return true;
    }
    const hasRVFC=typeof v.requestVideoFrameCallback==='function';
    function scheduleVideo(){if(hasRVFC)v.requestVideoFrameCallback((_,m)=>{lastVideoCallback=performance.now();lastMedia=m.mediaTime;try{update(m.mediaTime);}catch(e){window.siteEmbed?.fail(e.message);}scheduleVideo();});}
    function flushUI(t,force=false){
      if(!force&&(!uiDirty||t-lastUI<100))return;
      lastUI=t;uiDirty=false;
      if(window.siteEmbed)return; // controles de laboratório ocultos não precisam de atualização contínua
      syncStateButtons();syncMixUI();$('state-info').textContent=stateSummary();
      GROUPS.forEach((g,i)=>{const rate=clocks.targetRates[i],amp=clocks.targetAmps[i];$(g+'-rate').value=rate;$(g+'-amp').value=amp;$(g+'-rate-out').textContent=rate.toFixed(2).replace('.',',')+'×';$(g+'-amp-out').textContent=amp.toFixed(2).replace('.',',')+'×';$(g+'-phase').textContent=`${(clocks.phases[i]/fps).toFixed(2)} s`;});
      if(current>=0){if(!drag)$('seek').value=current;$('frame').textContent=`${current} / ${frames-1}`;info();}
      $('performance-info').textContent=`${canvas.width} × ${canvas.height} · ${draws} composições · ${uploads} quadros enviados à GPU`;
    }
    function tick(t,dirty){
      const dt=lastT===null?0:Math.min((t-lastT)/1000,.1);lastT=t;
      let fresh=false;
      // RVFC pode parar em vídeos ocultos ou durante mudanças de visibilidade. O relógio nativo é a contingência.
      if(!v.paused&&(!hasRVFC||performance.now()-lastVideoCallback>100)&&v.currentTime!==lastMedia){lastMedia=v.currentTime;fresh=!!update(lastMedia);}
      if(embedConfig.visible&&embedConfig.motion&&!document.hidden&&!v.paused&&performance.now()-lastVideoProgress>8000){if(stallAttempts++<2){lastVideoProgress=performance.now();v.pause();resumeEmbedded();}else{window.siteEmbed?.fail('O vídeo-base não avançou após tentativas de recuperação');return false;}}
      const coatChanged=coat.advance(dt);
      const changed=engine.advance(dt);
      if(changed){const wasReady=ruptureReady(currentControls);refreshEngine();applyMotion(false);uiDirty=true;if(wasReady!==ruptureReady(currentControls))syncStateButtons();}
      const motionChanged=clocks.smoothAmps(dt);if(motionChanged)motionDirty=true;
      if(dirty||fresh||changed||motionChanged||coatChanged)draw();
      if(changed&&!engine.active){flushUI(t,true);if(desired!==engine.state&&embedConfig.visible)requestDesired();}else flushUI(t);
      // Preserve time while active, but no perpetual RAF when paused and idle.
      const settling=clocks.amps.some((a,i)=>Math.abs(a-clocks.targetAmps[i])>=.0001);
      const again=coat.active||engine.active||settling||(!v.paused&&embedConfig.visible)||uiDirty;
      if(!again)lastT=null;
      return again;
    }
    const scheduler=makeScheduler({requestFrame:requestAnimationFrame.bind(window),cancelFrame:cancelAnimationFrame.bind(window),onFrame:(t,dirty)=>{try{return tick(t,dirty)}catch(e){window.siteEmbed?.fail(e.message);return false;}}});
    function setGroup(i,r,a,updateUI=true){clocks.set(i,r,a);uiDirty=true;scheduler.wake();if(!updateUI)return;const g=GROUPS[i];$(g+'-rate').value=clocks.targetRates[i];$(g+'-amp').value=clocks.targetAmps[i];$(g+'-rate-out').textContent=clocks.targetRates[i].toFixed(2).replace('.',',')+'×';$(g+'-amp-out').textContent=clocks.targetAmps[i].toFixed(2).replace('.',',')+'×';}

    GROUPS.forEach((g,i)=>{const r=$(g+'-rate'),a=$(g+'-amp');r.oninput=a.oninput=()=>setGroup(i,+r.value,+a.value);});
    document.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>PRESETS[b.dataset.preset].forEach(([r,a],i)=>setGroup(i,r,a)));
    $('sync').onclick=()=>{if(current>=0){clocks.sync(current);shared.syncMotion();motionDirty=true;render();}};
    document.querySelectorAll('[data-state]').forEach(b=>{b.disabled=false;b.onclick=()=>startTransition(b.dataset.state);});

    const manual=()=>{engine.manual(currentControls);refreshEngine();applyMotion();syncStateButtons();syncMixUI();if(ready)render();};
    const bindSlider=(id,key)=>{$(id).disabled=false;$(id).oninput=()=>{currentControls[key]=+$(id).value;manual();};};
    bindSlider('seal-mix','seal');bindSlider('iris-mix','iris');bindSlider('over-mix','over');bindSlider('rupture-mask-mix','mask');bindSlider('rupture-marks-mix','marks');bindSlider('rupture-reserve-mix','rupReserve');bindSlider('rupture-over-mix','rupOver');

    $('cancel-transition').onclick=()=>cancelTransition();
    const refreshPalette=()=>{paletteDirty=true;render();};
    checks.forEach(c=>c.onchange=refreshPalette);$('overlay').onchange=render;$('pick').onchange=info;
    $('all').onclick=()=>{checks.forEach(c=>c.checked=true);refreshPalette();};
    $('body').onclick=()=>{checks.forEach((c,i)=>c.checked=i>0);refreshPalette();};
    $('isolated').onclick=()=>{checks.forEach((c,i)=>c.checked=i===+$('pick').value);refreshPalette();};
    $('play').onclick=async()=>{if(v.paused){try{await v.play();}catch(e){status.textContent=e.message;}}else v.pause();};
    v.addEventListener('play',()=>{$('play').textContent='Pausar';shared.play(true);scheduler.wake();});v.addEventListener('pause',()=>{$('play').textContent='Reproduzir';shared.play(false);scheduler.wake();});
    $('reset').onclick=()=>{clocks.sync(0);shared.seek(0,fps,flamePhase);motionDirty=true;v.currentTime=0;if(current===0)render();};
    $('seek').max=frames-1;$('seek').oninput=e=>{drag=true;clocks.sync(+e.target.value);shared.seek(+e.target.value,fps,flamePhase);motionDirty=true;v.currentTime=+e.target.value/fps;};$('seek').onchange=()=>{drag=false;};
    v.addEventListener('seeked',()=>update(v.currentTime,true));v.addEventListener('loadeddata',()=>update(v.currentTime,true));
    if(v.readyState>=2)update(v.currentTime,true);
    ['play','reset','all','isolated','seek','cancel-transition'].forEach(id=>$(id).disabled=(id==='cancel-transition'));
    $('render-quality').onchange=()=>{const [width,height]=qualitySize($('render-quality').value);canvas.width=width;canvas.height=height;uiDirty=true;render();};
    $('refined-shadow').onchange=render;
    status.textContent=`${labels.length-1} regiões · ${frames.toLocaleString('pt-BR')} quadros · fase 10 pronta para teste`;
    syncStateButtons();syncMixUI();setPreset('normal');scheduleVideo();scheduler.invalidate();
    function resizeEmbedded(){if(new URLSearchParams(location.search).get('quality')==='full'){pendingRaster=qualitySize('full');render();return;}const d=Math.min(2,devicePixelRatio||1),w=canvas.clientWidth,h=canvas.clientHeight;if(w<2||h<2)return;const desiredWidth=Math.min(w,h*9/16)*d,zoom=embedConfig.face!=='hidden';const key=desiredWidth<=720?'light':desiredWidth<=1080?'balanced':'full';let [width,height]=qualitySize(key);if(zoom&&desiredWidth<=540){width=540;height=960;}else if(zoom&&width>720&&desiredWidth<=1080){width=720;height=1280;}if(canvas.width!==width||canvas.height!==height||pendingRaster){pendingRaster=[width,height];render();}}
    if(window.siteEmbed){resizeEmbedded();window.addEventListener('resize',resizeEmbedded);}
    function resumeEmbedded(allowUnpainted=false){if(!embedConfig.visible||!embedConfig.motion||document.hidden||!v.paused||playPending)return;if(!embedConfig.mobile&&!window.fearnessBodyDrawn&&allowUnpainted!==true){v.preload="auto";if(!startupPlayTimer)startupPlayTimer=setTimeout(()=>{startupPlayTimer=0;resumeEmbedded(true);},1500);return;}lastVideoProgress=performance.now();playPending=true;v.play().catch(e=>{if(e.name!=='AbortError'&&embedConfig.visible)window.siteEmbed?.fail('Reprodução modular: '+e.message);}).finally(()=>{playPending=false;});scheduler.wake();}
    if(window.siteEmbed){v.addEventListener('pause',()=>{if(embedConfig.visible&&embedConfig.motion&&!document.hidden)setTimeout(resumeEmbedded,200);});document.addEventListener('visibilitychange',()=>{if(document.hidden)v.pause();else resumeEmbedded();});}
    window.modularBody={configure(config){
      const before=embedConfig;embedConfig={...embedConfig,...config}; desired=embedConfig.target;
      const first=!configured||!window.fearnessBodyDrawn;configured=true;
      if(first||before.coat!==embedConfig.coat||before.motion!==embedConfig.motion){coat.request(embedConfig.coat!==false,first||!embedConfig.motion);render();}
      if(before.face!==embedConfig.face||before.visible!==embedConfig.visible)resizeEmbedded();
      if(first||embedConfig.mobile||!embedConfig.motion){if(first||engine.active||engine.state!==desired){engine.manual(stableControls(desired));refreshEngine();applyMotion(false);motionDirty=true;render();}}
      else if(desired!==before.target||(!engine.active&&engine.state!==desired)){requestDesired();}
      if(embedConfig.visible&&embedConfig.motion&&!document.hidden){resumeEmbedded();scheduler.wake();}else v.pause();
      if(!embedConfig.visible) v.pause();
      window.siteEmbed?.update();
    },snapshot:()=>shared.snapshot(),stats:()=>({draws,uploads,width:canvas.width,height:canvas.height,sourceWidth:v.videoWidth,sourceHeight:v.videoHeight,sourceTime:v.currentTime,sourcePaused:v.paused,sourceFrame:current,phase:clocks.phases.slice(),rates:clocks.rates.slice(),amplitudes:clocks.amps.slice(),target:desired,coat:coat.target,coatProgress:coat.progress,coatActive:coat.active,active:engine.active,controls:engine.controls,playback:(()=>{const q=v.getVideoPlaybackQuality?.();return q?{total:q.totalVideoFrames,dropped:q.droppedVideoFrames}:null;})()})};
    window.dispatchEvent(new Event('site-body-api-ready'));
  }catch(e){status.textContent='Não foi possível iniciar: '+e.message;console.error(e);window.siteEmbed?.fail(e.message);}
})();
