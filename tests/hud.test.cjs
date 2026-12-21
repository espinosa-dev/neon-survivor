'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '../public/game/game.js'), 'utf8');
const geometry = source.slice(source.indexOf('    function markerPlacement('), source.indexOf('    function paintPortalMarker('));
const place = vm.runInNewContext(geometry + '\nmarkerPlacement', {
    cl: (v, min, max) => Math.max(min, Math.min(max, v))
});

test('marker projects all bearings into the playfield above the skill deck', () => {
    for (const [w, h, deckTop] of [[1280, 800, 700], [420, 800, 650], [190, 320, 236], [640, 380, 264]]) {
        const labelW = Math.min(w - 18, 184), labelH = 26;
        for (const [dx, dy] of [[2, 0], [1, 3], [0, 4], [-1, 2], [-3, 0], [-4, -2], [0, -4], [4, -3]]) {
            const result = place(w/2 + dx*w, h/2 + dy*h, w, h, labelW, labelH, deckTop, 51);
            assert.equal(result.directional, true);
            assert.ok(result.x - labelW / 2 >= 0);
            assert.ok(result.x + labelW / 2 <= w);
            assert.ok(result.y - labelH / 2 >= 0);
            assert.ok(result.y + labelH / 2 < deckTop);
        }
    }
});

test('an in-bounds point keeps its floating label; below the deck switches to direction', () => {
    const visible = place(400, 250, 800, 600, 150, 26, 490, 51);
    assert.equal(visible.directional, false);
    assert.equal(visible.y, 199);
    const low = place(400, 565, 800, 600, 150, 26, 490, 51);
    assert.equal(low.directional, true);
    assert.ok(low.y + 13 < 490);
});
