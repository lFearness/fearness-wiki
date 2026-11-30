// Conceitos do legado protegidos sem mutar nós de texto gerenciados pelo React.
export const termPattern=/(Forsaken Rupture|Fearness|Forsaken|Rupture|Reset)/gi;
export const protectedLabels=new Set(['Poder','Selo','Selos','I','II','III']);
export const splitTerms=text=>String(text).split(termPattern);
// Somente HTML interno confiável, produzido pelos módulos de conteúdo.
export const protectHtml=html=>String(html).split(/(<[^>]*>)/g).map((part,i)=>i%2?part:part.replace(termPattern,'<span translate="no" class="notranslate">$1</span>')).join('');
