import { highlight } from '../content/highlightRegex.js';

// Parágrafo-chave: o site anterior aplicava o destaque (<span class="k">) ao texto na carga.
export default function Key({ children }) {
  return <p className="key" dangerouslySetInnerHTML={{ __html: highlight(String(children)) }} />;
}
