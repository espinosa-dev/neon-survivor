'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { config } = require('../server/config.cjs');
const api = require('../api/config.js');
const url = 'https://neon-test.supabase.co';
const jwt = role => 'e30.' + Buffer.from(JSON.stringify({ role })).toString('base64url') + '.dummy';
test('only publishable Supabase config reaches browser', () => {
    assert.deepEqual(config({ SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test' }), { url, key: 'sb_publishable_test' });
    assert.equal(config({ SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: jwt('service_role') }), null);
    assert.equal(config({ SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: 'sb_secret_test' }), null);
    assert.equal(config({ SUPABASE_URL: 'https://supabase.co.evil.example', SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test' }), null);
    assert.deepEqual(config({ SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: jwt('anon') }), { url, key: jwt('anon') });
});
test('Vercel exposes only config and marks LAN disabled', () => {
    const res = { headers: {}, setHeader(k, v) { this.headers[k] = v }, status(code) { this.code = code; return this }, json(body) { this.body = body }, end() { } };
    api({ method: 'GET' }, res); assert.equal(res.code, 200); assert.equal(res.headers['Cache-Control'], 'no-store'); assert.equal(res.body.lan, false);
    api({ method: 'POST' }, res); assert.equal(res.code, 405); assert.equal(res.headers.Allow, 'GET');
});
