const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const assert = require('node:assert/strict');
const { test } = require('node:test');
test('locker entry points to an owned-only skin inventory', () => {
    const html = readFileSync(join(__dirname, '../public/index.html'), 'utf8');
    const js = readFileSync(join(__dirname, '../public/ui/hangar.js'), 'utf8');
    assert.match(html, /data-panel="locker"/);
    assert.match(js, /owned=Object\.entries\(SKINS\)\.filter\(\(\[id\]\)=>p\.skins\.includes\(id\)\)/);
});
