import {useVisualState} from '../../context/VisualStateContext.jsx';
import ProtectedText from '../../components/ProtectedText.jsx';
import { useEffect, useRef, useState } from 'react';
import { transitionDeps } from '../../systems/PreloadQueue.js';
import { createInterruptibleMedia } from '../../systems/InterruptibleMedia.js';

// "Dinamismo dos olhos/da máscara". As setas pedem um estado; o vídeo nunca bloqueia o pedido seguinte.
export default function EyeDynamics({ id, family, items, urls, hint, onTarget }) {
  const rootRef = useRef(null), frameRef = useRef(null), imRef = useRef(null), ctl = useRef(null), cb = useRef(onTarget);
  cb.current = onTarget;
  const [state]=useVisualState();const selected=family==='mascara'?state.maskEnergy:state.energy;
  const [i, setI] = useState(selected), [back, setBack] = useState(false), [alt, setAlt] = useState(items[selected].n);

  useEffect(() => {
    const c = createInterruptibleMedia({
      root: rootRef.current, frame: frameRef.current, im: imRef.current, images: items.map(e => e.i), family, urls, rate: 1, initial:selected,
      deps: { ...transitionDeps, isActive: el => !document.hidden && !!el.closest('section.on') },
      onTarget(n, old) { setI(n); setBack(old === 2 && n === 1); cb.current?.(n, old); },
      onSettled(n) { setAlt(items[n].n); }
    });
    ctl.current = c;
    const onTab = () => c.refresh();
    document.addEventListener('fearness:tab', onTab);
    return () => { document.removeEventListener('fearness:tab', onTab); c.destroy(); ctl.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(()=>{if(ctl.current?.target!==selected)ctl.current?.request(selected)},[selected]);
  const draining = back && i === 1;
  const name = draining ? 'Vazamento' : items[i].n;
  const text = draining ? (id === 'eyeR' ? 'O vórtice roxo acompanha a redução do excedente energético.' : 'Os olhos recuperam a coloração roxa conforme a energia diminui.') : items[i].t;
  return (
    <div className="eye" id={id} ref={rootRef}>
      <div className="fr z" ref={frameRef}><img className="ei" ref={imRef} alt={alt} width={1536} height={1149} /><img className="eo" alt="" /></div>
      <div className="ctl">
        <button className="ep" aria-label="Anterior" disabled={i === 0} onClick={() => ctl.current?.request(ctl.current.target - 1)}>←</button>
        <b className="en" aria-live="polite">{name}</b>
        <button className="nx" aria-label="Próximo" disabled={i === items.length - 1} onClick={() => ctl.current?.request(ctl.current.target + 1)}>→</button>
      </div>
      <p className="et" style={{ color: 'var(--mut)' }}><ProtectedText>{text}</ProtectedText></p>
      <p className="eh" hidden={!draining}><ProtectedText>{hint}</ProtectedText></p>
    </div>
  );
}
