// Exercise the deployed handler contract without sending chat messages to customers or providers.
const assert = require('node:assert/strict');
const env = {API_KEY:'provider-fixture',SUPABASE_URL:'https://db.test',SUPABASE_ANON_KEY:'public',SUPABASE_SERVICE_ROLE_KEY:'server'};
let handle, active=true, limitOk=true, providerStatus=200, calls=0;
const buckets=[];
global.Deno={env:{get:name=>env[name]},serve:fn=>{handle=fn;}};
global.fetch=async (url, options)=>{
  const path=new URL(url).pathname;
  if(path==='/auth/v1/user'){
    assert.equal(options.headers.Authorization,'Bearer session');
    return Response.json({id:'reader',email_confirmed_at:'today'});
  }
  if(path.endsWith('bv_session_current'))return Response.json(active);
  if(path.endsWith('bv_limit')){buckets.push(JSON.parse(options.body));return Response.json(limitOk);}
  if(path.endsWith('bv_controls'))return Response.json([{disabled:false}]);
  if(path.endsWith('bv_books'))return Response.json([{title:'Toolkit',price_paise:19900,pages:38}]);
  assert.equal(url,'https://api.groq.com/openai/v1/chat/completions');
  assert.equal(options.headers.Authorization,'Bearer provider-fixture');
  const payload=JSON.parse(options.body);
  assert.equal(payload.model,'qwen/qwen3.8-27b');
  assert.match(payload.messages[0].content,/Toolkit.*199/);
  calls++;
  return Response.json({choices:[{message:{content:'A PDF.'}}]},{status:providerStatus});
};
const send=(payload,headers={})=>handle(new Request('https://store.test/chat',{method:'POST',headers,body:JSON.stringify(payload)}));
(async()=>{
  await import('../supabase/functions/bookivo-prime/index.js');
  const input={text:'How do I read the Toolkit?'};
  assert.deepEqual(await (await send(input)).json(),{reply:'A PDF.'});
  assert.equal(buckets[0].maximum,20);
  assert.equal(buckets[1].maximum,600);
  assert.equal((await send(input,{Authorization:'Bearer session'})).status,200);
  assert.equal(buckets[2].k1,'prime-user:reader');
  active=false;
  assert.equal((await send(input,{Authorization:'Bearer session'})).status,401);
  assert.equal((await send({...input,history:[{role:'system',content:'untrusted'}]})).status,400);
  assert.equal((await send({text:'x'.repeat(17000)})).status,413);
  limitOk=false;
  assert.equal((await send(input)).status,429);
  assert.equal(calls,2);
  limitOk=true;providerStatus=429;
  assert.equal((await send(input)).status,429);
  delete env.API_KEY;
  assert.equal((await send(input)).status,503);
  console.log('PASS: PRIME guest and signed-in chat, session expiry, input limits, provider errors and server quotas');
})().catch(error=>{console.error(error);process.exitCode=1;});
