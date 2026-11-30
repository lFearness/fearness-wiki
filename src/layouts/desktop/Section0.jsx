import { characterIntro } from '../../content/sections.js';
import ProtectedText from '../../components/ProtectedText.jsx';
import Key from '../../components/Key.jsx';
import imgs from '../../systems/data/media.desktop.js';
const Img = ({ src, alt }) => { const s = imgs.imageSizes[src]; return <img loading="lazy" decoding="async" src={src} alt={alt} width={s?.[0]} height={s?.[1]} />; };

export default function Section0({ Grid }) {
  return (
    <>
      <h2 translate="no">Fearness</h2>
      <div className="hr">
        <Grid id="qib" />
        <h3>Quem é <span translate="no">Fearness</span></h3>
        <Key>{characterIntro}</Key>
        <Grid id="q0" />
      </div>
      <h3>Outras vistas</h3>
      <div className="g3" style={{ gridTemplateColumns: 'repeat(2,1fr)', maxWidth: 640, margin: 'auto' }}>
        <figure className="z"><div className="fr"><Img src="assets/img/lado.webp" alt="Lado" /></div><figcaption>Lado</figcaption></figure>
        <figure className="z"><div className="fr"><Img src="assets/img/costas.webp" alt="Costas" /></div><figcaption>Costas</figcaption></figure>
      </div>
      <h3>Aparência e vestimenta</h3>
      <Grid id="q0b" />
    </>
  );
}
