import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {randomBytes,timingSafeEqual} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {configure} from './domain.mjs';
const port=Number(process.env.PORT||8789), db=new DatabaseSync(process.env.DB_PATH||'app.sqlite');
const staffPassword=process.env.STAFF_PASSWORD||'';
const sessions=new Map();
const api=configure(db);
const mime={'/':'text/html; charset=utf-8','/app.js':'text/javascript; charset=utf-8','/style.css':'text/css; charset=utf-8'};
const names={'/':'index.html','/app.js':'app.js','/style.css':'style.css'};
const allowed=new Set(['127.0.0.1:'+port,'localhost:'+port]);
function same(a,b){const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y);}
function staff(req){const id=(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('staff='))?.slice(6);return id&&Number(sessions.get(id))>Date.now();}
createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  const send=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data));};
  try{
    if(!allowed.has(req.headers.host||''))return send(403,{error:'Local access only'});
    const path=new URL(req.url,'http://localhost').pathname;
    if(req.method==='GET'&&names[path]){res.writeHead(200,{'Content-Type':mime[path]});return res.end(readFileSync(new URL('../public/'+names[path],import.meta.url)));}
    let body={};
    if(req.method==='POST'){
      const origin=req.headers.origin;
      if(origin&&!allowed.has(new URL(origin).host))return send(403,{error:'Invalid origin'});
      if(!req.headers['content-type']?.startsWith('application/json'))return send(415,{error:'JSON required'});
      let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>24000)return send(413,{error:'Request too large'});}
      body=JSON.parse(raw);if(!body||typeof body!=='object'||Array.isArray(body))return send(400,{error:'Invalid object'});
    }
    if(req.method==='POST'&&path==='/api/login'){
      if(!staffPassword||staffPassword.length<12)return send(503,{error:'Set STAFF_PASSWORD (at least 12 characters) before starting server'});
      if(typeof body.password!=='string'||!same(body.password,staffPassword))return send(401,{error:'Invalid password'});
      const id=randomBytes(32).toString('hex');sessions.set(id,Date.now()+3600000);res.setHeader('Set-Cookie','staff='+id+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=3600');return send(200,{ok:true});
    }
    if(req.method==='POST'&&path==='/api/logout'){
      const id=(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('staff='))?.slice(6);if(id)sessions.delete(id);
      res.setHeader('Set-Cookie','staff=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');return send(200,{ok:true});
    }
    if(path.startsWith('/api/staff/')&&!staff(req))return send(401,{error:'Staff sign-in required'});
    const result=api.route(req.method,path,body);
    return send(result.status??200,result.data);
  }catch(err){return send(400,{error:err instanceof Error?err.message:'Invalid request'});}
}).listen(port,'127.0.0.1',()=>console.log('Open http://127.0.0.1:'+port));
