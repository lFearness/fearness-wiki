const http=require('http'),fs=require('fs'),path=require('path');const root=process.argv[2],port=+process.argv[3];
const types={'.html':'text/html;charset=utf-8','.js':'text/javascript','.css':'text/css','.mp4':'video/mp4','.webp':'image/webp','.json':'application/json'};
http.createServer((q,r)=>{let f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';
 fs.stat(f,(e,s)=>{if(e){r.writeHead(404);return r.end()}const t=types[path.extname(f)]||'application/octet-stream';const rg=q.headers.range;
  if(rg){const m=/bytes=(\d*)-(\d*)/.exec(rg);const a=m[1]?+m[1]:0,z=m[2]?+m[2]:s.size-1;r.writeHead(206,{'Content-Type':t,'Accept-Ranges':'bytes','Content-Range':`bytes ${a}-${z}/${s.size}`,'Content-Length':z-a+1});fs.createReadStream(f,{start:a,end:z}).pipe(r)}
  else{r.writeHead(200,{'Content-Type':t,'Accept-Ranges':'bytes','Content-Length':s.size});fs.createReadStream(f).pipe(r)}})}).listen(port);
