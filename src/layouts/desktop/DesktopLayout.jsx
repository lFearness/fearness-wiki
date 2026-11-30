import ExperienceBoundary from '../../components/ExperienceBoundary.jsx';
import css from '../../styles/desktop.css?inline';
import {useLayoutStyle} from '../../hooks/useLayoutStyle.js';
import {motionAllowed} from '../../systems/preferences.js';
import ExperienceTools from '../../components/ExperienceTools.jsx';
import { installBackgroundFx } from '../../systems/BackgroundFx.js';
import { installPreloadQueue } from '../../systems/PreloadQueue.js';
import media from '../../systems/data/media.desktop.js';
import { installContentKeys } from '../../systems/ContentKeys.js';
import { useCallback, useMemo, useRef } from 'react';
import { useVisualState } from '../../context/VisualStateContext.jsx';
import { desktopTabs } from '../../content/tabs.js';
import { useTabs } from '../../hooks/useTabs.js';
import StageView from './StageView.jsx';
import QuadrantGrid from './QuadrantGrid.jsx';
import Section0 from './Section0.jsx';
import Section1 from './Section1.jsx';
import Section2 from './Section2.jsx';
import { configureQuadrants, installQuadrantMetrics, installWideRefresh } from '../../systems/QuadrantGroup.js';
import { createReserveBars } from '../../systems/ReserveBars.js';
import { useEffect } from 'react';

function Desktop() {
  const [state, dispatch] = useVisualState();
  const controllerRef = useRef(null);
  const navRef = useRef(null), appRef = useRef(null);
  const p0 = useRef(null), p1 = useRef(null), p2 = useRef(null);
  const panelRefs = useMemo(() => [p0, p1, p2], []);
  const onChange = useCallback(i => dispatch({ activeTab: i }), [dispatch]);
  const { show, onKeyDown } = useTabs({ count: desktopTabs.length, onChange, navRef, panelRefs, initial:state.activeTab });

  useEffect(() => installBackgroundFx(), []);
  useEffect(() => {const q=installPreloadQueue(media);return ()=>q.destroy()}, []);
  useEffect(() => installContentKeys({show,count:desktopTabs.length,nav:navRef.current}), [show]);
  useEffect(() => {
    configureQuadrants({
      isDesktop: () => matchMedia('(min-width:1000px)').matches,
      motion: motionAllowed
    });
    const metrics = installQuadrantMetrics(appRef.current);
    const wide = installWideRefresh(appRef.current);
    const bars = createReserveBars(appRef.current, { motion: motionAllowed });
    return () => { bars.destroy(); wide.destroy(); metrics.destroy(); };
  }, []);

  return (
    <>
      <div id="bg" />
      <div id="app" ref={appRef}>
        <ExperienceBoundary><StageView controllerRef={controllerRef} /></ExperienceBoundary>
        <div id="content">
          <h1 translate="no">FEARNESS</h1><p className="sub">O Fragmento Funesto</p>
          <nav id="nav" ref={navRef} aria-label="Seções de Fearness" role="tablist" onKeyDown={onKeyDown}>
            {desktopTabs.map((t, i) => (
              <button key={t} id={'tab' + i} role="tab" aria-controls={'s' + i} aria-selected="false" tabIndex={-1} translate={t==='Poder'?'no':undefined} onClick={() => show(i)}>{t}</button>
            ))}
          </nav>
          <ExperienceBoundary><ExperienceTools navigate={show} mobile={false}/></ExperienceBoundary>
          <main>
            <section id="s0" ref={p0} role="tabpanel" aria-labelledby="tab0"><Section0 Grid={QuadrantGrid} /></section>
            <section id="s1" ref={p1} role="tabpanel" aria-labelledby="tab1"><Section1 Grid={QuadrantGrid} /></section>
            <section id="s2" ref={p2} role="tabpanel" aria-labelledby="tab2"><Section2 Grid={QuadrantGrid} /></section>
          </main>
        </div>
      </div>
    </>
  );
}

export default function DesktopLayout() {
  useLayoutStyle(css,'desktop');return <Desktop />;
}
