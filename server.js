// Server Jejak Puncak: berkas game + room bersama (posisi, chat, suara). Tanpa paket tambahan.
//   node server.js          hanya bisa dibuka di komputer ini
//   node server.js --lan    bisa dibuka perangkat lain (dipakai juga saat hosting)
// Opsional: PORT, HOST, serta CERT dan KEY (berkas PEM) untuk HTTPS.
import http from 'http';import https from 'https';import fs from 'fs';import path from 'path';import os from 'os';import {fileURLToPath} from 'url';import {rooms} from './rooms.js';
const root=path.dirname(fileURLToPath(import.meta.url)),port=+process.env.PORT||5188,lan=process.argv.includes('--lan'),host=process.env.HOST||(lan?'0.0.0.0':'127.0.0.1');
const T={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.png':'image/png','.gltf':'model/gltf+json','.glb':'model/gltf-binary','.bin':'application/octet-stream','.webp':'image/webp','.woff2':'font/woff2','.json':'application/json','.svg':'image/svg+xml'};
const OPEN=['js','css','lib','assets'];// hanya folder ini (dan index.html) yang dibagikan
const R=rooms();
const json=(s,c,o)=>{s.writeHead(c,{'Content-Type':'application/json','Cache-Control':'no-store'});s.end(JSON.stringify(o))};
function serve(q,s){let u;try{u=decodeURIComponent(new URL(q.url,'http://x').pathname)}catch{s.writeHead(400);return s.end()}
 if(u=='/api/rooms')return json(s,200,R.list());if(u.startsWith('/api/room/')){const r=R.info(u.slice(10));return json(s,r?200:404,r||{})}
 const p=path.normalize(path.join(root,u=='/'?'index.html':u)),rel=path.relative(root,p).split(path.sep);
 if(rel[0]=='..'||path.isAbsolute(rel.join(path.sep))||!(rel.length==1&&rel[0]=='index.html'||rel.length>1&&OPEN.includes(rel[0]))){s.writeHead(404);return s.end('404')}
 fs.stat(p,(e,st)=>{if(e||!st.isFile()){s.writeHead(404);return s.end('404')}s.writeHead(200,{'Content-Type':T[path.extname(p)]||'application/octet-stream','Content-Length':st.size,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});fs.createReadStream(p).on('error',()=>s.destroy()).pipe(s)})}
const tls=process.env.CERT&&process.env.KEY,srv=tls?https.createServer({cert:fs.readFileSync(process.env.CERT),key:fs.readFileSync(process.env.KEY)},serve):http.createServer(serve);
srv.on('upgrade',R.upgrade);srv.listen(port,host,()=>{const h=tls?'https':'http';console.log(`Buka ${h}://localhost:${port}`);if(host=='0.0.0.0')for(const l of Object.values(os.networkInterfaces()).flat())if(l.family=='IPv4'&&!l.internal)console.log(`Perangkat lain di jaringan yang sama: ${h}://${l.address}:${port}`)});
