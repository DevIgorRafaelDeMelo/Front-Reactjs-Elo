import http from 'node:http';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

export const API_ORIGIN = 'https://elo-sistema-homologacao.up.railway.app';
const html = readFileSync(new URL('public/index.html', import.meta.url));
const maxBody = 10 * 1024 * 1024 + 1024;
const forwarded = new Set(['authorization','content-type','x-file-name','accept']);
const methods = new Set(['GET','POST','PUT','PATCH','DELETE']);
export function createFront({fetchUpstream=fetch}={}) {
  return http.createServer(async (req,res) => {
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('X-Frame-Options','DENY');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('X-Robots-Tag','noindex, nofollow');
    res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; frame-src blob:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
    const answer=(status,body)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(body));};
    try {
      const url = new URL(req.url,'http://localhost');
      const host=req.headers.host;
      const origin=req.headers.origin;
      if(origin){
        let parsed;
        try{parsed=new URL(origin);}catch{return answer(403,{error:'Origem inválida.'});}
        if(parsed.host!==host||!['https:','http:'].includes(parsed.protocol))return answer(403,{error:'Origem não autorizada.'});
      }
      if(req.method==='GET' && ['/','/index.html'].includes(url.pathname)){
        res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(html);
      }
      if(!url.pathname.startsWith('/api/')||!methods.has(req.method))return answer(404,{error:'Rota não encontrada.'});
      const upstream = new URL(API_ORIGIN+url.pathname+url.search);
      const headers = new Headers();
      for(const [name,value] of Object.entries(req.headers)) if(forwarded.has(name)&&typeof value==='string')headers.set(name,value);
      headers.set('Origin',API_ORIGIN);
      const chunks=[];let length=0;
      for await(const chunk of req){
        length+=chunk.length;
        if(length>maxBody)return answer(413,{error:'Arquivo muito grande.'});
        chunks.push(chunk);
      }
      const body=chunks.length?Buffer.concat(chunks):undefined;
      const response=await fetchUpstream(upstream,{method:req.method,headers,body:body&&req.method!=='GET'?body:undefined,redirect:'error',signal:AbortSignal.timeout(30000)});
      res.statusCode=response.status;
      res.setHeader('Content-Type',response.headers.get('Content-Type')||'application/octet-stream');
      res.end(Buffer.from(await response.arrayBuffer()));
    } catch { if(!res.headersSent)answer(502,{error:'Não foi possível conectar ao servidor da ELO.'}); else res.end(); }
  });
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const port=Number(process.env.PORT||4173);
  if(!Number.isInteger(port)||port<1||port>65535)throw Error('Porta inválida.');
  createFront().listen(port,process.env.HOST||'127.0.0.1',()=>console.log('Front ELO disponível na porta '+port));
}
