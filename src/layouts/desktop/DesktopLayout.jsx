import CopyrightFooter from '../../components/CopyrightFooter.jsx';
import ExperienceBoundary from '../../components/ExperienceBoundary.jsx';
import css from '../../styles/desktop.css?inline';
import {useLayoutStyle} from '../../hooks/useLayoutStyle.js';
import {motionAllowed} from '../../systems/preferences.js';
import { installBackgroundFx } from '../../systems/BackgroundFx.js';
import { installPreloadQueue } from '../../systems/PreloadQueue.js';
import media from '../../systems/data/media.desktop.js';
import { installContentKeys } from '../../systems/ContentKeys.js';
import { useCallback, useMemo, useRef } from 'react';
import { useVisualState } from '../../context/VisualStateContext.jsx';
import { desktopTabs } from '../../content/tabs.js';
import { useTabs } from '../../hooks/useTabs.js';
import { installDesktopSlide } from '../../systems/DesktopSlide.js';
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
  const navRef = useRef(null), appRef = useRef(null), slide = useRef(null);
  const p0 = useRef(null), p1 = useRef(null), p2 = useRef(null);
  const panelRefs = useMemo(() => [p0, p1, p2], []);
  const onChange = useCallback(i => dispatch({ activeTab: i }), [dispatch]);
  const { show, onKeyDown, active, scrolls } = useTabs({ count: desktopTabs.length, onChange, navRef, panelRefs, initial:state.activeTab });

  useEffect(() => installBackgroundFx(), []);
  useEffect(() => {const q=installPreloadQueue(media);slide.current=installDesktopSlide({nav:navRef.current,panels:panelRefs.map(r=>r.current),show,getActive:()=>active.current,getScroll:i=>scrolls.current[i],anticipate:i=>q.anticipate(i),imageSizes:media.imageSizes});return ()=>{slide.current?.destroy();slide.current=null;q.destroy()}}, [show,active,scrolls]);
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
        <ExperienceBoundary><StageView /></ExperienceBoundary>
        <div id="content">
          <h1 translate="no"><span data-startup-title>FEARNESS</span></h1><p className="sub"><span data-startup-subtitle>O Fragmento Funesto</span></p>
          <nav id="nav" ref={navRef} aria-label="Seções de Fearness" role="tablist" onKeyDown={onKeyDown}>
            {desktopTabs.map((t, i) => (
              <button key={t} id={'tab' + i} role="tab" aria-controls={'s' + i} aria-selected="false" tabIndex={-1} translate={t==='Poder'?'no':undefined} onClick={() => slide.current?slide.current.navigate(i):show(i)}>{t}</button>
            ))}
          </nav>
          <main>
            <section id="s0" ref={p0} role="tabpanel" aria-labelledby="tab0"><Section0 Grid={QuadrantGrid} /><CopyrightFooter /></section>
            <section id="s1" ref={p1} role="tabpanel" aria-labelledby="tab1"><Section1 Grid={QuadrantGrid} /><CopyrightFooter /></section>
            <section id="s2" ref={p2} role="tabpanel" aria-labelledby="tab2"><Section2 Grid={QuadrantGrid} /><CopyrightFooter /></section>
          </main>
        </div>
      </div>
    </>
  );
}

export default function DesktopLayout() {
  useLayoutStyle(css,'desktop');return <Desktop />;
}
