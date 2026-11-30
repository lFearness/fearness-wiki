// One visible, fixed 9:16 presentation surface for the entire desktop body stage.
// Producers render privately; ownership changes only after a complete frame is copied.
export const STAGE_WIDTH=1440,STAGE_HEIGHT=2560;
export const STAGE_LOGICAL_WIDTH=540,STAGE_LOGICAL_HEIGHT=960;
export const STAGE_SCALE=STAGE_WIDTH/STAGE_LOGICAL_WIDTH;
export function stageBuffer(){const c=document.createElement('canvas');c.width=STAGE_WIDTH;c.height=STAGE_HEIGHT;return c;}
export function createStageSurface(frame){
 const canvas=stageBuffer();canvas.className='stage-hq';canvas.setAttribute('aria-hidden','true');
 const ctx=canvas.getContext('2d',{alpha:false});
 let owner='base',dead=false,draws=0;const listeners=new Set();
 if(ctx)frame.append(canvas);
 function present(source,producer='base'){
  if(dead||!ctx||ctx.isContextLost?.()||(producer==='base'&&owner!=='base'))return false;
  // copy replaces the complete opaque frame, with no clear or resize between owners.
  ctx.save();try{ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='copy';ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(source,0,0,STAGE_WIDTH,STAGE_HEIGHT);}finally{ctx.restore()}
  owner=producer;canvas.classList.add('painted');canvas.dataset.frames=String(++draws);canvas.dataset.producer=owner;return true;
 }
 return {canvas,available:!!ctx,get owner(){return owner},present,
  release(producer){if(dead||owner!==producer)return;owner='base';// Retain the last successfully drawn frame until the base producer replaces it.
   for(const fn of listeners)fn();},
  onRelease(fn){listeners.add(fn);return()=>listeners.delete(fn)},
  destroy(){dead=true;listeners.clear();canvas.remove();canvas.width=1;canvas.height=1;}
 };
}
