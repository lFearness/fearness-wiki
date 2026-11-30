import {useLayoutEffect} from 'react';
// A folha de cada layout só existe enquanto ele estiver montado. Vite entrega o CSS como texto.
export function useLayoutStyle(css,mode){useLayoutEffect(()=>{const el=document.createElement('style');el.dataset.fearnessLayout=mode;el.textContent=css;document.head.append(el);document.documentElement.dataset.layout=mode;return()=>{el.remove();delete document.documentElement.dataset.layout}},[css,mode]);}
