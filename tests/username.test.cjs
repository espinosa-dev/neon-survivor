const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const src = readFileSync(join(__dirname, '../public/online/cloud.js'), 'utf8');
const sandbox = { URL, document: { currentScript: { src: 'https://example.com/cloud.js' } }, window: {}, setTimeout() { } };
vm.runInNewContext(src.replace(/\}\)\(\);\s*$/, 'window.test={pilotName,pilotLogin};})();'), sandbox);
const { pilotName, pilotLogin } = sandbox.window.test;
test('canonical username and reserved identifier', () => {
    assert.equal(pilotName(' PiLoTo_7 '), 'piloto_7');
    assert.equal(pilotLogin(pilotName('PiLoTo_7')), 'piloto_7@pilots.neon-survivor.example.com');
});
test('rejects real email, spaces, short identifiers and punctuation', () => {
    for (const bad of ['pilot@example.com', 'a b', 'ab', 'øops', '__x', 'pilot+bonus', 'x'.repeat(25)]) assert.throws(() => pilotName(bad));
});
test('config returns an optional form id, not a destination address', () => {
    const api = require('../api/config');
    const old = process.env.NEON_SUPPORT_FORM_ID;
    try {
        for (const [input, expected] of [['validForm12', 'validForm12'], ['wrong@example.com', '']]) {
            process.env.NEON_SUPPORT_FORM_ID = input;
            api({ method: 'GET' }, { setHeader() { }, status() { return this }, json(body) { assert.equal(body.supportFormId, expected) } });
        }
    } finally { if (old === undefined) delete process.env.NEON_SUPPORT_FORM_ID; else process.env.NEON_SUPPORT_FORM_ID = old }
});
