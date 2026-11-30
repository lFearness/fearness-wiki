import { splitTerms,protectedLabels } from '../content/protectedTerms.js';
export default function ProtectedText({children}){
 const s=String(children??'');if(protectedLabels.has(s))return <span translate="no" className="notranslate">{s}</span>;
 return splitTerms(s).map((part,i)=>i%2?<span key={i} translate="no" className="notranslate">{part}</span>:part);
}
