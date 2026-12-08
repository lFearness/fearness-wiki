import { useCallback, useEffect, useRef } from 'react';
import {motionAllowed} from '../systems/preferences.js';
import {animateDesktopPanel} from '../systems/DesktopSlide.js';

const scrollByLayout={desktop:null,mobile:null};
// Abas do desktop: os três painéis permanecem montados; só muda qual está ativo.
// Memória de rolagem por aba, atributos de acessibilidade e teclado como no site anterior.
export function useTabs({ count, onChange, navRef, panelRefs, mobile = false, initial=0 }) {
  const active = useRef(-1), init = useRef(true), scrolls = useRef(scrollByLayout[mobile?'mobile':'desktop']||Array(count).fill(null));
  const reduced = useRef(matchMedia('(prefers-reduced-motion: reduce)'));
  const desktopAnimation = useRef(null);

  const show = useCallback((i, opts = {}) => {
    if (!Number.isInteger(i) || i < 0 || i >= count) return;
    if (active.current === i && !init.current) return;
    const nav = navRef.current, old = active.current;
    if (!mobile) { desktopAnimation.current?.(); desktopAnimation.current = null; }
    const desktopChange = !mobile && old >= 0 && old !== i;
    if (old >= 0) scrolls.current[old] = Math.max(0, scrollY);
    // Preserve the navigation's viewport position, not the old page's absolute depth.
    const desktopTarget = desktopChange ? Math.max(0, nav.nextElementSibling.getBoundingClientRect().top + scrollY - nav.offsetHeight - nav.getBoundingClientRect().top) : null;
    const outgoing = desktopChange ? panelRefs[old].current : null;
    const outgoingRect = outgoing?.getBoundingClientRect();
    const saved = scrolls.current[i], returning = saved !== null;
    active.current = i;
    panelRefs.forEach((r, k) => {
      const p = r.current; if (!p) return;
      p.classList.toggle('nav-returning', k === i && (returning || opts.swipe || desktopChange)); p.classList.toggle('on', k === i); p.inert = k !== i;
      const b = nav.children[k]; b.classList.toggle('on', k === i); b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1;
    });
    if (old >= 0 && panelRefs[old].current?.contains(document.activeElement)) nav.children[i].focus({ preventScroll: true });
    document.body.dataset.t = i;
    [...panelRefs[i].current.children].forEach((c, n) => c.style.setProperty('--i', Math.min(n, 9)));
    const nb = nav.children[i];
    // Só deslocar a barra se houver overflow real (fallback para zoom extremo).
    // Na grade simétrica, mudar de aba nunca muda sua posição.
    if (nav.scrollWidth > nav.clientWidth + 1) nav.scrollTo({ left: nb.offsetLeft - (nav.clientWidth - nb.offsetWidth) / 2, behavior: !motionAllowed() || init.current || opts.swipe ? 'auto' : 'smooth' });
    if (Number.isFinite(opts.targetY)) scrollTo({top:opts.targetY,behavior:'instant'});
    else if (desktopChange) scrollTo({top:desktopTarget,behavior:'instant'});
    else if (returning) scrollTo({ top: saved, behavior: 'instant' });
    else {const hero=mobile&&!init.current&&matchMedia('(min-width:1000px)').matches?panelRefs[i].current.querySelector('.hero'):null;const top=hero?Math.max(0,hero.getBoundingClientRect().top+scrollY-nav.offsetHeight-12):0;scrollTo({top,behavior:init.current||!motionAllowed()||opts.swipe||desktopChange?'instant':'smooth'});}
    try { history.replaceState(null, '', location.pathname + location.search + '#t' + i); } catch (_) {}
    init.current = false; onChange(i);
    // Avisa os componentes (olhos, barras, ciclo) para ativar ou liberar suas mídias.
    document.dispatchEvent(new CustomEvent('fearness:tab', { detail: i }));
    // Só depois de tornar o painel real visível e restaurar sua rolagem.
    if (desktopChange && !Number.isFinite(opts.targetY) && motionAllowed() && !reduced.current.matches && !document.hidden) {
      desktopAnimation.current = animateDesktopPanel(panelRefs[i].current, i > old ? 1 : -1, outgoing, outgoingRect);
    }
  }, [count, onChange, navRef, panelRefs, mobile]);

  useEffect(() => { show(initial);return()=>{desktopAnimation.current?.();if(active.current>=0)scrolls.current[active.current]=Math.max(0,scrollY);scrollByLayout[mobile?'mobile':'desktop']=scrolls.current} }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const onKeyDown = useCallback(e => {
    const nav = navRef.current, i = [...nav.children].indexOf(e.target); if (i < 0) return;
    const next = { ArrowRight: (i + 1) % count, ArrowLeft: (i + count - 1) % count, Home: 0, End: count - 1 }[e.key];
    if (next === undefined || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); show(next); nav.children[next].focus({ preventScroll: true });
  }, [count, show, navRef]);

  return { show, onKeyDown, active, scrolls };
}
