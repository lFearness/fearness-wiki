import {useEffect} from 'react';
import {useVisualState} from '../../context/VisualStateContext.jsx';
import {deriveFxMode} from '../../systems/visualState.js';
import ModularStage from '../../components/ModularStage.jsx';
export default function StageView(){
 const [state]=useVisualState();
 useEffect(()=>{document.body.dataset.st=state.stage;document.body.dataset.fx=deriveFxMode(state,state.stage)},[state]);
 return <ModularStage index={state.stage}/>;
}
