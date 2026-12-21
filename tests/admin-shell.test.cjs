'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {login,home,panel,forbidden}=require('../admin-assets/admin-shell.cjs');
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
  assert.match(text,/no se puede modificar ni eliminar nada/);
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
