export function registerCache(){
 if(!import.meta.env.PROD||!('serviceWorker' in navigator)||!window.isSecureContext)return;
 const url=new URL('./sw.js',document.baseURI);
 navigator.serviceWorker.register(url,{scope:'./',updateViaCache:'none'}).catch(err=>console.warn('Cache opcional indisponível:',err));
}
