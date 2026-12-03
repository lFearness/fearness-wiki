import { lazy, Suspense, useEffect } from 'react';
import { useLayoutMode } from './hooks/useLayoutMode.js';
import { VisualStateProvider } from './context/VisualStateContext.jsx';
import {initPreferences,getPreferences} from './systems/preferences.js';
import {installPerformanceMonitor} from './systems/performance.js';
import ExperienceBoundary from './components/ExperienceBoundary.jsx';
import './styles/experience.css';
const DesktopLayout = lazy(() => import('./layouts/desktop/DesktopLayout.jsx'));
const MobileLayout = lazy(() => import('./layouts/mobile/MobileLayout.jsx'));
// A marca inicial é gerida pelo HTML para abranger também o carregamento do React.
function StartupReady(){useEffect(()=>{window.dispatchEvent(new Event('fearness:startup-ready'))},[]);return null}
export default function App(){const mode=useLayoutMode();useEffect(()=>{const a=initPreferences(),b=installPerformanceMonitor();let audio;const sound=e=>{if(!getPreferences().sound||!e.target.closest?.('button:not(:disabled)'))return;try{audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume().catch(()=>{});const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.type='sine';o.frequency.setValueAtTime(460,t);o.frequency.exponentialRampToValueAtTime(300,t+.055);g.gain.setValueAtTime(.025,t);g.gain.exponentialRampToValueAtTime(.001,t+.065);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.07)}catch(_){}};document.addEventListener('click',sound);return()=>{a();b();document.removeEventListener('click',sound);audio?.close().catch(()=>{})}},[]);return <VisualStateProvider layout={mode}><ExperienceBoundary key={mode}><Suspense fallback={null}>{mode==='desktop'?<DesktopLayout/>:<MobileLayout/>}<StartupReady/></Suspense></ExperienceBoundary></VisualStateProvider>}
