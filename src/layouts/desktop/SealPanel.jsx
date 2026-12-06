import { useVisualState } from '../../context/VisualStateContext.jsx';

// A interação controla exclusivamente as condições de ativação do personagem principal.
// A demonstração visual da transformação está nos blocos I e II.
export default function SealPanel({onViewRupture, shortEquation = false}) {
  const [state, dispatch] = useVisualState();
  const { removed: s, surplus: o } = state.seals;
  const both = s && o;
  const toggle = key => {
    const next = { ...state.seals, [key]: !state.seals[key] };
    dispatch({ seals: { [key]: next[key] }, sealSettled: next.removed && next.surplus });
  };
  return (
    <div className="g2 selo" style={{gridTemplateColumns:'minmax(0,1fr)',gap:0}}>
      <div style={{gap:12}}>
        <div className="eqn"><span id="c1" className={s ? 'on' : ''}>Selos removidos</span><i>+</i><span id="c2" className={o ? 'on' : ''}>{shortEquation ? 'Excedente' : 'Excedente energético'}</span><i>=</i><span id="c3" translate="no" className={both ? 'on' : ''}>Rupture</span></div>
        <div className="tgw">
          <button className={'tgl' + (s ? ' on' : '')} id="t1" aria-pressed={s} onClick={() => toggle('removed')}><span className="sw2" />Remover os selos</button>
          <button className={'tgl' + (o ? ' on' : '')} id="t2" aria-pressed={o} onClick={() => toggle('surplus')}><span className="sw2" />Acumular energia excedente</button>
        </div>
        <div className={'box' + (both ? ' go' : '')} id="tgs" role="status" aria-live="polite">
          {both ? <><b style={{ color: 'var(--pu2)' }}>Condições atendidas</b><br />O excedente desencadeia a <span translate="no">Rupture</span>.{onViewRupture&&<><br/><button className="abtn" style={{marginTop:10}} onClick={onViewRupture}>Ver <span translate="no">Rupture</span> →</button></>}</>
            : s ? 'Selos removidos. A ativação depende da presença de excedente energético.'
            : o ? 'Sobrecarga com os selos ativos: a energia armazenada vaza e a transformação permanece bloqueada.'
            : 'Selos ativos. O poder fica dentro dos limites convencionais.'}
        </div>
      </div>
    </div>
  );
}
