import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createProxy} from '../api/index.mjs';
const base='https://selo-theta.vercel.app',upstream='https://elo-sistema-homologacao.up.railway.app';
test('função Vercel preserva URL, método, query, PDF, autenticação e restringe origem',async()=>{
 let actual;
 const proxy=createProxy(async(url,options)=>{actual={url:String(url),options};return new Response(new Uint8Array([37,80,68,70]),{status:201,headers:{'Content-Type':'application/pdf'}})});
 const data=new Uint8Array([37,80,68,70,45,49]);
 const result=await proxy(new Request(base+'/api/index?__elo_route=contracts%2F1%2Fsigned-contract&officeId=elo',{method:'POST',headers:{Origin:base,Authorization:'Bearer ficticio','X-File-Name':'teste.pdf','Content-Type':'application/pdf'},body:data}));
 assert.equal(result.status,201);assert.equal(actual.url,upstream+'/api/contracts/1/signed-contract?officeId=elo');
 assert.equal(actual.options.headers.get('origin'),upstream);
 assert.equal(actual.options.headers.get('authorization'),'Bearer ficticio');
 assert.deepEqual(new Uint8Array(actual.options.body),data);
 assert.equal((await proxy(new Request(base+'/api/state',{headers:{Origin:'https://untrusted.example'}}))).status,403);
 assert.equal((await proxy(new Request(base+'/api/index?__elo_route=..%2Fhealthz'))).status,404);
});
test('função Vercel comunica com Railway publicado sem acesso anônimo aos dados',async()=>{
 const proxy=createProxy();
 const r=await proxy(new Request(base+'/api/auth/status'));assert.equal(r.status,200);assert.equal((await r.json()).demo,false);
 assert.equal((await proxy(new Request(base+'/api/state'))).status,401);
});
