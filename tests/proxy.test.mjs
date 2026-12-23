import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createFront,API_ORIGIN} from '../server.mjs';
test('front preservado, API fixa no Railway, proteção de origem e cabeçalhos',async()=>{
  let received=null;
  const front=createFront({fetchUpstream:async(url,opts)=>{
    received={url:String(url),opts};
    return new Response(JSON.stringify({ok:true}),{headers:{'Content-Type':'application/json'}});
  }});
  await new Promise(r=>front.listen(0,'127.0.0.1',r));
  const base='http://127.0.0.1:'+front.address().port;
  try{
    const html=await fetch(base);
    assert.equal(html.status,200);
    assert.match(await html.text(),/Onboarding/);
    const resp=await fetch(base+'/api/contracts/1?x=1',{method:'PATCH',headers:{Authorization:'Bearer fictional','Content-Type':'application/json',Origin:base},body:'{"stage":"Proposta"}'});
    assert.equal(resp.status,200);
    assert.equal(received.url,API_ORIGIN+'/api/contracts/1?x=1');
    assert.equal(received.opts.headers.get('authorization'),'Bearer fictional');
    assert.equal(received.opts.headers.get('origin'),API_ORIGIN);
    assert.equal(received.opts.body.toString(),'{"stage":"Proposta"}');
    assert.equal((await fetch(base+'/api/state',{headers:{Origin:'https://unrelated.example'}})).status,403);
    assert.equal((await fetch(base+'/nada')).status,404);
  }finally{await new Promise(r=>front.close(r));}
});
test('conexão real com Railway recusa acesso anônimo',async()=>{
  const server=createFront();
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const base='http://127.0.0.1:'+server.address().port;
  try{
    const status=await fetch(base+'/api/auth/status');
    assert.equal(status.status,200);
    assert.equal((await status.json()).demo,false);
    assert.equal((await fetch(base+'/api/state')).status,401);
  }finally{await new Promise(r=>server.close(r));}
});
