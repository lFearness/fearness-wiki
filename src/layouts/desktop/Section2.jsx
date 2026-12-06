import { useVisualState } from '../../context/VisualStateContext.jsx';
import { ruptureIntro, ruptureBarNote } from '../../content/sections.js';
import ProtectedText from '../../components/ProtectedText.jsx';
import EyeDynamics from './EyeDynamics.jsx';
import SealPanel from './SealPanel.jsx';
import { eyesMask, eyesMaskHint } from '../../content/power.js';
import { maskVideos } from '../../systems/data/media.shared.js';

export default function Section2({ Grid }) {
  const [,dispatch]=useVisualState();
  return (
    <>
      <h2 translate="no">Rupture</h2>
      <p className="key"><ProtectedText>{ruptureIntro}</ProtectedText></p>
      <Grid id="qor" />
      <h3>Ativação da <span translate="no">Rupture</span></h3>
      <SealPanel />
      <h3>Barra de reserva</h3><div id="b3" />
      <p style={{ color: 'var(--mut)', fontSize: '.85rem' }}><ProtectedText>{ruptureBarNote}</ProtectedText></p>
      <Grid id="q3" />
      <h3>Mudanças visuais</h3>
      <Grid id="q3b" />
      <h3 style={{ textAlign: 'center' }}>Dinamismo dos olhos</h3>
      <EyeDynamics id="eyeR" family="mascara" items={eyesMask} urls={maskVideos} hint={eyesMaskHint} onTarget={n=>dispatch({maskEnergy:n})} />
    </>
  );
}
