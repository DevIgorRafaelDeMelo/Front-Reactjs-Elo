const API_ORIGIN='https://elo-sistema-homologacao.up.railway.app';
const methods=new Set(['GET','POST','PUT','PATCH','DELETE']);
const allowedHeaders=['authorization','content-type','x-file-name','accept'];
const securityHeaders={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow','Referrer-Policy':'no-referrer'};
const json=(status,message)=>Response.json({error:message},{status,headers:securityHeaders});
export function createProxy(fetchUpstream=fetch){
  return async function proxy(request){
    try{
      if(!methods.has(request.method))return json(405,'Método não permitido.');
      const url=new URL(request.url);
      const origin=request.headers.get('origin');
      const hosts=new Set([url.host,request.headers.get('host'), request.headers.get('x-forwarded-host')].filter(Boolean));
      if(origin){
        const parsed=new URL(origin);
        if(parsed.protocol!=='https:'||!hosts.has(parsed.host))return json(403,'Origem não autorizada.');
      }
      let path=url.pathname;
      if(['/api','/api/index','/api/index.mjs'].includes(path)){
        const mapped=url.searchParams.get('__elo_route');
        if(!mapped)return json(404,'Rota não encontrada.');
        path='/api/'+mapped.replace(/^\/+/, '');
      }
      url.searchParams.delete('__elo_route');
      if(!path.startsWith('/api/')||path.includes('\\')||path.includes('?')||path.includes('#'))return json(404,'Rota não encontrada.');
      const target=new URL(API_ORIGIN+path);
      if(target.origin!==API_ORIGIN||!target.pathname.startsWith('/api/'))return json(404,'Rota não encontrada.');
      target.search=url.search;
      const headers=new Headers({Origin:API_ORIGIN});
      for(const name of allowedHeaders){const value=request.headers.get(name);if(value)headers.set(name,value);}
      const body=request.method==='GET'||request.body===null?undefined:await request.arrayBuffer();
      if(body&&body.byteLength>4500000)return json(413,'Arquivo acima do limite do Vercel. Envie pelo endereço direto do sistema no Railway.');
      const r=await fetchUpstream(target,{method:request.method,headers,body,redirect:'error',signal:AbortSignal.timeout(30000)});
      return new Response(r.body,{status:r.status,headers:{...securityHeaders,'Content-Type':r.headers.get('Content-Type')||'application/octet-stream'}});
    }catch{return json(502,'Não foi possível conectar ao servidor da ELO.');}
  };
}
export default {fetch:createProxy()};
