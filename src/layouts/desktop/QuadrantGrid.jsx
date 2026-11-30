import { memo, useEffect, useRef } from 'react';
import { buildQuadrants } from '../../systems/QuadrantGroup.js';
import { quadrants } from '../../content/quadrants.js';

// Contêiner estável: os cartões são construídos uma vez pela ilha imperativa (React não os reconcilia).
function QuadrantGridImpl({ id }) {
  const ref = useRef(null);
  useEffect(() => buildQuadrants(ref.current, id, quadrants[id]), [id]);
  return <div className="qg" id={id} ref={ref} />;
}
export default memo(QuadrantGridImpl);
