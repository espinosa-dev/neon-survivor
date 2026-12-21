'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {createHandler}=require('../api/admin.js');
const base='https://neon-survivor-beta.vercel.app', host=new URL(base).host;
const operator='operator@test.example', token='test.header.signature';
const fakeKey={url:'https://gxbuiqknpmcvkssldfle.supabase.co',key:'sb_publishable_fake'};
const page={login:()=>'<login>',home:()=>'<home>',panel:()=>'<panel>',forbidden:()=>'<forbidden>'};
function fixture(opts={}){
  const calls=[], assets=[];
  const h=createHandler({getConfig:()=>fakeKey,account:operator,render:page,readAsset:async name=>{assets.push(name);return '<lab>';},fetcher:async(url,params)=>{
    calls.push({url,body:JSON.parse(params.body)});
    if(url.includes('/auth/v1/'))return {ok:true,status:200,json:async()=>({access_token:token,user:{email:operator},expires_in:3600})};
    return {ok:!opts.deny,status:opts.deny?403:200,json:async()=>opts.deny?{code:'42501'}:{pilots:[],runs:[]}};
  }});
  async function invoke(view,{method='GET',headers={},body,q={}}={}){
    const out={headers:{},body:null,statusCode:0,setHeader(k,v){this.headers[k.toLowerCase()]=v;},end(v){this.body=v;}};
    await h({url:'/api/admin',query:{view,...q},headers:{host,...headers},body,method},out);
    return out;
  }
  return {invoke,calls,assets};
}
const cookie={'cookie':'__Host-neon_admin='+token};
const post={method:'POST',headers:{origin:base,'content-type':'application/x-www-form-urlencoded'},body:{password:'dummy_test_password_16'}};
test('visitors see login and cannot fetch private lab, assets or panel',async ()=>{
  const {invoke,calls,assets}=fixture();
  const login=await invoke('home');assert.equal(login.statusCode,200);assert.equal(login.body,'<login>');
  assert.equal((await invoke('asset',{q:{file:'game.js'}})).statusCode,401);
  assert.equal((await invoke('panel')).headers.location,'/admin');
  assert.equal((await invoke('lab')).headers.location,'/admin');
  assert.deepEqual(calls,[]);assert.deepEqual(assets,[]);
});
test('same-origin POST logs in and sets a short Secure HttpOnly host-only cookie',async ()=>{
  const {invoke,calls}=fixture();
  const result=await invoke('login',post);
  assert.equal(result.statusCode,303);
  assert.match(result.headers['set-cookie'],/^__Host-neon_admin=.*; Path=\/; Max-Age=900; HttpOnly; Secure; SameSite=Strict$/);
  assert.match(result.headers['cache-control'],/no-store/);
  assert.equal(calls.length,2);
  assert.equal((await invoke('login',{...post,headers:{...post.headers,origin:'https://example.test'}})).statusCode,403);
  const logout=await invoke('logout',post);assert.match(logout.headers['set-cookie'],/Max-Age=0/);
});
test('privilege is checked at Supabase for every sensitive request and denial is closed',async ()=>{
  const {invoke,assets,calls}=fixture({deny:true});
  assert.equal((await invoke('lab',{headers:cookie})).statusCode,403);
  assert.equal((await invoke('asset',{headers:cookie,q:{file:'game.js'}})).statusCode,403);
  assert.equal((await invoke('panel',{headers:cookie})).statusCode,403);
  assert.deepEqual(assets,[]);assert.equal(calls.length,3);
});
test('authorized lab serves only named assets, network is disabled and changes are read-only',async ()=>{
  const {invoke,assets,calls}=fixture();
  const lab=await invoke('lab',{headers:cookie});
  assert.equal(lab.statusCode,200);assert.match(lab.headers['content-security-policy'],/connect-src 'none'/);
  assert.equal((await invoke('asset',{headers:cookie,q:{file:'game.js'}})).statusCode,200);
  assert.equal((await invoke('asset',{headers:cookie,q:{file:'index.html'}})).statusCode,404);
  assert.equal((await invoke('panel',{headers:cookie,method:'POST'})).statusCode,405);
  const panel=await invoke('panel',{headers:cookie,q:{q:'  piloto  ',offset:'50001'}});
  assert.equal(panel.body,'<panel>');
  assert.deepEqual(calls.at(-1).body,{p_filter:'piloto',p_offset:50000});
  assert.deepEqual(assets,['index.html','game.js']);
  assert.ok(!fs.existsSync('public/admin-assets'));
});
