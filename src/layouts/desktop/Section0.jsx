import { characterIntro } from '../../content/sections.js';
import ProtectedText from '../../components/ProtectedText.jsx';
import Key from '../../components/Key.jsx';
import WardrobeView from '../../components/WardrobeView.jsx';

export default function Section0({ Grid }) {
  return (
    <>
      <h2 translate="no">Fearness</h2>
      <div className="hr">
        <Grid id="qib" />
        <Grid id="qhist" />
        <h3>Quem é <span translate="no">Fearness</span></h3>
        <Key>{characterIntro}</Key>
        <Grid id="q0" />
      </div>
      <h3>Outras vistas</h3>
      <div className="g3" style={{ gridTemplateColumns: 'repeat(2,1fr)', maxWidth: 640, margin: 'auto' }}>
        <WardrobeView name="lado" />
        <WardrobeView name="costas" />
      </div>
      <h3>Aparência e vestimenta</h3>
      <Grid id="q0b" />
    </>
  );
}
