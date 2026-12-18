// Balance check for the Crown Race (js/quick.js), with no browser: every house is a bot.
// House 0 stands in for the player (the Crown is set next to it, as it would be next to you).
// Run: node tests/quick-sim.js [games per map]
// Prints, per small map: how often the race ends early on the target, in which round,
// how often house 0 wins, and the crowns the winner held.
const fs = require('fs'), path = require('path');
const js = path.join(__dirname, '..', 'js');
const code = ['maps.js', 'roster.js', 'engine.js', 'chronicle.js', 'quick.js'].map(f => fs.readFileSync(path.join(js, f), 'utf8')).join('\n');
const stubs = `const window={},document={addEventListener(){},querySelector(){return null},createElement(){return {}}};const localStorage={getItem(){return null},setItem(){},removeItem(){}};const $=()=>null,esc=s=>String(s),toast=()=>{},myTurn=()=>false;`;
const driver = `return function run(map, seed) {
  let s = seed >>> 0; RNG = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  loadMap(map); QUICK.newGame({ map, bots: MAPS[map].bots + 1, diff: 'normal' }); S.hi = 0; QUICK.pickPrize();
  advance(true); let g = 0; while (!S.over && g++ < 5000) advance(false);
  const rk = ranking(); const w = S.over.fi !== undefined ? S.over.fi : rk[0].i;
  return { type: S.over.type, round: S.round, w, crowns: S.quick.crowns.slice(), top: rk[0].s.total, target: S.quick.target, np: NP, held: S.quick.history.filter(h => h.h >= 0).length };
}`;
const run = new Function(stubs + code + driver)();
const N = +process.argv[2] || 60;
let bad = 0;
for (const m of ['irq', 'irl', 'chn', 'pak']) {
  const rows = []; for (let k = 0; k < N; k++) rows.push(run(m, k * 7919 + 13));
  const early = rows.filter(r => r.type === 'race'), by = {}; early.forEach(r => by[r.round] = (by[r.round] || 0) + 1);
  const won0 = rows.filter(r => r.w === 0).length, cw = rows.map(r => r.crowns[r.w]).sort((a, b) => a - b);
  const held = rows.reduce((a, r) => a + r.held, 0) / rows.length;
  console.log(`${m} (${rows[0].np} provinces, target ${rows[0].target}): early win ${Math.round(early.length / N * 100)}% [by round ${Object.entries(by).map(([r, n]) => r + ':' + n).join(' ')}], domination ${rows.filter(r => r.type === 'domination').length}, house 0 wins ${Math.round(won0 / N * 100)}%, winner's crowns median ${cw[cw.length >> 1]}, crowns taken per game ${held.toFixed(1)} of 8`);
  if (rows.some(r => !r.type)) bad++;
}
if (bad) { console.log('Some games did not end.'); process.exit(1); }
