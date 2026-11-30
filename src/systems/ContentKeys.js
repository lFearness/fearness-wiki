// Teclado no conteúdo: mesmo escopo e exceções do legado.
export function installContentKeys({show, count, nav}) {
 const key = e => {
  if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||!['ArrowLeft','ArrowRight'].includes(e.key)||window.getSelection()?.toString())return;
  const target=e.target,dir=e.key==='ArrowRight'?1:-1;
  if(!(target instanceof Element)||target.closest('nav,input,textarea,select,[contenteditable],dialog,.experience-tools,.immersive-controls'))return;
  const eye=target.closest('.eye .ctl');if(eye){const btn=eye.querySelector(dir>0?'.nx':'.ep');e.preventDefault();if(btn&&!btn.disabled){btn.click();requestAnimationFrame(()=>{(btn.disabled?eye.querySelector('button:not(:disabled)'):btn)?.focus({preventScroll:true})})}return}
  const node=target.closest('.cyc .nd');if(node){const buttons=[...node.parentElement.querySelectorAll('.nd')],next=buttons[(buttons.indexOf(node)+dir+buttons.length)%buttons.length];e.preventDefault();next.click();next.focus({preventScroll:true});return}
  if(target.closest('button,a,[role="button"],[tabindex],.tn,.sg,.tgw'))return;
  const next=Number(document.body.dataset.t||0)+dir;if(next<0||next>=count)return;e.preventDefault();show(next);nav.children[next].focus({preventScroll:true});
 };
 document.addEventListener('keydown',key);return ()=>document.removeEventListener('keydown',key);
}
