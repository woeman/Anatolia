// Balance check for the historical moments (js/chronicle.js). Plays seeded all-bot campaigns on every map
// with the 'crises' rule off and on, and compares how the games go: length, scores, spread, domination
// wins, revolts, and how often each moment fires and which answers the bots pick.
//   node tests/crisis-balance.js [games per map, default 60]
'use strict';
const fs = require('fs'), path = require('path');
const N = +process.argv[2] || 60;
const src = 'js', rd = f => fs.readFileSync(path.join(__dirname, '..', src, f), 'utf8');
const code = [rd('maps.js'), rd('roster.js'), rd('engine.js'), rd('chronicle.js')].join('\n');
const stubs = `
  const window = {}, document = { addEventListener(){}, querySelector(){ return null; } };
  const localStorage = { getItem(){ return null; }, setItem(){}, removeItem(){} };
  const $ = () => null, esc = s => String(s), toast = () => {}, myTurn = () => false;
  const renderAll = () => {}, renderSetup = () => {}, paint = () => {}, centreOn = () => {}, resize = () => {};
`;
const driver = `
  const picks = [];
  const _choose = crisisChoose;
  crisisChoose = (fi, k) => { const q = S.crisis; const r = _choose(fi, k); if (r) picks.push(S.map + ':' + q.id + ':' + k); return r; };
  return function run(map, seed, crises) {
    let s = seed >>> 0; picks.length = 0;
    RNG = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    newGame({ map, bots: MAPS[map].bots + 1, rounds: 20, diff: 'normal', rules: { crises } });
    advance(true); let guard = 0;
    while (!S.over && guard++ < 5000) advance(false);
    let neg = 0; S.f.forEach(f => { for (const r of RES) if (f.res[r] < 0) neg++; }); S.pv.forEach(v => { if (v.o >= 0 && v.a < 0) neg++; });
    const rk = ranking().map(x => x.s.total);
    return { over: S.over.type, round: S.round, top: rk[0], spread: rk[0] - rk[rk.length - 1], dead: S.f.filter(f => !f.alive).length, rev: S.stats.rev, picks: picks.slice(), neg };
  };
`;
const run = new Function(stubs + code + driver)();
const maps = ['tur', 'irq', 'chn', 'usa', 'jpn', 'irl', 'gbr', 'pak'];
const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
const f1 = x => x.toFixed(1);
const tally = {}; let negs = 0;
console.log('map   | rule | rounds | top score | spread | dominations | houses wiped | revolts | moments/game');
const summary = { off: [], on: [] };
for (const m of maps) for (const on of [false, true]) {
  const rs = []; for (let i = 0; i < N; i++) rs.push(run(m, 1000 + i * 7919, on));
  for (const r of rs) { negs += r.neg; for (const p of r.picks) tally[p] = (tally[p] || 0) + 1; }
  summary[on ? 'on' : 'off'].push(...rs);
  console.log(`${m.padEnd(5)} | ${on ? 'on ' : 'off'}  | ${f1(avg(rs.map(r => r.round))).padStart(6)} | ${f1(avg(rs.map(r => r.top))).padStart(9)} | ${f1(avg(rs.map(r => r.spread))).padStart(6)} | ${String(rs.filter(r => r.over === 'domination').length).padStart(11)} | ${f1(avg(rs.map(r => r.dead))).padStart(12)} | ${f1(avg(rs.map(r => r.rev))).padStart(7)} | ${f1(avg(rs.map(r => r.picks.length))).padStart(5)}`);
}
for (const k of ['off', 'on']) { const rs = summary[k]; console.log(`ALL   | ${k.padEnd(3)}  | ${f1(avg(rs.map(r => r.round))).padStart(6)} | ${f1(avg(rs.map(r => r.top))).padStart(9)} | ${f1(avg(rs.map(r => r.spread))).padStart(6)} | ${String(rs.filter(r => r.over === 'domination').length).padStart(11)} | ${f1(avg(rs.map(r => r.dead))).padStart(12)} | ${f1(avg(rs.map(r => r.rev))).padStart(7)} | ${f1(avg(rs.map(r => r.picks.length))).padStart(5)}`); }
// which answers the bots chose, per moment
const by = {};
for (const [key, n] of Object.entries(tally)) { const [m, id, k] = key.split(':'); (by[m + ':' + id] = by[m + ':' + id] || [0, 0, 0])[+k] += n; }
console.log('\nBot answers per moment (counts for answer 1 / 2 / 3):');
const never = [];
for (const [key, c] of Object.entries(by).sort()) { console.log(`  ${key.padEnd(24)} ${c.join(' / ')}`); }
const ctx = new Function(stubs + code + 'return CHRONICLE;')();
for (const [m, list] of Object.entries(ctx)) for (const c of list) { const t = by[m + ':' + c.id]; if (!t) never.push(`${m}:${c.id} never fired`); else c.o.forEach((o, k) => { if (!t[k]) never.push(`${m}:${c.id} answer ${k + 1} (${o.t}) never chosen`); }); }
console.log(never.length ? '\nNot seen:\n  ' + never.join('\n  ') : '\nEvery answer was chosen at least once.');
console.log(negs ? `\nINVARIANT ISSUES: ${negs}` : '\nNo negative goods or armies.');
process.exit(negs ? 1 : 0);
