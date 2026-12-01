import {useCallback,useEffect,useState} from 'react';
import {useVisualState} from '../../context/VisualStateContext.jsx';
import {deriveFxMode} from '../../systems/visualState.js';
import ModularStage from '../../components/ModularStage.jsx';
import LegacyStageView from './LegacyStageView.jsx';
export default function StageView({controllerRef}){
 const [state]=useVisualState(),[fallback,setFallback]=useState(false);
 const fail=useCallback(message=>{console.warn('Fearness: modo de segurança',message);document.documentElement.dataset.modularFallback=String(message);setFallback(true)},[]);
 useEffect(()=>{document.body.dataset.st=state.stage;document.body.dataset.fx=deriveFxMode(state,state.stage)},[state]);
 return fallback?<LegacyStageView controllerRef={controllerRef}/>:<ModularStage index={state.stage} onFailure={fail}/>;
}
