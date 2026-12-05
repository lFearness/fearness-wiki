import {useCallback,useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {getCoatVisible,subscribeCoat} from './ModularStage.jsx';
import '../styles/wardrobe-views.css';

// The main body remains the only control; both views subscribe to its state.
const VIEWS={
 lado:{coat:'assets/img/lado.webp',bare:'assets/img/lado-sem-sobretudo.webp',label:'Lado'},
 costas:{coat:'assets/img/costas.webp',bare:'assets/img/costas-sem-sobretudo.webp',label:'Costas'},
};
export default function WardrobeView({name}){
 const view=VIEWS[name],coat=useSyncExternalStore(subscribeCoat,getCoatVisible,()=>true);
 const [ready,setReady]=useState(false),bareRef=useRef(null);
 const reveal=useCallback(()=>{
  const img=bareRef.current;
  if(!(img?.complete&&img.naturalWidth>0))return;
  const done=()=>{if(bareRef.current===img&&img.naturalWidth>0)setReady(true);};
  if(typeof img.decode==='function')img.decode().then(done,()=>{});else done();
 },[]);
 useEffect(()=>{reveal();},[reveal]);
 const bare=!coat&&ready;
 return <figure className="z"><div className="fr wardrobe-view" role="img" aria-label={`${view.label} de Fearness ${bare?'sem':'com'} sobretudo`}>
   <img className="wardrobe-view-base" loading="lazy" decoding="async" src={view.coat} alt="" width={1024} height={1536}/>
   <img ref={bareRef} className={'wardrobe-view-overlay'+(bare?' is-visible':'')} loading="lazy" decoding="async" src={view.bare} onLoad={reveal} onError={()=>setReady(false)} alt="" width={1024} height={1536}/>
 </div><figcaption>{view.label}</figcaption></figure>;
}
