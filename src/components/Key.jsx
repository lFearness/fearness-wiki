import {REFERENCES,jumpTo} from '../systems/navigation.js';
import { highlight } from '../content/highlightRegex.js';

// Parágrafo-chave: o site anterior aplicava o destaque (<span class="k">) ao texto na carga.
export default function Key({ children }) {
  const html=highlight(String(children)).replace(/<span translate="no" class="notranslate">(Fearness|Forsaken Rupture|Forsaken|Rupture|Reset)<\/span>/gi,(_,term)=>{const key=term.toLowerCase().includes('rupture')?'rupture':term.toLowerCase();return `<a href="#" class="notranslate concept-reference" translate="no" data-concept="${key}">${term}</a>`});
  return <p className="key" onClick={e=>{const k=e.target.closest('[data-concept]')?.dataset.concept;if(k&&REFERENCES[k]){e.preventDefault();jumpTo(REFERENCES[k])}}} dangerouslySetInnerHTML={{ __html: html }} />;
}
