// Prewarm only after the body's first successful draw; no extra render while hidden.
export function allowPrewarm({saveData=false,memory,hidden=false,enabled=true}={}){
 return enabled&&!hidden&&!saveData&&!(typeof memory==='number'&&memory<4);
}
export function createPrewarm({idle,cancel,canRun,load}){
 let pending=null,started=false,bodyReady=false;
 function request(){if(started||pending!==null||!bodyReady||!canRun())return;pending=idle(()=>{pending=null;if(!started&&canRun()){started=true;load();}});}
 function cancelPending(){if(pending!==null){cancel(pending);pending=null;}}
 return {bodyReady(){bodyReady=true;request();},request,cancel:cancelPending,open(){cancelPending();if(!started){started=true;load();}},get started(){return started;}};
}
