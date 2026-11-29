// Balance check for the computer rivals. Plays many seeded all-bot campaigns on every map and reports,
// per map: how often the house leading at round 8 goes on to win, the winner's margin, domination wins,
// game length, pacts signed and broken, and how a stand-in "player" fares.
// The stand-in is house 0 played by the classic bot (as a fairly steady human would), so with cunning rivals
// on it shows whether the new rivals gang up too hard on one house.
//   node tests/rivals-sim.js [games=40] [classic|cunning|both]
'use strict';
const fs = require('fs'), path = require('path');
const N = +(process.argv[2] || 40), MODE = process.argv[3] || 'both', STRONG = process.argv[4] === 'strong', DIFFI = process.env.DIFF || 'normal';
const src = path.join(__dirname, '..', 'js');
const code = ['maps.js', 'roster.js', 'engine.js'].map(f => fs.readFileSync(path.join(src, f), 'utf8')).join('\n');
let CODE = code; for (const [a, b] of JSON.parse(process.env.PATCH || '[]')) { if (!CODE.includes(a)) throw new Error('patch miss ' + a); CODE = CODE.split(a).join(b); }
const stubs = `
  const window = {}, document = { addEventListener(){}, querySelector(){ return null; } };
  const localStorage = { getItem(){ return null; }, setItem(){}, removeItem(){} };
  const $ = () => null, esc = s => String(s), toast = () => {}, myTurn = () => false;
  const renderAll = () => {}, renderSetup = () => {}, paint = () => {}, centreOn = () => {}, resize = () => {};
`;
const driver = `
  return function run(map, seed, opts) {
    let s = seed >>> 0;
    RNG = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    newGame({ map, bots: Math.min(MAPS[map].houses.length, MAPS[map].bots + 1), rounds: 20, diff: opts.diff || 'normal', rules: opts.rules });
    if (opts.stand) S.f[0].classic = true;
    let coal = 0, turns = 0;
    const step = first => { if (!first && !nextTurn()) return; beginTurn(); turns++; if ((S.coal ?? -1) >= 0) coal++; if (opts.strong && S.turn === 0) { const f = S.f[0]; f.res[RES.reduce((a, r) => f.res[r] < f.res[a] ? r : a, 'F')]++; } if (S.over) return; while (botStep(S.turn) !== null) { } };
    step(true); let guard = 0, lead8 = -1, gap8 = 0;
    while (!S.over && guard++ < 5000) { step(false); if (lead8 < 0 && S.round >= 8) { const r = ranking(); lead8 = r[0].i; gap8 = r[0].s.total - r[1].s.total; } }
    const rk = ranking(), w = S.over.type === 'domination' ? S.over.fi : rk[0].i;
    return { dbg: [lead8, w, rk.map(x=>x.i+":"+x.s.total).join(",")], n: S.f.length, over: S.over.type, round: S.round, winner: w, lead8, gap8, margin: rk[0].s.total - rk[1].s.total, pacts: S.stats.pacts, atk: S.stats.atk, cap: S.stats.cap, coal: coal / turns,  broken: S.stats.broken, alive: S.f.filter(f => f.alive).length, guard };
  };
`;
const run = new Function(stubs + CODE + driver)();
const maps = ['tur', 'irq', 'chn', 'usa', 'jpn', 'irl', 'gbr', 'pak'];
const modes = MODE === 'both' ? ['classic', 'cunning'] : [MODE];
const pct = x => (100 * x).toFixed(0).padStart(3) + '%', avg = (a, k) => a.reduce((s, r) => s + r[k], 0) / a.length;
let stuck = 0;
for (const mode of modes) {
  console.log(`\n=== ${mode} rivals, ${N} games per map, ${DIFFI} difficulty${STRONG ? ', stand-in gets +1 goods a turn' : ''} ===`);
  console.log('map  houses  lead8-wins  margin  dominate  rounds  attacks  pacts  broken  alive  ganged-up  stand-in wins (fair share)');
  for (const m of maps) {
    const rs = [];
    for (let g = 0; g < N; g++) {
      const rules = mode === 'classic' ? { cunning: false } : {};
      const r = run(m, 1000 + g * 7919, { rules, stand: true, strong: STRONG, diff: DIFFI });
      if (r.guard >= 5000) stuck++;
      rs.push(r); if (process.env.DBG && g < 3) console.log(m, r.dbg);
    }
    const n = rs[0].n;
    console.log(`${m}   ${String(n).padStart(4)}     ${pct(rs.filter(r => r.winner === r.lead8).length / N)}     ${avg(rs, 'margin').toFixed(1).padStart(5)}   ${pct(rs.filter(r => r.over === 'domination').length / N)}    ${avg(rs, 'round').toFixed(1).padStart(5)}   ${avg(rs, 'atk').toFixed(0).padStart(5)}  ${avg(rs, 'pacts').toFixed(1).padStart(5)}  ${avg(rs, 'broken').toFixed(1).padStart(5)}  ${avg(rs, 'alive').toFixed(1).padStart(5)}     ${pct(avg(rs, 'coal'))}     ${pct(rs.filter(r => r.winner === 0).length / N)} (${pct(1 / n)})`);
  }
}
console.log(stuck ? `\n${stuck} games never finished` : '\nEvery game finished.');
process.exit(stuck ? 1 : 0);
