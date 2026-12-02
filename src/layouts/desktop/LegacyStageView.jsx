import FaceZoomHint from '../../components/FaceZoomHint.jsx';
import {motionAllowed,SETTINGS_EVENT} from '../../systems/preferences.js';
import {warmAllowed,fullWarmAllowed} from '../../systems/PreloadQueue.js';
import ProtectedText from '../../components/ProtectedText.jsx';
import { memo, useEffect, useRef, useState } from 'react';
import { installStageZoom } from '../../systems/StageZoom.js';
import {ElementTransitions} from '../../systems/ElementTransitions.js';
import { StageController } from '../../systems/StageController.js';
import { createStageSurface } from '../../systems/StageSurface.js';
import { createStageHqRenderer } from '../../systems/StageHqRenderer.js';
import { useVisualState } from '../../context/VisualStateContext.jsx';
import { stageCaptions,bodyUrls,bodyPosters } from '../../content/stage.js';
import { deriveFxMode } from '../../systems/visualState.js';

// Os vídeos são criados uma única vez e nunca remontados: o React só descreve a estrutura;
// reprodução, troca e desenho de quadros são feitos pelo controlador, por referências.
function StageViewImpl({ controllerRef }) {
  const [state] = useVisualState();
  const figRef = useRef(null), frameRef = useRef(null), badgeRef = useRef(null);
  const target = state.stage;
  const [presented,setPresented]=useState(target);
  const zoomRef = useRef(null);

  useEffect(() => {
    const videos = [...frameRef.current.querySelectorAll('video.sv')];
    const urls = bodyUrls;
    const surface=createStageSurface(frameRef.current);
    const elements=new ElementTransitions(frameRef.current,surface);
    const ctl = new StageController(videos, urls, { elements, warmBudget:()=>!warmAllowed()?0:fullWarmAllowed()?3:1, motion: motionAllowed, initial:target, onBusy: b => figRef.current?.toggleAttribute('aria-busy', b),onLatency:ms=>{if(figRef.current)figRef.current.dataset.transitionLatencyMs=String(Math.round(ms))},onElementTiming:timing=>{if(figRef.current)figRef.current.dataset.elementTiming=JSON.stringify(timing)},onCurrent:n=>{setPresented(n);zoomRef.current?.setTarget(n);if(figRef.current)figRef.current.dataset.presented=n} });
    controllerRef.current = ctl;
    const stopHq = createStageHqRenderer(frameRef.current, videos,surface);
    zoomRef.current = installStageZoom({badge:badgeRef.current,frame:frameRef.current,figure:figRef.current,controller:ctl,motion:motionAllowed});
    ctl.start();
    const wake = () => ctl.resume();
    
    let previousMotion=motionAllowed();const onReduced = () => {const m=motionAllowed();if(m===previousMotion)return;previousMotion=m;ctl.seq++; if (motionAllowed()) ctl.resume(); else { videos.forEach(v => v.pause()); ctl.drive(); } };
    document.addEventListener(SETTINGS_EVENT,onReduced);
    document.addEventListener('pointerdown', wake, { capture: true, passive: true });
    document.addEventListener('keydown', wake, { capture: true, passive: true });
    return () => {
      document.removeEventListener('pointerdown', wake, { capture: true }); document.removeEventListener('keydown', wake, { capture: true });
      document.removeEventListener(SETTINGS_EVENT,onReduced); zoomRef.current?.destroy(); zoomRef.current=null; stopHq(); ctl.destroy(); surface.destroy(); controllerRef.current = null;
    };
  }, [controllerRef]);

  // Aplica o alvo calculado pelo estado visual: palco, rosto, perfil de efeitos de fundo.
  const previousTarget = useRef(target);
  useEffect(() => {
    document.body.dataset.st = target; document.body.dataset.fx = deriveFxMode(state, target);
    figRef.current.dataset.st = target;
    if (previousTarget.current === target) return;
    previousTarget.current = target;
    controllerRef.current?.setTarget(target);
  }, [target, state.activeTab]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <aside id="stage" aria-label="Fearness em destaque">
      <figure id="stagefig" ref={figRef} data-st="0">
        <div className="fr sf" ref={frameRef}>
          {bodyUrls.map((url, k) => (
            <video key={k} className="sv" data-k={k} poster={bodyPosters[k] || undefined} muted loop={k < 8} playsInline preload="none"
              disablePictureInPicture aria-label={k === 0 ? 'Fearness, corpo inteiro' : undefined} aria-hidden={k === 0 ? undefined : 'true'} />
          ))}
          <button type="button" className="face-hotspot" ref={badgeRef} aria-label="Ampliar rosto" aria-expanded="false" />
        </div>
        <figcaption id="stcap"><span className="stage-caption-name" aria-live="polite"><ProtectedText>{stageCaptions[presented]}</ProtectedText></span><FaceZoomHint/></figcaption>
      </figure>
    </aside>
  );
}
export default memo(StageViewImpl);
