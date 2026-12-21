'use strict';
const fs=require('node:fs/promises'), path=require('node:path');
const {createHash,createHmac,randomUUID,timingSafeEqual}=require('node:crypto');
const {config}=require('../server/config.cjs');
const shell=require('../admin-assets/admin-shell.cjs');
const BASE='https://neon-survivor-beta.vercel.app', HOST=new URL(BASE).host;
const PROJECT='https://gxbuiqknpmcvkssldfle.supabase.co';
const COOKIE='__Host-neon_admin';
const LAB_FILES=new Map([
  ['game.js','text/javascript; charset=utf-8'],['galaxies.js','text/javascript; charset=utf-8'],
  ['admin-bootstrap.js','text/javascript; charset=utf-8'],['admin-console.js','text/javascript; charset=utf-8'],
  ['admin-console.css','text/css; charset=utf-8']
]);
const routeSet=new Set(['home','login','logout','panel','lab','asset','neons','neons-preview','neons-commit']);
const JWT=/^[A-Za-z0-9_-]{1,2048}\.[A-Za-z0-9_-]{1,2048}\.[A-Za-z0-9_-]{1,1024}$/;
function browserHeaders(res){
  res.setHeader('Cache-Control','private, no-store, max-age=0');
  res.setHeader('Pragma','no-cache');
  res.setHeader('X-Robots-Tag','noindex, nofollow, noarchive');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Referrer-Policy','same-origin');
  res.setHeader('Cross-Origin-Resource-Policy','same-origin');
  res.setHeader('Cross-Origin-Opener-Policy','same-origin');
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'self'; font-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'");
}
function send(res,code,body='',type='text/html; charset=utf-8'){res.statusCode=code;res.setHeader('Content-Type',type);res.end(body);}
function redirect(res,url){res.statusCode=303;res.setHeader('Location',url);res.end();}
function query(req){if(req.query&&typeof req.query==='object')return req.query;return Object.fromEntries(new URL(req.url,BASE).searchParams);}
function cookie(req){
  const pair=String(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(COOKIE+'='));
  const t=pair?.slice(COOKIE.length+1); return t&&t.length<3800&&JWT.test(t)?t:null;
}
function setCookie(res,value,maxAge){res.setHeader('Set-Cookie',COOKIE+'='+value+'; Path=/; Max-Age='+maxAge+'; HttpOnly; Secure; SameSite=Strict');}
function trustedPost(req){
  return req.headers.origin===BASE&&req.headers['sec-fetch-site']!=='cross-site'&&
    String(req.headers['content-type']||'').split(';')[0]==='application/x-www-form-urlencoded';
}
async function credentials(req){
  const size=Number(req.headers['content-length']||0);
  if(!Number.isFinite(size)||size>1024)return null;
  let input=req.body;
  if(input==null){const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>1024)return null;chunks.push(chunk);}input=Buffer.concat(chunks).toString('utf8');}
  if(Buffer.isBuffer(input))input=input.toString('utf8');
  if(typeof input==='string'){if(Buffer.byteLength(input)>1024)return null;const p=new URLSearchParams(input).getAll('password');return p.length===1?p[0]:null;}
  return typeof input?.password==='string'&&Buffer.byteLength(input.password)<=512?input.password:null;
}
function publishable(c){
  if(typeof c?.url!=='string'||c.url.replace(/\/$/,'')!==PROJECT||typeof c?.key!=='string')return null;
  if(c.key.startsWith('sb_publishable_'))return c.key;
  try {const claims=JSON.parse(Buffer.from(c.key.split('.')[1],'base64url'));return claims.role==='anon'&&(!claims.ref||claims.ref==='gxbuiqknpmcvkssldfle')?c.key:null;} catch{return null;}
}
async function remote(fetcher,key,route,body,access){
  const response=await fetcher(PROJECT+route,{method:'POST',headers:{apikey:key,'Content-Type':'application/json',...(access?{Authorization:'Bearer '+access}:{})},body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(8000)});
  return {ok:response.ok,status:response.status,data:await response.json().catch(()=>({}))};
}
const PROBE='__neon_access_check__';
function roleCheck(fetcher,key,token,filter=PROBE,offset=0){
  return remote(fetcher,key,'/rest/v1/rpc/neon_admin_read_panel',{p_filter:filter,p_offset:offset},token);
}
function denied(response){return [401,403].includes(response.status)||response.data?.code==='42501';}

const EDIT_MAX=1000000000;
const PILOT_NAME=/^[a-z0-9][a-z0-9_]{2,23}$/;
function pilotName(s){const p=typeof s==='string'?s.trim().toLowerCase():'';return PILOT_NAME.test(p)?p:null;}
function nat(s,cap=Number.MAX_SAFE_INTEGER){
  if(typeof s==='number')return Number.isSafeInteger(s)&&s>=0&&s<=cap?s:null;
  if(typeof s!=='string'||!/^\d{1,16}$/.test(s))return null;
  const n=Number(s);return Number.isSafeInteger(n)&&n<=cap?n:null;
}
function reasonText(s){const r=typeof s==='string'?s.trim():'';return r.length>=5&&r.length<=180&&!/[\u0000-\u001f\u007f]/.test(r)?r:null;}
async function editForm(req){
  const n=Number(req.headers['content-length']||0);if(!Number.isFinite(n)||n>4096)return null;
  let input=req.body;
  if(input==null){const chunks=[];let total=0;for await(const chunk of req){total+=chunk.length;if(total>4096)return null;chunks.push(chunk);}input=Buffer.concat(chunks).toString('utf8');}
  if(Buffer.isBuffer(input))input=input.toString('utf8');
  if(typeof input==='string'){
    if(Buffer.byteLength(input)>4096)return null;
    const params=new URLSearchParams(input), out=Object.create(null);
    for(const [k,v] of params){if(Object.hasOwn(out,k))return null;out[k]=v;}
    return out;
  }
  return input&&typeof input==='object'&&!Array.isArray(input)?input:null;
}
const fingerprint=t=>createHash('sha256').update(t).digest('base64url');
function confirmationSecret(){const v=process.env.NEON_ADMIN_CONFIRM_SECRET;return typeof v==='string'&&/^[a-f0-9]{64}$/i.test(v)?Buffer.from(v,'hex'):null;}
function authTicket(secret,session,payload){
  const payload64=Buffer.from(JSON.stringify({...payload,req:randomUUID(),exp:Date.now()+5*60000,sid:fingerprint(session)})).toString('base64url');
  return payload64+'.'+createHmac('sha256',secret).update(payload64).digest('base64url');
}
function ticketFields(secret,session,raw){
  if(typeof raw!=='string'||!/^[A-Za-z0-9_-]{20,1536}\.[A-Za-z0-9_-]{43}$/.test(raw))return null;
  const [data,signature]=raw.split('.'), supplied=Buffer.from(signature,'base64url'), expected=createHmac('sha256',secret).update(data).digest();
  if(supplied.length!==expected.length||!timingSafeEqual(supplied,expected))return null;
  try{
    const v=JSON.parse(Buffer.from(data,'base64url').toString('utf8'));
    if(!v||v.sid!==fingerprint(session)||!Number.isSafeInteger(v.exp)||v.exp<Date.now()||!pilotName(v.pilot)||
       nat(v.before)===null||nat(v.after,EDIT_MAX)===null||v.before===v.after||!reasonText(v.reason)||
       !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(v.req))return null;
    return v;
  }catch{return null;}
}
function walletProblem(fetchResult,res,render){
  if(denied(fetchResult))return send(res,403,render.forbidden());
  if(fetchResult.status===404||fetchResult.data?.code==='PT404')return send(res,404,'No se encontró ese piloto.','text/plain; charset=utf-8');
  if(fetchResult.data?.code==='55P03')return send(res,409,'Hay una partida guardando resultados. Vuelve a consultar el saldo y reintenta.','text/plain; charset=utf-8');
  if(fetchResult.status===409||['PT409','40001'].includes(fetchResult.data?.code))return send(res,409,'El saldo cambió o esta confirmación ya no es válida. Vuelve al panel y consulta el saldo antes de repetir.','text/plain; charset=utf-8');
  if(fetchResult.status===400||fetchResult.data?.code==='22023')return send(res,400,'No se pudo validar el ajuste. No se modificó el saldo.','text/plain; charset=utf-8');
  return send(res,503,'No se pudo consultar o guardar el saldo. Comprueba el saldo antes de reintentar.','text/plain; charset=utf-8');
}
async function handleWallet({req,res,q,route,render,fetcher,getConfig}){
  const isPost=route!=='neons', expectedMethod=isPost?'POST':'GET';
  if(req.method!==expectedMethod){res.setHeader('Allow',expectedMethod);return send(res,405,'Método no permitido.','text/plain; charset=utf-8');}
  const token=cookie(req);
  if(!token)return isPost?send(res,401,'Inicia sesión.','text/plain; charset=utf-8'):redirect(res,'/admin');
  if(isPost&&!trustedPost(req))return send(res,403,render.forbidden());
  const key=publishable(getConfig()), secret=confirmationSecret();
  if(!key||!secret)return send(res,503,'La edición de neones no está disponible.','text/plain; charset=utf-8');
  const getBalance=p=>remote(fetcher,key,'/rest/v1/rpc/neon_admin_get_neons',{p_pilot:p},token);
  if(route==='neons'){
    const pilot=pilotName(q.pilot);if(!pilot)return send(res,400,'Selecciona un piloto válido.','text/plain; charset=utf-8');
    const result=await getBalance(pilot);if(!result.ok)return walletProblem(result,res,render);
    const neons=nat(result.data?.neons);
    if(neons===null)return send(res,503,'El saldo actual no se puede editar desde este panel.','text/plain; charset=utf-8');
    return send(res,200,render.editNeons({pilot,neons}));
  }
  const f=await editForm(req);
  if(!f)return send(res,400,'Formulario no válido.','text/plain; charset=utf-8');
  if(route==='neons-preview'){
    const pilot=pilotName(f.pilot), before=nat(f.current), after=nat(f.new_balance,EDIT_MAX), reason=reasonText(f.reason);
    if(!pilot||before===null||after===null||!reason)return send(res,400,'Introduce un saldo y un motivo válidos.','text/plain; charset=utf-8');
    const result=await getBalance(pilot);if(!result.ok)return walletProblem(result,res,render);
    const real=nat(result.data?.neons);
    if(real===null)return send(res,503,'El saldo actual no se puede editar desde este panel.','text/plain; charset=utf-8');
    if(real!==before)return send(res,409,render.editNeons({pilot,neons:real,error:'El saldo ha cambiado. Revisa el valor actual antes de repetir.'}));
    if(before===after)return send(res,400,render.editNeons({pilot,neons:real,error:'El saldo nuevo debe ser distinto.'}));
    return send(res,200,render.confirmNeons({pilot,before,after,reason,token:authTicket(secret,token,{pilot,before,after,reason})}));
  }
  const verified=ticketFields(secret,token,f.ticket);
  if(!verified)return send(res,400,'Confirma el ajuste de nuevo desde el formulario.','text/plain; charset=utf-8');
  const result=await remote(fetcher,key,'/rest/v1/rpc/neon_admin_set_neons',{
    p_pilot:verified.pilot,p_expected:verified.before,p_new:verified.after,p_reason:verified.reason,p_request:verified.req
  },token);
  if(!result.ok)return walletProblem(result,res,render);
  return send(res,200,render.neonsSaved({pilot:verified.pilot,before:verified.before,after:verified.after}));
}

function createHandler({fetcher=globalThis.fetch,getConfig=config,render=shell, account=process.env.NEON_ADMIN_ACCOUNT, readAsset=(name)=>fs.readFile(path.join(__dirname,'..','admin-assets','lab',name))}={}){
  return async function(req,res){
    browserHeaders(res);
    try{
      if(req.headers.host!==HOST){return send(res,404,'No encontrado.','text/plain; charset=utf-8');}
      const q=query(req), route=typeof q.view==='string'?q.view:'';
      if(!routeSet.has(route))return send(res,404,'No encontrado.','text/plain; charset=utf-8');
      if(route==='neons'||route.startsWith('neons-'))return await handleWallet({req,res,q,route,render,fetcher,getConfig});
      if(['login','logout'].includes(route)){
        if(req.method!=='POST'){res.setHeader('Allow','POST');return send(res,405,'Método no permitido.','text/plain; charset=utf-8');}
        if(!trustedPost(req))return send(res,403,render.forbidden());
        if(route==='logout'){setCookie(res,'',0);return redirect(res,'/admin');}
        const pass=await credentials(req);
        if(typeof pass!=='string'||pass.length<16||pass.length>128)return send(res,400,render.login({error:'Usa la contraseña de administrador configurada en el laboratorio privado.'}));
        if(typeof account!=='string'||!/^[a-z0-9._-]{3,48}@[a-z0-9.-]{3,100}$/i.test(account))return send(res,503,render.login({error:'No se pudo conectar con la cuenta de administración.'}));
        const key=publishable(getConfig());
        if(!key)return send(res,503,render.login({error:'No se pudo conectar con la cuenta de administración.'}));
        const auth=await remote(fetcher,key,'/auth/v1/token?grant_type=password',{email:account,password:pass});
        if(auth.status===429)return send(res,429,render.login({error:'Demasiados intentos. Espera un momento antes de volver a probar.'}));
        const token=auth.data?.access_token;
        if(!auth.ok||typeof token!=='string'||token.length>=3800||!JWT.test(token)||auth.data?.user?.email!==account)return send(res,401,render.login({error:'No se pudo iniciar sesión.'}));
        const permission=await roleCheck(fetcher,key,token);
        if(denied(permission))return send(res,403,render.forbidden());
        if(!permission.ok)return send(res,503,render.login({error:'El panel no está disponible en este momento.'}));
        const age=Math.min(900,Math.max(0,Number(auth.data.expires_in)||0));
        if(!Number.isFinite(age)||age<1)return send(res,401,render.login({error:'La sesión no se pudo validar.'}));
        setCookie(res,token,Math.floor(age));return redirect(res,'/admin');
      }
      if(req.method!=='GET'){res.setHeader('Allow','GET');return send(res,405,'Método no permitido.','text/plain; charset=utf-8');}
      if(route==='asset'&&(typeof q.file!=='string'||!LAB_FILES.has(q.file)))return send(res,404,'No encontrado.','text/plain; charset=utf-8');
      const token=cookie(req);
      if(!token)return route==='home'?send(res,200,render.login({})):route==='asset'?send(res,401,'Inicia sesión.','text/plain; charset=utf-8'):redirect(res,'/admin');
      const key=publishable(getConfig());
      if(!key)return send(res,503,'No se pudo conectar con la cuenta de administración.','text/plain; charset=utf-8');
      const filter=typeof q.q==='string'?q.q.trim().slice(0,24):'';
      const offset=typeof q.offset==='string'&&/^\d{1,5}$/.test(q.offset)?Math.min(50000,Number(q.offset)):0;
      const permission=await roleCheck(fetcher,key,token,route==='panel'?filter:PROBE,route==='panel'?offset:0);
      if(denied(permission)){setCookie(res,'',0);return route==='home'?send(res,200,render.login({error:'Inicia sesión de nuevo.'})):send(res,403,render.forbidden());}
      if(!permission.ok)return send(res,503,'El panel no está disponible en este momento.','text/plain; charset=utf-8');
      if(route==='panel'){
        const {pilots,runs}=permission.data;
        const editable=confirmationSecret()&&await remote(fetcher,key,'/rest/v1/rpc/neon_admin_can_edit_neons',{},token).catch(()=>null);
        return send(res,200,render.panel({pilots:Array.isArray(pilots)?pilots:[],runs:Array.isArray(runs)?runs:[],filter,offset,canEditNeons:editable?.ok===true&&editable.data===true}));
      }
      if(route==='lab'||route==='asset'){
        res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; connect-src 'none'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'");
        const file=route==='lab'?'index.html':q.file;
        const content=await readAsset(file);
        return send(res,200,content,route==='lab'?'text/html; charset=utf-8':LAB_FILES.get(file));
      }
      return send(res,200,render.home());
    }catch{
      return send(res,503,'El área privada no está disponible en este momento.','text/plain; charset=utf-8');
    }
  };
}
module.exports=createHandler();
module.exports.createHandler=createHandler;
