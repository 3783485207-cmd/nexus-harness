import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const base=process.cwd(), port=4173;
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.md':'text/markdown; charset=utf-8'};
http.createServer((req,res)=>{let pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname); if(pathname==='/') pathname='/index.html'; const file=path.resolve(base,'.'+pathname); if(!file.startsWith(base+path.sep)&&file!==path.join(base,'index.html')){res.writeHead(403);return res.end('Forbidden');} fs.readFile(file,(err,data)=>{if(err){res.writeHead(404);return res.end('Not found');}res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','X-Content-Type-Options':'nosniff'});res.end(data);});}).listen(port,()=>console.log(`Nexus Harness: http://localhost:${port}`));
