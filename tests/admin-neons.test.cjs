'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createHandler}=require('../api/admin.js');
const origin='https://neon-survivor-beta.vercel.app', host=new URL(origin).host;
const baseHeaders={host, cookie:'__Host-neon_admin=test.session.signature'};
const formHeaders={...baseHeaders,origin,'content-type':'application/x-www-form-urlencoded'};
process.env.NEON_ADMIN_CONFIRM_SECRET='f'.repeat(64); // Fixture only; production uses a separately generated secret.
function fixture({initial=250,deny=false}={}){
  const calls=[];
  const h=createHandler({getConfig:()=>({url:'https://gxbuiqknpmcvkssldfle.supabase.co',key:'sb_publishable_fake'}),
    render:{forbidden:()=>'<forbidden>',editNeons:JSON.stringify,confirmNeons:JSON.stringify,neonsSaved:JSON.stringify,panel:JSON.stringify},
    fetcher:async(url,params)=>{const method=url.split('/').at(-1), body=JSON.parse(params.body);calls.push({method,body});
      if(deny)return {ok:false,status:403,json:async()=>({code:'42501'})};
      if(method==='neon_admin_set_neons')return {ok:true,status:200,json:async()=>({pilot:body.p_pilot,before:body.p_expected,after:body.p_new})};
      if(method==='neon_admin_read_panel')return {ok:true,status:200,json:async()=>({pilots:[],runs:[]})};
      if(method==='neon_admin_can_edit_neons')return {ok:true,status:200,json:async()=>true};
      return {ok:true,status:200,json:async()=>({pilot:'dummy',neons:initial})};}});
  async function invoke(view,{method='GET',headers=baseHeaders,body,q={}}={}){
    const out={headers:{},statusCode:0,body:null,setHeader(k,v){this.headers[k.toLowerCase()]=v;},end(v){this.body=v;}};
    await h({url:'/api/admin',query:{view,...q},headers,body,method},out);return out;
  }
  return {invoke,calls};
}
const preview={method:'POST',headers:formHeaders,body:{pilot:'dummy',current:'250',new_balance:'300',reason:'Ajuste de prueba'}};
test('editor link is conditional on server permission; anonymous requests cannot read balance',async ()=>{
  const {invoke,calls}=fixture();
  const panel=await invoke('panel');
  assert.equal(JSON.parse(panel.body).canEditNeons,true);
  const a=await invoke('neons',{headers:{host},q:{pilot:'dummy'}});
  assert.equal(a.statusCode,303);
  const b=await invoke('neons',{q:{pilot:'dummy'}});
  assert.deepEqual(JSON.parse(b.body),{pilot:'dummy',neons:250});
  assert.ok(calls.every(c=>c.method!=='neon_admin_set_neons'));
});
test('preview never writes, and stale snapshots must be reviewed again',async ()=>{
  const f=fixture({initial:260});const out=await f.invoke('neons-preview',preview);
  assert.equal(out.statusCode,409);
  assert.deepEqual(f.calls.map(x=>x.method),['neon_admin_get_neons']);
  assert.equal((await f.invoke('neons-preview',{...preview,headers:{...formHeaders,origin:'https://example.test'}})).statusCode,403);
  const f2=fixture({deny:true});assert.equal((await f2.invoke('neons-preview',preview)).statusCode,403);
  assert.ok(f2.calls.every(x=>x.method!=='neon_admin_set_neons'));
});
test('only the confirmed, current-session ticket can submit a wallet adjustment',async ()=>{
  const {invoke,calls}=fixture();
  const p=await invoke('neons-preview',preview);assert.equal(p.statusCode,200);
  const {token,before,after}=JSON.parse(p.body);assert.equal(before,250);assert.equal(after,300);
  const commit={method:'POST',headers:formHeaders,body:{ticket:token}};
  assert.equal((await invoke('neons-commit',{...commit,headers:{...formHeaders,cookie:'__Host-neon_admin=other.session.signature'}})).statusCode,400);
  assert.equal((await invoke('neons-commit',{...commit,body:{ticket:token+'invalid'}})).statusCode,400);
  assert.deepEqual(calls.map(c=>c.method),['neon_admin_get_neons']);
  assert.equal((await invoke('neons-commit',commit)).statusCode,200);
  assert.equal(calls.at(-1).method,'neon_admin_set_neons');
  assert.equal(calls.at(-1).body.p_expected,250);assert.equal(calls.at(-1).body.p_new,300);
  assert.match(calls.at(-1).body.p_request,/^[a-f0-9-]{36}$/);
});
