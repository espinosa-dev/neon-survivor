/* Contratos diarios/semanales. Catálogo sincronizado con recurring_catalog() de Supabase. */
(function (root) {
  'use strict';
  const DAY = 864e5, MONDAY = Date.UTC(1970, 0, 5);
  const iso = ms => new Date(ms).toISOString().slice(0, 10);
  const mod = (x, n) => ((x % n) + n) % n;
  const catalog = {
    daily: [['kills', 25, 80], ['time', 120, 90], ['rifts', 1, 110]],
    weekly: [['kills', 180, 200], ['time', 900, 240], ['rifts', 4, 270], ['runs', 8, 220]]
  };
  const metrics = ['kills', 'rifts', 'runs', 'time'];
  const count = v => Math.max(0, Math.min(Number.MAX_SAFE_INTEGER, Math.floor(Number(v) || 0)));
  // Must match the server run_reward(): the time milestones stack, independent of damage ranking.
  function runReward(result = {}) {
    const time = count(result.time), kills = count(result.kills), rifts = count(result.rifts);
    const milestones = (time >= 300 ? 100 : 0) + (time >= 600 ? 150 : 0) +
      (time >= 900 ? 200 : 0) + (time >= 1200 ? 350 : 0);
    return Math.min(3000, Math.floor(time / 2) + Math.floor(kills / 2) + rifts * 70 + milestones);
  }
  const validKey = /^(daily|weekly):\d{4}-\d{2}-\d{2}$/;
  function cleanLedger(source) {
    if (!source || typeof source !== 'object') return {};
    return Object.fromEntries(Object.entries(source).filter(([key, data]) => validKey.test(key) && data && typeof data === 'object')
      .sort((a, b) => b[0].slice(-10).localeCompare(a[0].slice(-10))).slice(0, 42).map(([key, data]) => [
        key, { ...Object.fromEntries(metrics.map(m => [m, count(data[m])])),
          claimed: Array.isArray(data.claimed) ? [...new Set(data.claimed.filter(m => metrics.includes(m)))] : [] }
      ]));
  }
  function windows(now = Date.now()) {
    const day = Math.floor(Number(now) / DAY), today = day * DAY;
    const monday = today - mod(new Date(today).getUTCDay() + 6, 7) * DAY;
    return {
      daily: { start: today, end: today + DAY, index: day },
      weekly: { start: monday, end: monday + 7 * DAY, index: (monday - MONDAY) / (7 * DAY) }
    };
  }
  function view(ledger, now = Date.now()) {
    const details = windows(now);
    return Object.entries(catalog).flatMap(([period, rows]) => {
      const w = details[period], key = period + ':' + iso(w.start), progress = ledger[key] || {};
      const rotation = mod(w.index, rows.length);
      return rows.filter((_, i) => mod(i - rotation, rows.length) < 2)
        .map(([metric, goal, reward]) => ({
          id: key + ':' + metric, period, metric, goal, reward, progress: Math.min(goal, count(progress[metric])),
          claimed: !!progress.claimed?.includes(metric), starts: new Date(w.start).toISOString(), ends: new Date(w.end).toISOString()
        })).sort((a, b) => a.metric.localeCompare(b.metric));
    });
  }
  function addRun(ledger, run, now = Date.now()) {
    const current = windows(now);
    for (const [period, w] of Object.entries(current)) {
      const key = period + ':' + iso(w.start);
      const old = ledger[key] || { runs: 0, kills: 0, time: 0, rifts: 0, claimed: [] };
      ledger[key] = { runs: count(old.runs + 1), kills: count(old.kills + count(run.kills)),
        time: count(old.time + count(run.time)), rifts: count(old.rifts + count(run.rifts)), claimed: old.claimed };
    }
    return cleanLedger(ledger);
  }
  function claim(ledger, id, now = Date.now()) {
    const mission = view(ledger, now).find(row => row.id === id);
    if (!mission || mission.claimed || mission.progress < mission.goal) return 0;
    ledger[mission.id.slice(0, mission.id.lastIndexOf(':'))].claimed.push(mission.metric);
    return mission.reward;
  }
  function remote(input, now = Date.now()) {
    if (!Array.isArray(input)) return [];
    return input.slice(0, 4).filter(row => row && Object.hasOwn(catalog, row.period) && metrics.includes(row.metric)
      && typeof row.id === 'string' && row.id === row.period + ':' + String(row.starts || '').slice(0, 10) + ':' + row.metric
      && Number.isFinite(Date.parse(row.ends)) && Number(now) < Date.parse(row.ends))
      .map(row => ({ id: row.id, period: row.period, metric: row.metric, goal: count(row.goal), reward: count(row.reward),
        progress: Math.min(count(row.goal), count(row.progress)), claimed: row.claimed === true, ends: row.ends, starts: row.starts }))
      .filter(row => row.goal > 0);
  }
  const api = { cleanLedger, view, addRun, claim, remote, runReward };
  if (typeof module !== 'undefined') module.exports = api;
  if (root) root.NeonMissions = api;
})(typeof window !== 'undefined' ? window : null);
