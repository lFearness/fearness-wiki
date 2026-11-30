import { useEffect, useState } from 'react';
export const DESKTOP_QUERY = '(min-width:1000px) and (hover:hover) and (pointer:fine)';
const current = () => (matchMedia(DESKTOP_QUERY).matches ? 'desktop' : 'mobile');
export function useLayoutMode() {
 const [mode,setMode]=useState(current);
 useEffect(()=>{const mq=matchMedia(DESKTOP_QUERY);let timer;const change=()=>{clearTimeout(timer);timer=setTimeout(()=>setMode(current()),150)};mq.addEventListener('change',change);return()=>{clearTimeout(timer);mq.removeEventListener('change',change)}},[]);
 return mode;
}
