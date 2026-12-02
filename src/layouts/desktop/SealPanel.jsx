import ProtectedText from '../../components/ProtectedText.jsx';
import { useEffect, useRef, useState } from 'react';
import { transitionDeps } from '../../systems/PreloadQueue.js';
import { createInterruptibleMedia } from '../../systems/InterruptibleMedia.js';
import { sealVideos } from '../../systems/data/media.shared.js';
import { useVisualState } from '../../context/VisualStateContext.jsx';

const SS = ['assets/img/selo.webp?v=tone1', 'assets/img/selo-removido.webp?v=tone1', 'assets/img/selo-rupture.webp?v=tone1'];
const SN = ['Selo', 'Selos removidos', 'Forsaken Rupture'];

// Selo: dois interruptores independentes. O estado visual guarda a condição; o controlador só anima a imagem.
export default function SealPanel({onViewRupture, shortEquation = false}) {
  const [state, dispatch] = useVisualState();
  const { removed: s, surplus: o } = state.seals;
  const rootRef = useRef(null), frameRef = useRef(null), imRef = useRef(null), tgwRef = useRef(null), ctl = useRef(null), latest = useRef(state);
  latest.current = state;
  const selected=s?(o?2:1):0;const [caption, setCaption] = useState(SN[selected]), [alt, setAlt] = useState(SN[selected]);

  useEffect(() => {
    const c = createInterruptibleMedia({
      root: rootRef.current, frame: frameRef.current, im: imRef.current, images: SS, family: 'selo', urls: sealVideos, rate: 1.2, initial:selected, noticeRoot: tgwRef.current,
      deps: { ...transitionDeps, isActive: el => !document.hidden && !!el.closest('section.on') },
      onTarget(n) { setCaption(SN[n]); if (n !== 2) dispatch({ sealSettled: false }); },
      onSettled(n) { setAlt(SN[n]); setCaption(SN[n]); dispatch({ sealSettled: n === 2 }); },
      onFailure(n) { dispatch({ seals: { removed: n !== 0, surplus: n === 2 ? true : n === 1 ? false : latest.current.seals.surplus }, sealSettled: n === 2 }); }
    });
    ctl.current = c;
    const onTab = () => c.refresh();
    document.addEventListener('fearness:tab', onTab);
    return () => { document.removeEventListener('fearness:tab', onTab); c.destroy(); ctl.current = null; };
  }, [dispatch]);

  useEffect(()=>{if(ctl.current?.target!==selected)ctl.current?.request(selected)},[selected]);
  const toggle = key => {
    const cur = latest.current.seals, next = { ...cur, [key]: !cur[key] };
    dispatch({ seals: { [key]: next[key] } });
    ctl.current?.request(next.removed ? (next.surplus ? 2 : 1) : 0);
  };
  const both = s && o;
  const rows = [['Armazenamento', both ? 'Capacidade expandida' : o ? 'Instável' : 'Convencional'], ['Anulação e absorção', o && !s ? 'Interrompidas' : 'Ativas'], ['Forsaken Rupture', both ? 'Ativa' : s ? 'Liberada' : 'Restringida']];
  return (
    <div className="g2 selo" ref={rootRef}>
      <figure className="z"><div className="fr" ref={frameRef}><img ref={imRef} width={660} height={720} loading="lazy" decoding="async" src={SS[0]} alt={alt} /></div><figcaption><ProtectedText>{caption}</ProtectedText></figcaption></figure>
      <div>
        <p>As faixas negras dos antebraços restringem o acesso à <span translate="no">Forsaken Rupture</span> e à sua capacidade adicional de armazenamento energético. A retirada dos selos libera o acesso à transformação, cuja ativação depende da presença de energia excedente à capacidade convencional. Ative as duas condições abaixo:</p>
        <div className="eqn"><span id="c1" className={s ? 'on' : ''}>Selos removidos</span><i>+</i><span id="c2" className={o ? 'on' : ''}>{shortEquation ? 'Excedente' : 'Excedente energético'}</span><i>=</i><span id="c3" translate="no" className={both ? 'on' : ''}>Forsaken Rupture</span></div>
        <div className="tgw" ref={tgwRef}>
          <button className={'tgl' + (s ? ' on' : '')} id="t1" aria-pressed={s} onClick={() => toggle('removed')}><span className="sw2" />Remover os selos</button>
          <button className={'tgl' + (o ? ' on' : '')} id="t2" aria-pressed={o} onClick={() => toggle('surplus')}><span className="sw2" />Acumular energia excedente</button>
        </div>
        <div className={'box' + (both ? ' go' : '')} id="tgs">
          {both ? <><b style={{ color: 'var(--pu2)' }}>Condições atendidas</b><br />O excedente desencadeia a <span translate="no">Forsaken Rupture</span>.{onViewRupture&&<><br/><button className="abtn" style={{marginTop:10}} onClick={onViewRupture}>Ver <span translate="no">Forsaken Rupture</span> →</button></>}</>
            : s ? 'Selos removidos. A ativação depende da presença de excedente energético.'
            : o ? 'Sobrecarga com os selos ativos: a energia armazenada vaza e a transformação permanece bloqueada.'
            : 'Selos ativos. O poder fica dentro dos limites convencionais.'}
        </div>
        <div className="sst" id="sst">{rows.map(r => <div key={r[0]}><span><ProtectedText>{r[0]}</ProtectedText></span><b><ProtectedText>{r[1]}</ProtectedText></b></div>)}</div>
      </div>
    </div>
  );
}
