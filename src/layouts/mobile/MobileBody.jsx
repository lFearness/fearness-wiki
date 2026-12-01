import {useCallback,useState} from 'react';
import ModularStage from '../../components/ModularStage.jsx';
import LegacyMobileBody from './LegacyMobileBody.jsx';
export default function MobileBody({index,primary=false}){
 const [fallback,setFallback]=useState(false);
 const fail=useCallback(message=>{console.warn('Fearness: modo de segurança mobile',message);document.documentElement.dataset.modularFallback=String(message);setFallback(true)},[]);
 return fallback?<LegacyMobileBody index={index} primary={primary}/>:<ModularStage index={index} primary={primary} mobile onFailure={fail}/>;
}
