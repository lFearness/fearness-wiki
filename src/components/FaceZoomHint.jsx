// Indicação discreta da área invisível de ampliação facial.
export default function FaceZoomHint({mobile=false,open=false}){
 return <small className="face-zoom-hint" style={{display:'block',font:'400 .68rem/1.35 sans-serif',letterSpacing:'normal',marginTop:3,color:'inherit'}}>
  {mobile?(open?'Toque no rosto para fechar.':'Toque no rosto para ampliar.'):'Passe o mouse sobre o rosto para ampliar.'}
 </small>;
}
