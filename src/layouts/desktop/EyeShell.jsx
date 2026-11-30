// Estrutura estática do "Dinamismo dos olhos". O comportamento (imagem, vídeo, setas) entra na fase 3b.
export default function EyeShell({ id }) {
  return (
    <div className="eye" id={id}>
      <div className="fr"><img className="ei" alt="" /><img className="eo" alt="" /></div>
      <div className="ctl"><button className="ep" aria-label="Anterior">←</button><b className="en" /><button className="nx" aria-label="Próximo">→</button></div>
      <p className="et" style={{ color: 'var(--mut)' }} />
    </div>
  );
}
