import ProtectedText from '../../components/ProtectedText.jsx';
import { powerIntro,overloadIntro,overloadBarNote } from '../../content/sections.js';
import { useCallback } from 'react';
import Key from '../../components/Key.jsx';
import CyclePanel from './CyclePanel.jsx';
import EyeDynamics from './EyeDynamics.jsx';
import { useVisualState } from '../../context/VisualStateContext.jsx';
import { eyesPower, eyesPowerHint } from '../../content/power.js';
import { eyeVideos } from '../../systems/data/media.shared.js';

export default function Section1({ Grid }) {
  const [, dispatch] = useVisualState();
  // O personagem acompanha o olho assim que a Sobrecarga é pedida, sem esperar o clipe.
  const onEye = useCallback(n => dispatch({ energy: n }), [dispatch]);
  return (
    <>
      <h2 translate="no">Forsaken</h2>
      <h3>Os pilares do poder</h3>
      <Key>{powerIntro}</Key>
      <Grid id="q1" />
      <CyclePanel />
      <h3>Sobrecarga</h3>
      <Key>{overloadIntro}</Key>
      <div id="b2" /><p style={{ color: 'var(--mut)', fontSize: '.85rem' }}><ProtectedText>{overloadBarNote}</ProtectedText></p>
      <Grid id="q2" />
      <h3 style={{ textAlign: 'center' }}>Dinamismo dos olhos</h3>
      <EyeDynamics id="eyeP" family="olhos" items={eyesPower} urls={eyeVideos} hint={eyesPowerHint} onTarget={onEye} />
    </>
  );
}
