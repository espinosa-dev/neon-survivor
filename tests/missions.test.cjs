'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../public/ui/missions.js');

const d = s => Date.parse(s);
const fri = d('2026-12-11T12:00:00Z');
const sat = d('2026-12-12T00:00:00Z');
const sun = d('2026-12-13T23:59:59Z');
const mon = d('2026-12-14T00:00:00Z');
const daily = rows => rows.filter(r => r.period === 'daily');
const weekly = rows => rows.filter(r => r.period === 'weekly');

test('UTC: rotating daily IDs at midnight, weekly ID changes only on Monday', () => {
  const f = M.view({}, fri), s = M.view({}, sat), m = M.view({}, mon);
  assert.equal(f.length, 4);
  assert.deepEqual(daily(f).map(x => [x.metric, x.goal, x.reward]), [['kills', 25, 80], ['rifts', 1, 110]]);
  assert.ok(daily(f).every(row => row.starts.startsWith('2026-12-11') && row.ends.startsWith('2026-12-12')));
  assert.deepEqual(weekly(f), weekly(s));
  assert.deepEqual(weekly(f), weekly(M.view({}, sun)));
  assert.notDeepEqual(daily(f).map(row => row.metric), daily(s).map(row => row.metric));
  assert.notDeepEqual(weekly(f).map(row => row.metric), weekly(m).map(row => row.metric));
  assert.ok(weekly(m).every(row => row.starts.startsWith('2026-12-14')));
});

test('Guest progress is scoped, caps on the card, and reward can be claimed only once across reload', () => {
  let ledger = M.addRun({}, { time: 40, kills: 16, rifts: 0 }, fri);
  ledger = M.addRun(ledger, { time: 80, kills: 10, rifts: 1 }, fri);
  const day = daily(M.view(ledger, fri)), week = weekly(M.view(ledger, fri));
  assert.ok(day.every(row => row.progress === row.goal));
  assert.ok(week.every(row => row.progress > 0));
  const card = day.find(row => row.metric === 'kills');
  assert.equal(M.claim(ledger, card.id, fri), 80);
  assert.equal(M.claim(ledger, card.id, fri), 0);
  ledger = M.cleanLedger(JSON.parse(JSON.stringify(ledger)));
  assert.equal(M.claim(ledger, card.id, fri), 0);
  assert.equal(M.claim(ledger, card.id, sat), 0);
  assert.ok(daily(M.view(ledger, sat)).every(row => row.progress === 0 && !row.claimed));
  assert.deepEqual(weekly(M.view(ledger, sat)), week);
  assert.ok(weekly(M.view(ledger, mon)).every(row => row.progress === 0 && !row.claimed));
});

test('Remote contract display rejects stale and invalid rows', () => {
  const cards = M.view({}, fri);
  assert.equal(M.remote([...cards, { id: 'all', period: '__proto__', metric: 'time' }], fri).length, 4);
  assert.equal(M.remote(cards, sat).length, 2);
  assert.equal(M.remote(cards, mon).length, 0);
  assert.deepEqual(M.remote(null, fri), []);
});

test('run payout increases at survival milestones and ignores eternity damage', () => {
  assert.equal(M.runReward({time:8,kills:4,rifts:1}),76);
  assert.equal(M.runReward({time:1199,kills:300}),1199);
  assert.equal(M.runReward({time:1200,kills:300}),1550);
  assert.equal(M.runReward({time:1200,kills:300,rifts:2}),1690);
  assert.equal(M.runReward({time:1200,kills:300,rifts:2,eternityDamage:1e8}),1690);
  assert.equal(M.runReward({time:1200}),1400);
  assert.equal(M.runReward({time:28800,kills:350000,rifts:3000}),3000);
});
