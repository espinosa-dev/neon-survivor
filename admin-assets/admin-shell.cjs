'use strict';
// Hosted admin presentation only. Authorization and data fetching happen on the server.
const ESCAPE = {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ESCAPE[ch]);
const cell = value => esc(typeof value === 'string' || typeof value === 'number' ? value : '—');
const safeNum = value => (typeof value === 'number' || (typeof value === 'string' && value.trim() !== '')) && Number.isFinite(Number(value)) ? Number(value) : null;
const number = value => {const n = safeNum(value);return n === null ? '—' : new Intl.NumberFormat('es-ES',{useGrouping:'always',maximumFractionDigits:2}).format(n);};
const duration = value => {
  const n=safeNum(value);
  if(n===null || n<0)return '—';
  const rounded=Math.floor(n), seconds=String(rounded%60).padStart(2,'0');
  return Math.floor(rounded/60)+':'+seconds;
};
const date = value => {
  if(typeof value !== 'string' || !value) return '—';
  const parsed=new Date(value);
  if(Number.isNaN(parsed.getTime()))return '—';
  return new Intl.DateTimeFormat('es-ES',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Madrid'}).format(parsed);
};
const CSS = `
:root{color-scheme:dark;--bg:#060b16;--paper:#0e192c;--dark:#080e1a;--line:#354d64;--cyan:#83f5df;--ink:#eefbff;--muted:#aec6dc;--warn:#ffd29b;--purple:#cab6ff;font:15px/1.5 ui-monospace,Consolas,monospace}
*,*::before,*::after{box-sizing:border-box}
body{margin:0;min-height:100vh;background:radial-gradient(ellipse at 87% -10%,#302048,transparent 37rem),radial-gradient(ellipse at 0% 40%,#122a39,transparent 42rem),var(--bg);color:var(--ink)}
a{color:var(--cyan);text-underline-offset:.2em}
a:hover{color:#d8fff8}
a:focus-visible,button:focus-visible,input:focus-visible{outline:2px solid #ecfbff;outline-offset:3px}
main,.top-inner{width:min(1160px,100% - 32px);margin:auto}
main{padding:42px 0 64px}
body.auth main{width:min(495px,100% - 32px);padding-top:clamp(34px,10vh,110px)}
header.top{border-bottom:1px solid var(--line);background:#0b1528f7}
.top-inner{min-height:60px;display:flex;align-items:center;justify-content:space-between;gap:12px}
.brand{font-size:.82rem;font-weight:900;letter-spacing:.13em;text-transform:uppercase;text-decoration:none}
.nav{display:flex;align-items:center;flex-wrap:wrap;justify-content:flex-end;gap:14px;font-size:.80rem}
.nav form{margin:0}
.skip{position:absolute;z-index:2;top:10px;left:10px;padding:8px 11px;background:var(--dark);transform:translateY(-200%)}
.skip:focus{transform:none}
.kicker{margin:0 0 5px;color:var(--cyan);font-size:.72rem;letter-spacing:.13em;text-transform:uppercase;font-weight:900}
h1,h2{line-height:1.13}
h1{margin:0;font-size:clamp(1.7rem,5vw,3rem);text-transform:uppercase;overflow-wrap:anywhere}
h2{font-size:clamp(1.12rem,2.4vw,1.35rem);margin:.1rem 0 .45rem}
.intro{color:var(--muted);max-width:65ch}
.box{padding:clamp(17px,4vw,30px);border:1px solid var(--line);background:var(--paper);box-shadow:4px 4px var(--dark)}
.auth .box{border-top:3px solid var(--cyan)}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:15px;margin-top:22px}
.action,.secondary{display:inline-flex;align-items:center;justify-content:center;min-height:41px;padding:9px 13px;border:1px solid var(--cyan);color:#082126;background:var(--cyan);box-shadow:2px 3px #040810;font:.83rem/1.2 ui-monospace,Consolas,monospace;font-weight:900;text-transform:uppercase;text-decoration:none;cursor:pointer}
.action:hover{background:#c9fff1;color:#082126}
.secondary{background:#152741;color:var(--ink);border-color:#6289a5;text-transform:none}
.secondary:hover{background:#244367;color:var(--ink)}
form.stack{display:grid;gap:9px;margin-top:19px}
label{font-weight:800}
input{display:block;width:100%;min-width:0;padding:9px 11px;background:var(--dark);color:var(--ink);border:1px solid #7292ab;font:inherit}
input::placeholder{color:var(--muted)}
.stack .action{justify-self:start;margin-top:5px}
.notice{color:var(--warn);border-left:3px solid var(--warn);padding:9px 12px;background:#301f24}
.readonly{display:inline-block;padding:3px 7px;border:1px solid #9b84cb;color:var(--purple);font-size:.72rem;letter-spacing:.1em;text-transform:uppercase}
.filters{display:grid;grid-template-columns:minmax(0,370px) auto;align-items:end;justify-content:start;gap:9px;margin-top:20px}
.filters label{display:grid;gap:4px}
.section{margin-top:24px}
.table-scroll{overflow:auto;border:1px solid var(--line);background:var(--paper);max-width:100%}
table{width:100%;border-spacing:0;border-collapse:collapse;font-size:.84rem;text-align:left}
caption{text-align:left;padding:10px;color:var(--muted)}
th,td{padding:10px 11px;border-bottom:1px solid #2c4359;vertical-align:top}
th{background:#172a42;color:var(--cyan);white-space:nowrap}
tbody tr:last-child td{border-bottom:0}
tbody tr:hover{background:#16233a}
td{overflow-wrap:anywhere}
.pager{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-top:13px;font-size:.82rem;color:var(--muted)}
.neons-detail{display:grid;grid-template-columns:minmax(90px,130px) minmax(0,1fr);column-gap:12px;row-gap:7px;max-width:62ch}.neons-detail dt{color:var(--muted)}.neons-detail dd{margin:0;overflow-wrap:anywhere;font-weight:800}
@media(max-width:600px){.top-inner{align-items:flex-start;padding:12px 0}.nav{gap:9px}.grid{grid-template-columns:1fr}.filters{grid-template-columns:minmax(0,1fr) auto}th,td{padding:7px 8px}}
`;
function layout(title, content, authenticated = false) {
  const nav = authenticated ? '<nav class="nav" aria-label="Administración"><a href="/admin">Inicio</a><a href="/admin/lab">Laboratorio</a><a href="/admin/panel">Datos reales</a><form method="post" action="/admin/logout"><button class="secondary" type="submit">Cerrar sesión</button></form></nav>' : '<a href="/">Volver al juego</a>';
  return '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>'+esc(title)+' · Neon Survivor</title><style>'+CSS+'</style></head><body'+(authenticated?'':' class="auth"')+'><a class="skip" href="#contenido">Saltar al contenido</a><header class="top"><div class="top-inner"><a class="brand" href="/">NEON SURVIVOR</a>'+nav+'</div></header><main id="contenido">'+content+'</main></body></html>';
}
function login({error}={}) {
  const failure=error?'<p class="notice" role="alert">No se pudo iniciar sesión. Comprueba la clave e inténtalo de nuevo.</p>':'';
  return layout('Acceso administrativo','<section class="box"><p class="kicker">Acceso restringido</p><h1>Administración</h1><p class="intro">Introduce la clave para continuar.</p><p class="intro">El primer acceso requiere configurar una clave desde el equipo autorizado del propietario.</p>'+failure+'<form class="stack" method="post" action="/admin/login"><label for="password">Clave de acceso</label><input id="password" name="password" type="password" autocomplete="current-password" minlength="16" maxlength="128" required><button class="action" type="submit">Entrar</button></form></section>');
}
function home() {
  return layout('Administración','<p class="kicker">Centro de control</p><h1>Administración</h1><p class="intro">El laboratorio y las partidas reales están separados. Las pruebas no modifican cuentas ni puntuaciones públicas.</p><div class="grid"><section class="box"><p class="kicker">Entorno aislado</p><h2>Laboratorio</h2><p class="intro">Abre una partida de prueba con la consola de comandos.</p><a class="action" href="/admin/lab">Abrir laboratorio</a></section><section class="box"><p class="kicker">Producción</p><h2>Datos reales</h2><p class="intro">Consulta perfiles públicos y partidas de producción. La clasificación y las partidas son de solo lectura.</p><a class="action" href="/admin/panel">Ver datos reales</a></section></div>',true);
}
function forbidden() {
  return layout('Acceso no disponible','<section class="box"><p class="kicker">Acceso restringido</p><h1>Acceso no disponible</h1><p class="intro">No puedes acceder a este recurso. Si ya tenías una sesión abierta, vuelve a iniciar sesión.</p><a class="action" href="/admin/login">Volver al acceso</a></section>');
}
function table(label, columns, rows, empty) {
  const header='<thead><tr>'+columns.map(([name])=>'<th scope="col">'+esc(name)+'</th>').join('')+'</tr></thead>';
  const body='<tbody>'+(rows.length?rows.map(row=>'<tr>'+columns.map(([,render])=>'<td>'+render(row)+'</td>').join('')+'</tr>').join(''):'<tr><td colspan="'+columns.length+'">'+esc(empty)+'</td></tr>')+'</tbody>';
  return '<div class="table-scroll" role="region" aria-label="'+esc(label)+'" tabindex="0"><table><caption>'+esc(label)+'</caption>'+header+body+'</table></div>';
}
const pilotColumns = [
  ['Piloto',p=>cell(p.pilot)],
  ['Partidas',p=>cell(number(p.runs))],
  ['Mejor tiempo',p=>cell(duration(p.best_time))],
  ['Mejor puntuación',p=>cell(number(p.best_score))],
];
const runColumns = [
  ['Piloto',r=>cell(r.pilot)],
  ['Modo',r=>cell(({solo:'Solitario',local:'Cooperativo local',lan:'LAN',cloud:'En línea'})[r.run_mode] ?? r.run_mode)],
  ['Resultado',r=>cell(r.run_abandoned===true?'Retirada':r.run_won===true?'Victoria':r.run_won===false?'Derrota':null)],
  ['Tiempo',r=>cell(duration(r.run_seconds))],
  ['Puntuación',r=>cell(number(r.run_score))],
  ['Bajas',r=>cell(number(r.run_kills))],
  ['La Eternidad',r=>cell(duration(r.eternity_defeated_at))],
  ['Fecha',r=>cell(date(r.submitted_at))],
];
function panel({pilots=[],runs=[],filter='',offset=0,limit=40,hasNext,canEditNeons=false}={}) {
  const q=typeof filter==='string'?filter.slice(0,120):'';
  const step=Math.max(1,Math.min(100,Math.trunc(safeNum(limit)??40)));
  const start=Math.max(0,Math.min(50000,Math.trunc(safeNum(offset)??0)));
  const pilotRows=Array.isArray(pilots)?pilots.filter(row=>row&&typeof row==='object').slice(0,step):[];
  const runRows=Array.isArray(runs)?runs.filter(row=>row&&typeof row==='object').slice(0,step):[];
  const pages=next=>esc('/admin/panel?'+new URLSearchParams({q,offset:String(next)}).toString());
  const back=start>0?'<a class="secondary" rel="prev" href="'+pages(Math.max(0,start-step))+'">Anterior</a>':'';
  const forward=start+step<=50000 && (hasNext ?? (pilotRows.length===step || runRows.length===step))?'<a class="secondary" rel="next" href="'+pages(start+step)+'">Siguiente</a>':'';
  return layout('Datos reales','<p class="kicker">Administración</p><h1>Datos reales</h1><p><span class="readonly">'+(canEditNeons===true?'Ajustes de neones':'Solo lectura')+'</span></p><p class="intro">Perfiles y partidas de producción. Las partidas y la clasificación son de solo lectura.</p><form class="filters" method="get" action="/admin/panel"><label>Buscar piloto<input type="search" name="q" maxlength="120" value="'+esc(q)+'"></label><button class="action" type="submit">Buscar</button></form><section class="section"><h2>Perfiles de piloto</h2>'+table('Perfiles encontrados',canEditNeons===true?[...pilotColumns,['Neones',row=>neonsLink(row.pilot)]]:pilotColumns,pilotRows,'No se encontraron perfiles para esta búsqueda.')+'</section><section class="section"><h2>Partidas registradas</h2>'+table('Partidas encontradas',runColumns,runRows,'No se encontraron partidas para esta búsqueda.')+'</section><nav class="pager" aria-label="Paginación">'+back+'<span>Página '+number(Math.floor(start/step)+1)+'</span>'+forward+'</nav>',true);
}
const MAX_NEONS=1_000_000_000;
const toBalance=value=>{
  const n=safeNum(value);
  return Number.isInteger(n) && n>=0 && n<=MAX_NEONS?n:null;
};
const neonsUrl=pilot=>esc('/admin/neons?'+new URLSearchParams({pilot:String(pilot??'')}).toString());
function neonsLink(pilot) {
  if(typeof pilot!=='string' || !pilot.trim())return '—';
  return '<a href="'+neonsUrl(pilot)+'" aria-label="Editar neones de '+esc(pilot)+'">Editar neones</a>';
}
function editNeons({pilot,neons,error}={}) {
  const balance=toBalance(neons);
  const issue=error?(typeof error==='string'?error:'No se pudo preparar el cambio. Revisa los datos e inténtalo de nuevo.'):'';
  const notice=issue?'<p class="notice" role="alert">'+esc(issue)+'</p>':'';
  return layout('Editar neones','<p class="kicker">Datos reales</p><h1>Editar neones</h1><p class="intro">Piloto: <strong>'+cell(pilot)+'</strong>. Saldo actual: <strong>'+cell(number(balance))+'</strong>.</p><section class="box">'+notice+'<p class="intro">Introduce el saldo total que debe quedar. Todavía no se aplicará ningún cambio.</p><form class="stack" method="post" action="/admin/neons/preview"><input type="hidden" name="pilot" value="'+esc(pilot)+'"><input type="hidden" name="current" value="'+(balance??'')+'"><label for="new_balance">Nuevo saldo total</label><input id="new_balance" name="new_balance" type="number" inputmode="numeric" min="0" max="1000000000" step="1" value="'+(balance??'')+'" required><label for="reason">Motivo del ajuste</label><input id="reason" name="reason" type="text" maxlength="180" required><div class="pager"><button class="action" type="submit">Revisar cambio</button><a class="secondary" href="/admin/panel">Cancelar</a></div></form></section>',true);
}
function neonsDetails(pilot,before,after,reason) {
  return '<dl class="neons-detail"><dt>Piloto</dt><dd>'+cell(pilot)+'</dd><dt>Saldo anterior</dt><dd>'+cell(number(toBalance(before)))+' neones</dd><dt>Nuevo saldo</dt><dd>'+cell(number(toBalance(after)))+' neones</dd>'+(reason!==undefined?'<dt>Motivo</dt><dd>'+cell(reason)+'</dd>':'')+'</dl>';
}
function confirmNeons({pilot,before,after,reason,token}={}) {
  return layout('Confirmar ajuste de neones','<p class="kicker">Revisión antes de guardar</p><h1>Confirmar ajuste</h1><section class="box section"><p class="intro">Al confirmar se cambiará el saldo real de este piloto. La clasificación y las partidas no se modifican.</p>'+neonsDetails(pilot,before,after,reason)+'<form class="pager" method="post" action="/admin/neons/commit"><input type="hidden" name="ticket" value="'+esc(token)+'"><button class="action" type="submit">Confirmar cambio de saldo</button><a class="secondary" href="'+neonsUrl(pilot)+'">Cancelar</a></form></section>',true);
}
function neonsSaved({pilot,before,after}={}) {
  return layout('Saldo actualizado','<p class="kicker">Cambio guardado</p><h1>Saldo actualizado</h1><section class="box section">'+neonsDetails(pilot,before,after)+'<a class="action" href="/admin/panel">Volver a datos reales</a></section>',true);
}
module.exports = {login,home,panel,forbidden,editNeons,confirmNeons,neonsSaved};
