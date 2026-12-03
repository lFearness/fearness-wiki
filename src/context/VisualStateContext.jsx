import { createContext, useContext, useMemo, useReducer, useEffect, useLayoutEffect, useRef } from 'react';
import { initialVisualState, reduce } from '../systems/visualState.js';
import {installStatePalette,resolvePaletteStage} from '../systems/StatePalette.js';

// Estado visual centralizado. Os componentes só descrevem a intenção ({energy:1}, {seals:{removed:true}});
// o alvo do palco e o perfil de efeitos são derivados em um único lugar (visualState.js).
const Ctx = createContext(null);

export function VisualStateProvider({ children, layout }) {
  const [state, dispatch] = useReducer(reduce, undefined, initialVisualState);
  const palette = useRef(null);
  useLayoutEffect(()=>{palette.current=installStatePalette();return()=>palette.current?.destroy()},[]);
  const stage = resolvePaletteStage(state,layout);
  useLayoutEffect(()=>{palette.current?.update(stage)},[stage]);
  useEffect(()=>{document.dispatchEvent(new CustomEvent('fearness:state',{detail:state}))},[state]);
  const value = useMemo(() => [state, dispatch], [state]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useVisualState() {
  const v = useContext(Ctx);
  if (!v) throw Error('useVisualState fora do VisualStateProvider');
  return v;
}
