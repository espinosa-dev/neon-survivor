'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {login,home,panel,forbidden,editNeons,confirmNeons,neonsSaved}=require('../admin-assets/admin-shell.cjs');
test('login sends a constrained native POST without revealing server errors',()=>{
  const text=login({error:'server diagnostic <script>alert(1)</script>'});
  assert.match(text,/<form class="stack" method="post" action="\/admin\/login">/);
  assert.match(text,/type="password"[^>]+minlength="16" maxlength="128" required/);
  assert.match(text,/role="alert"/);
  assert.doesNotMatch(text,/server diagnostic|<script|supabase|localhost/);
  assert.match(text,/desde el equipo autorizado del propietario/);
});
test('authenticated home separates the laboratory and production records',()=>{
  const text=home();
  assert.match(text,/href="\/admin\/lab"/);
  assert.match(text,/href="\/admin\/panel"/);
  assert.match(text,/<form method="post" action="\/admin\/logout">/);
  assert.match(text,/La clasificación y las partidas son de solo lectura/);
  assert.doesNotMatch(forbidden(),/admin\/panel|admin\/lab|Cerrar sesión/);
});
test('panel escapes visible values, permits only declared server fields, and encodes pagination',()=>{
  const spoof='" onclick="evil() <svg onload=evil()> &';
  const text=panel({pilots:[{pilot:spoof,runs:15,best_time:2400,best_score:1123456,email:'hidden@example.invalid',secret:'test-token-secret'}],
    runs:[{pilot:spoof,submitted_at:'2026-01-30T09:34:12Z',run_mode:'solo',run_seconds:2418,run_score:1234,run_kills:185,run_won:true,
      run_abandoned:false,eternity_defeated_at:2403,private:'never-render'}],filter:spoof,offset:40,hasNext:true});
  for(const name of ['Solitario','Victoria','40:18','40:03','1.123.456','Página 2'])assert.ok(text.includes(name));
  assert.match(text,/name="q" maxlength="120" value="&quot; onclick=&quot;evil\(\) &lt;svg/);
  assert.match(text,/q=%22\+onclick%3D%22evil%28%29[^"]+&amp;offset=80/);
  assert.match(text,/rel="prev"[^>]+&amp;offset=0/);
  assert.doesNotMatch(text,/<svg|<script|hidden@example\.invalid|test-token-secret|never-render/);
});
test('empty data and bounded offsets do not create an unbounded navigation path',()=>{
  const text=panel({offset:900000,hasNext:true});
  assert.match(text,/No se encontraron perfiles/);
  assert.match(text,/No se encontraron partidas/);
  assert.match(text,/offset=49960/);
  assert.doesNotMatch(text,/rel="next"/);
});

test('Neon edit links appear only when explicitly enabled and encode pilot names',()=>{
  const pilot='Novato " & <tag>';
  assert.doesNotMatch(panel({pilots:[{pilot}]}),/href="\/admin\/neons/);
  assert.doesNotMatch(panel({pilots:[{pilot}],canEditNeons:'true'}),/href="\/admin\/neons/);
  const html=panel({pilots:[{pilot}],canEditNeons:true,runs:[{pilot}]});
  assert.equal((html.match(/href="\/admin\/neons/g)||[]).length,1);
  assert.match(html,/href="\/admin\/neons\?pilot=Novato\+%22\+%26\+%3Ctag%3E"/);
  assert.doesNotMatch(html,/<tag>|name="new_balance"/);
});
test('Neon edit form prepares an exact balance with bounds and no direct write',()=>{
  const text=editNeons({pilot:'<h1 onclick="x">',neons:0,error:'<script>no</script>'});
  assert.match(text,/method="post" action="\/admin\/neons\/preview"/);
  assert.match(text,/name="pilot" value="&lt;h1 onclick=&quot;x&quot;&gt;"/);
  assert.match(text,/name="current" value="0"/);
  assert.match(text,/name="new_balance" type="number" inputmode="numeric" min="0" max="1000000000" step="1" value="0" required/);
  assert.match(text,/name="reason" type="text" maxlength="180" required/);
  assert.doesNotMatch(text,/<script>|\/admin\/neons\/commit/);
});
test('Neon confirmation commits only the escaped signed ticket; saved screen cannot resubmit',()=>{
  const args={pilot:'Refractor & 1',before:488,after:1337,reason:'Texto con <img onerror=x>',token:'ticket"&test'};
  const text=confirmNeons(args);
  assert.match(text,/488 neones/);
  assert.match(text,/1.337 neones/);
  assert.match(text,/Texto con &lt;img onerror=x&gt;/);
  assert.match(text,/method="post" action="\/admin\/neons\/commit"/);
  assert.match(text,/name="ticket" value="ticket&quot;&amp;test"/);
  assert.match(text,/href="\/admin\/neons\?pilot=Refractor\+%26\+1"/);
  assert.equal((text.match(/<input\b/g)||[]).length,1);
  assert.doesNotMatch(text,/<img|name="new_balance"|name="reason"/);
  const done=neonsSaved(args);
  assert.match(done,/Saldo actualizado/);
  assert.doesNotMatch(done,/neons\/commit|ticket&amp;test/);
});
