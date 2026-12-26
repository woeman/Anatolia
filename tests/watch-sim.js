// Plays the games of the long Watch mode (js/watch-play.js) headlessly, through the game's own rules.
//   node tests/watch-sim.js                         every country, every way of playing, 30 games each: wins, length, battles
//   node tests/watch-sim.js check                   plays every game on the programme (js/watch-seeds.js) twice: legal, finished, identical
//   node tests/watch-sim.js search 400              looks for close, eventful games and writes js/watch-seeds.js
'use strict';
const fs = require('fs'), path = require('path');
const js = path.join(__dirname, '..', 'js');
const files = ['maps.js', 'roster.js', 'engine.js', 'chronicle.js', 'voices.js', 'easy-rules.js', 'hint.js', 'winning-councils.js', 'coach.js', 'watch-play.js'];
if (fs.existsSync(path.join(js, 'watch-seeds.js'))) files.push('watch-seeds.js');
const stubs = `const window = {}, document = { addEventListener(){}, querySelector(){ return null; } };
  const localStorage = { getItem(){ return null; }, setItem(){}, removeItem(){} };
  const $ = () => null, esc = s => String(s), toast = () => {}, myTurn = () => false, pickTerr = () => {}, renderTabs = () => {}, SFX = { play(){} };
  const renderAll = () => {}, renderSetup = () => {}, paint = () => {}, centreOn = () => {}, resize = () => {}; let sideTab = null;`;
const G = new Function(stubs + files.map(f => fs.readFileSync(path.join(js, f), 'utf8')).join('\n') + `; return { WP: WATCHPLAY, MAPS, seeds: typeof WATCH_SEEDS === 'undefined' ? null : WATCH_SEEDS, S: () => S, isCap: p => isCap(p), ok() { return S.pv.every(v => v.a >= 0 && (v.o < 0 || v.a >= 1 || v.o >= 0)) && S.f.every(f => RES.every(r => f.res[r] >= 0)); } };`)();
module.exports = G;
const mode = process.argv[2] || 'table', N = +process.argv[3] || 30;
// how good a game is to watch: a close race, the lead changing hands, battles spread over the game, and capitals falling
function drama(R) {
  const me = R.me, last = R.turns.filter(t => t.scores).pop(), all = R.turns.flatMap(t => t.moves), n = R.rounds;
  const at = r => { const t = R.turns.filter(t => t.round <= r && t.scores).pop(); return t ? t.scores : last.scores; }, gap = r => { const s = at(r); return s[me] - Math.max(...s.filter((x, i) => i !== me)); };
  const won = R.over && (R.over.type === 'domination' ? R.over.fi === me : R.rank[0][0] === me);
  const fights = all.filter(m => m.kind === 'attack'), caps = fights.filter(m => m.won && m.big >= 5).length, mine = fights.filter(m => m.fi === me), took = mine.filter(m => m.won).length, lost = fights.filter(m => m.o === me && m.won).length;
  const leads = all.filter(m => m.lead !== undefined && m.k !== 0).length, behind = [0.35, 0.5, 0.65].filter(k => gap(Math.round(n * k)) < 0).length;
  const falls = all.filter(m => m.fallen !== undefined).length, dom = R.over && R.over.type === 'domination' ? 1 : 0;
  return { v: (won ? 12 : 0) + Math.min(6, took) * 1.2 + Math.min(4, caps) * 1.5 + Math.min(4, leads) * 1.3 + behind * 1.6 + Math.min(3, lost) + falls * 1.5 + dom * 5 - Math.max(0, gap(n) - 25) * 0.25, won, took, lost, caps, leads, behind, falls, dom, gap: gap(n), fights: fights.length, moves: all.length, mine: all.filter(m => m.fi === me).length, free: R.free };
}
G.drama = drama;
if (require.main === module) {
  if (mode === 'table') {
    for (const id of Object.keys(G.MAPS)) for (const how of ['sword', 'coin', 'quill', 'crown']) {
      const A = []; const t0 = Date.now();
      for (let i = 0; i < N; i++) { const h = G.MAPS[id].houses[i % 8]; A.push(drama(G.WP.rehearse({ map: id, fid: h.id, how, seed: 1000 + i * 77, rounds: G.WP.rounds(id, how) }))); if (!G.ok()) throw new Error('bad state'); }
      const a = k => (A.reduce((x, y) => x + +y[k], 0) / N).toFixed(1).padStart(6);
      console.log(id, how.padEnd(6), 'won', a('won'), 'gap', a('gap'), 'took', a('took'), 'lost', a('lost'), 'caps', a('caps'), 'leads', a('leads'), 'dom', a('dom'), 'falls', a('falls'), 'fights', a('fights'), 'moves', a('moves'), 'mine', a('mine'), 'free', a('free'), ((Date.now() - t0) / N).toFixed(0) + 'ms');
    }
  }
}
if (require.main === module && mode === 'search') {
  const KEEP = 6, out = {};
  for (const id of Object.keys(G.MAPS)) for (const how of ['sword', 'coin', 'quill', 'crown']) {
    const A = [];
    for (let i = 0; i < N; i++) { const h = i % 8, seed = 7001 + i * 131, d = drama(G.WP.rehearse({ map: id, fid: G.MAPS[id].houses[h].id, how, seed })); A.push([d.v, h, seed, d]); }
    A.sort((a, b) => b[0] - a[0]); const take = [], used = {};
    for (const x of A) { if (take.length >= KEEP) break; if ((used[x[1]] || 0) >= 1 + (take.length >= KEEP - 2 ? 1 : 0)) continue; used[x[1]] = (used[x[1]] || 0) + 1; take.push(x); }
    out[id + '-' + how] = take.map(x => [x[1], x[2]]);
    const b = take.map(x => x[3]); console.log(id, how, take.map(x => x[0].toFixed(0)).join(' '), 'won', b.filter(x => x.won).length, 'dom', b.filter(x => x.dom).length, 'gap', b.map(x => x.gap).join(','), 'took', b.map(x => x.took).join(','));
  }
  fs.writeFileSync(path.join(js, 'watch-seeds.js'), `// Games worth watching, found by playing thousands of them (node tests/watch-sim.js search): close races, changes of lead,\n// capitals falling. Each entry is [house, seed]; the seed deals the board and rolls the dice, and the game is then played for real.\n// Made by that script, so run it again after a change to the rules, the bots, the coach or js/watch-play.js.\nconst WATCH_SEEDS = {\n${Object.entries(out).map(([k, v]) => `  '${k}': ${JSON.stringify(v)},`).join('\n')}\n};\n`);
}
if (require.main === module && mode === 'check') {
  let n = 0, bad = 0;
  for (const [k, l] of Object.entries(G.seeds)) for (const [h, seed] of l) {
    const [map, how] = k.split('-'), c = { map, how, seed, fid: G.MAPS[map].houses[h].id }, a = G.WP.rehearse(c), b = G.WP.rehearse(c); n++;
    if (!a.over || !G.ok() || JSON.stringify(a) !== JSON.stringify(b)) { bad++; console.log('BAD', k, h, seed); }
  }
  console.log(`${n} games, ${bad} bad`); process.exit(bad ? 1 : 0);
}
