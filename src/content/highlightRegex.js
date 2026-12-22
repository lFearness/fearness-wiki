import { protectHtml } from './protectedTerms.js';
import { highlightWords } from './highlights.js';

// Expressões de destaque do site anterior (mesmos termos; \p{L} = qualquer letra).
const make = body => new RegExp('(^|[^\\p{L}])(' + body + ')(?![\\p{L}])', 'giu');
export const KR = make([...highlightWords].sort((a, b) => b.length - a.length).join('|')); // mesma ordenação do legado
export const KV = make('obsessão em vencer para não ser derrotado|abdicar da posição que atribui a si mesmo|fúria contra si mesmo|incapacidade|limitações|autonomia|obsessão|vencer|derrotado|derrota|fúria|ódio');
export const KP = make('anulá-la|neutralizá-la|limite máximo|reserva temporária|anul\\p{L}*|neutraliz\\p{L}*|absor\\p{L}*|convers\\p{L}*|convert\\p{L}*|dissipando o excedente|dissip\\p{L}*|sobrecarga|aprimoramentos');
// Palavras-chave do bloco Histórico.
export const KH = make('o fragmento funesto|obsessão pela vitória|violência e crueldade|nova identidade|atenciosa|implacável|derrota|limitações|orgulho|indiferença|afastamento|fúria|rupture');
const byName = { KV, KP, KR, KH };

export function highlight(html, key) {
  const r = byName[key] || KR;
  try { return protectHtml(html.replace(r, (m, a, b) => a + '<span class="k">' + b + '</span>')); } catch (_) { return html; }
}
