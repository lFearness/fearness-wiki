import { createContext, useContext, useMemo, useReducer, useEffect } from 'react';
import { initialVisualState, reduce } from '../systems/visualState.js';

// Estado visual centralizado. Os componentes só descrevem a intenção ({energy:1}, {seals:{removed:true}});
// o alvo do palco e o perfil de efeitos são derivados em um único lugar (visualState.js).
const Ctx = createContext(null);

export function VisualStateProvider({ children }) {
  const [state, dispatch] = useReducer(reduce, undefined, initialVisualState);
  useEffect(()=>{document.dispatchEvent(new CustomEvent('fearness:state',{detail:state}))},[state]);
  const value = useMemo(() => [state, dispatch], [state]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useVisualState() {
  const v = useContext(Ctx);
  if (!v) throw Error('useVisualState fora do VisualStateProvider');
  return v;
}
