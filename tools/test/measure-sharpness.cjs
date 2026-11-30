const {chromium}=require('playwright');const sharp=require('sharp');
const grey=async(buf,o)=>{let s=sharp(buf).greyscale();if(o)s=s.extract(o);const r=await s.raw().toBuffer({resolveWithObject:true});return r};
const lap=r=>{const {data,info}=r,w=info.width,h=info.height;let s=0,s2=0,n=0;for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x,l=4*data[i]-data[i-1]-data[i+1]-data[i-w]-data[i+w];s+=l;s2+=l*l;n++}const m=s/n;return +(s2/n-m*m).toFixed(0)};
const psnr=(A,B)=>{let e=0;for(let i=0;i<A.length;i++){const d=A[i]-B[i];e+=d*d}return 10*Math.log10(255*255/(e/A.length))};
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1});
await p.goto('http://localhost:8123/index.html');await p.waitForFunction(()=>{const v=document.querySelector('video.sv');return v&&v.readyState>=2&&v.currentTime>0.3},null,{timeout:30000});
await p.evaluate(()=>{const v=document.querySelector('video.sv');v.play=()=>Promise.resolve();v.pause();v.currentTime=2.0});await p.waitForTimeout(1500);
const box=await p.evaluate(()=>{const r=document.querySelector('#stagefig .sf').getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height}});
const X=Math.floor(box.x),Y=Math.floor(box.y),W=Math.round(box.w),H=Math.round(box.h);
const clip={x:X,y:Y,width:W+2,height:H+2};
// recorte seguro (sem bolinha do rosto): 55% da largura à esquerda, metade inferior
const cw=Math.floor(W*.55),ch=Math.floor(H*.5),cx=4,cy=Math.floor(H*.45);
const refAt=async(kernel,dx,dy)=>{// ref reduzida exatamente ao tamanho fracionário do palco
  const sc=box.w/1440;const w2=Math.round(1440*sc),h2=Math.round(2560*sc);
  return sharp('/tmp/ref_full.png').resize(w2,h2,{kernel,fit:'fill'}).extend({top:2,bottom:2,left:2,right:2,extendWith:'copy'}).png().toBuffer()};
const results={};
const modes={'canvas atual (drawImage high)':'video.sv{visibility:hidden!important}','vídeo nativo':'canvas.stage-hq{display:none!important}'};
const refs={lanczos:await refAt('lanczos3'),cubic:await refAt('cubic'),area:await refAt('nearest')};
for(const [name,css] of Object.entries(modes)){const h=await p.addStyleTag({content:css});await p.waitForTimeout(500);
 const shot=await p.screenshot({clip});const S=await grey(shot,{left:2+cx,top:2+cy,width:cw,height:ch});
 const line=[name,'nitidez(rec)',lap(S)];
 for(const [rn,rb] of Object.entries(refs)){if(rn==='area')continue;let best=-1;for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++){const R=await grey(rb,{left:2+cx+dx,top:2+cy+dy,width:cw,height:ch});const v=psnr(S.data,R.data);if(v>best)best=v}line.push('melhor PSNR vs '+rn+': '+best.toFixed(2))}
 console.log(line.join(' | '));await p.evaluate(e=>e.remove(),h);await p.waitForTimeout(200)}
const R=await grey(refs.lanczos,{left:2+cx,top:2+cy,width:cw,height:ch});console.log('referência Lanczos nitidez(rec)',lap(R));
await b.close()})()
