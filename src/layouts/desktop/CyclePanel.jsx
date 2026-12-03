import {motionAllowed,SETTINGS_EVENT} from '../../systems/preferences.js';
import ProtectedText from '../../components/ProtectedText.jsx';
import { useCallback, useEffect, useRef, useState } from 'react';
import { powerCycle as C } from '../../content/power.js';

const isVisible = el => {
  const r = el.getBoundingClientRect();
  return !document.hidden && !!el.closest('section.on') && r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
};

// Ciclo do poder: demonstração de como o poder funciona (não é um ciclo real). Alimenta a barra b1 por evento.
export default function CyclePanel() {
  const [cur, setCur] = useState(0), [auto, setAuto] = useState(false);
  const cycRef = useRef(null), timer = useRef(0), curRef = useRef(0);

  const pick = useCallback((i, fromAuto = false) => {
    if (!fromAuto) stop();
    curRef.current = i; setCur(i);
    document.dispatchEvent(new CustomEvent('fearness:cycle', { detail: i }));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  function stop() { if (timer.current) { clearInterval(timer.current); timer.current = 0; setAuto(false); } }
  const toggle = () => {
    if(!motionAllowed())return;
    if (timer.current) { stop(); return; }
    setAuto(true);
    const step = () => pick((curRef.current + 1) % C.length, true);
    step(); timer.current = setInterval(step, 2600);
  };

  useEffect(() => {
    const cy = cycRef.current;
    const sync = (() => { let p = 0; return () => { if (p) return; p = requestAnimationFrame(() => { p = 0; cy.classList.toggle('vis', isVisible(cy)); }); }; })();
    const io = new IntersectionObserver(sync); io.observe(cy);
    const onTab = e => { if (e.detail !== 1) stop(); sync(); };
    const onVis = () => { if (document.hidden) stop(); sync(); };
    const prefs=()=>{if(!motionAllowed())stop()};document.addEventListener(SETTINGS_EVENT,prefs);document.addEventListener('fearness:tab', onTab); addEventListener('scroll', sync, { passive: true }); addEventListener('resize', sync, { passive: true }); document.addEventListener('visibilitychange', onVis);
    return () => { io.disconnect(); stop(); document.removeEventListener(SETTINGS_EVENT,prefs);document.removeEventListener('fearness:tab', onTab); removeEventListener('scroll', sync); removeEventListener('resize', sync); document.removeEventListener('visibilitychange', onVis); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="cyw">
      <h3>Ciclo do poder</h3>
      <p className="cyn" style={{ color: 'var(--mut)', fontSize: '.9rem' }}>O ciclo é apenas uma demonstração, usada como exemplo de como o poder funciona na prática. O poder em si não é um ciclo. Toque em uma etapa do ciclo para ver o que ela representa.</p>
      <div className="cyc" id="cyc" ref={cycRef}>
        <svg viewBox="0 0 100 100"><defs><marker id="ar" markerWidth="5" markerHeight="5" refX="3" refY="2.5" orient="auto"><path d="M0,0L5,2.5L0,5z" fill="var(--pu)" /></marker></defs><circle className="ring" cx="50" cy="50" r="41" fill="none" stroke="var(--pu)" strokeWidth=".7" strokeDasharray="3 2.5" opacity=".8" /></svg>
        <div className="c"><img id="cyv" loading="lazy" src="assets/img/ciclo-fearness.webp" alt="Fearness minimalista" width="720" height="720" decoding="async" /></div>
        {C.map((c, i) => {
          const a = (-90 + i * 360 / C.length) * Math.PI / 180;
          return <button key={c[0]} className={'nd' + (i === cur ? ' on' : '')} style={{ left: 50 + 41 * Math.cos(a) + '%', top: 50 + 41 * Math.sin(a) + '%' }} onClick={() => pick(i)}>{c[0]}</button>;
        })}
      </div>
      <div id="b1" /><button className="abtn" id="auto" onClick={toggle}>{auto ? '❚❚ Pausar' : '▶ Reproduzir ciclo'}</button>
      <div className="box a" id="ctxt" key={cur}><b style={{ color: 'var(--pu2)' }}>{C[cur][0]}</b><br /><span><ProtectedText>{C[cur][1]}</ProtectedText></span></div>
    </div>
  );
}
