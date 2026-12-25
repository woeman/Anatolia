// Finds the strongest council for every house by playing test games, and writes js/winning-councils.js.
// Each game is the real rules with every rule on, Normal rivals, and the player's seat following the coach (js/coach.js),
// the same moves the "how to win" tour shows. Stage 1 deals random councils and keeps the ones whose members did best;
// stage 2 replays the finalists on fresh seeds; stage 3 measures the winner against random councils on seeds not used
// to choose it, so the win rates quoted in the game are not flattered by the search.
//   node tools/council-sim.js [stage1 games per house=900] [stage 2 games per finalist=200] [stage 3 games=400]
//   ONLY=tur0,chn4 node tools/council-sim.js 1200 400   searches some houses again, more deeply
//   POLICY=coach,hint,bot CHECK=1 node tools/council-sim.js 60   just compares ways of playing, writes nothing
'use strict';
const fs = require('fs'), path = require('path'), { Worker, isMainThread, workerData, parentPort } = require('worker_threads');
const js = path.join(__dirname, '..', 'js');
function load() {
  let code = ['maps.js', 'roster.js', 'engine.js', 'chronicle.js', 'voices.js', 'hint.js', 'coach.js'].map(f => fs.readFileSync(path.join(js, f), 'utf8')).join('\n');
  // PATCH='[["old","new"]]' tries a change to the rules or the coach without editing them
  for (const [a, b] of JSON.parse(process.env.PATCH || '[]')) { if (!code.includes(a)) throw new Error('patch miss ' + a); code = code.replace(a, () => b); }
  const stubs = `const window = {}, document = { addEventListener(){}, querySelector(){ return null; } };
    const localStorage = { getItem(){ return null; }, setItem(){}, removeItem(){} };
    const $ = () => null, esc = s => String(s), toast = () => {}, myTurn = () => false, pickTerr = () => {}, renderTabs = () => {}, SFX = { play(){} };
    const renderAll = () => {}, renderSetup = () => {}, paint = () => {}, centreOn = () => {}, resize = () => {}; let sideTab = null;`;
  const driver = `
    const seats = map => { const c = council(map), u = l => [...new Set(l.filter(x => !x.late).map(x => x.id))]; return { treas: u(c.treas), marsh: u(c.marsh), ch: u(c.ch) }; };
    const POL = {
      coach(me) { const asked = new Set(); for (let n = 0; n < 60 && !S.over; n++) { const m = COACH.pick(me, asked); if (m.kind === 'end' || !COACH.play(me, m, asked)) break; } },
      bot(me) { while (botStep(me) !== null) { } },
      hint(me) { for (let k = 0; k < 40 && !S.over; k++) { const h = HINT.pick(me); if (h.end || h.p < 0) break; const p = h.p, v = S.pv[p]; let ok;
        if (v.o === -1) ok = tryAfford(me, claimCost(me)) && doClaim(me, p); else if (v.o !== me) { const a = P[p].adj.filter(q => S.pv[q].o === me).sort((x, y) => ready(y) - ready(x))[0]; ok = a !== undefined && !!doAttack(me, a, p); }
        else if (/market/.test(h.t)) ok = tryAfford(me, marketCost(me)) && doMarket(me, p); else ok = tryAfford(me, recruitCost(me)) && doRecruit(me, p); if (!ok) break; } },
    };
    function run(map, fid, c, seed, pol, rounds) {
      let s = seed >>> 0;
      RNG = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
      newGame({ map, fid, treas: c[0], marsh: c[1], chan: c[2], rounds, diff: 'normal' }); const me = 0;
      for (let g = 0; g < 600 && !S.over; g++) {
        const fi = S.turn; beginTurn(); if (S.over) break;
        if (fi === me) { if (S.crisis && S.crisis.fi === me && typeof crisisBot === 'function') { const m = pol === 'coach' && COACH.moment(me); if (!m || !crisisChoose(me, m.k)) crisisBot(me); } POL[pol](me); } else while (botStep(fi) !== null) { }
        if (S.over || !nextTurn()) break;
      }
      const rk = ranking(); return [rk[0].i === me ? 1 : 0, S.f.length, scoreOf(me).total];
    }
    return { run, seats, maps: Object.values(MAPS).map(m => ({ id: m.id, houses: m.houses.map(h => h.id) })) };`;
  return new Function(stubs + code + driver)();
}
const [N1, N2, N3] = [+process.argv[2] || 900, +process.argv[3] || 200, +process.argv[4] || 400];
const POLS = (process.env.POLICY || 'coach,hint,bot').split(',');
const rnd = s => () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
function solve(G, map, fid, hi) {
  const s = G.seats(map), r = rnd(7 + hi * 131), pick = a => a[Math.floor(r() * a.length)], len = i => i % 2 ? 20 : 12;
  const play = (c, seed, n) => { let w = 0; for (let i = 0; i < n; i++) w += G.run(map, fid, c, seed + i * 7919, 'coach', len(i))[0]; return w / n; };
  // stage 1: each member's average win rate over random councils
  const tot = [{}, {}, {}], keys = ['treas', 'marsh', 'ch']; let base = 0;
  for (let i = 0; i < N1; i++) { const c = keys.map(k => pick(s[k])), w = G.run(map, fid, c, 11 + hi * 1e6 + i * 104729, 'coach', len(i))[0]; base += w; c.forEach((x, k) => { const t = tot[k][x] = tot[k][x] || [0, 0]; t[0] += w; t[1]++; }); }
  const top = k => Object.entries(tot[k]).map(([x, [w, n]]) => [x, w / n]).sort((a, b) => b[1] - a[1]);
  // stage 2: every mix of the best two or three per seat, on fresh seeds
  const fin = []; for (const [t] of top(0).slice(0, 3)) for (const [m] of top(1).slice(0, 2)) for (const [c] of top(2).slice(0, 2)) fin.push([t, m, c]);
  const best = fin.map(c => [c, play(c, 5e8 + hi * 1e5, N2)]).sort((a, b) => b[1] - a[1])[0][0];
  // stage 3: the winner against random councils, on seeds nobody has seen
  const win = play(best, 9e8 + hi * 1e5, N3); let any = 0; for (let i = 0; i < N3; i++) any += G.run(map, fid, keys.map(k => pick(s[k])), 9e8 + hi * 1e5 + i * 7919, 'coach', len(i))[0];
  return { fid, best, win, any: any / N3 };
}
if (!isMainThread) { const G = load(); parentPort.on('message', j => { if (!j) process.exit(0); parentPort.postMessage(workerData.check ? checkOne(G, j) : solve(G, j.map, j.fid, j.hi)); }); }
function checkOne(G, j) {
  const s = G.seats(j.map), r = rnd(3 + j.hi), out = { fid: j.fid, map: j.map };
  for (const pol of POLS) { let w = 0, n = 0, h = 0; for (let i = 0; i < N1; i++) { const c = ['treas', 'marsh', 'ch'].map(k => s[k][Math.floor(r() * s[k].length)]); const [x, f] = G.run(j.map, j.fid, c, 77 + i * 7919, pol, i % 2 ? 20 : 12); w += x; n++; h = f; } out[pol] = w / n; out.fair = 1 / h; }
  return out;
}
if (isMainThread) {
  const G = load(), all = []; let hi = 0; for (const m of G.maps) for (const fid of m.houses) all.push({ map: m.id, fid, hi: hi++ });
  const only = process.env.ONLY && process.env.ONLY.split(','), jobs = only ? all.filter(j => only.includes(j.fid)) : all;
  const res = {}, t0 = Date.now(), check = !!process.env.CHECK; let left = jobs.length; const q = jobs.slice();
  for (let w = 0; w < require('os').cpus().length; w++) {
    const k = new Worker(__filename, { workerData: { check }, argv: process.argv.slice(2) });
    k.on('error', e => { console.error(e); process.exit(1); });
    k.on('message', r => { res[r.fid] = r; left--; if (!check) console.log(r.fid, r.best.join(' '), (r.win * 100).toFixed(0) + '%', 'random', (r.any * 100).toFixed(0) + '%'); k.postMessage(q.shift() || null); if (!left) done(); });
    k.postMessage(q.shift() || null);
  }
  function done() {
    console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s`);
    if (check) { for (const m of G.maps) { const l = m.houses.map(h => res[h]), a = k => (100 * l.reduce((x, y) => x + y[k], 0) / l.length).toFixed(0).padStart(4) + '%'; console.log(m.id, 'fair', a('fair'), ...POLS.flatMap(p => [p, a(p)])); } return; }
    // ONLY=tur0,chn4 searches just those houses again and keeps the other rows
    if (only) { const old = new Function(fs.readFileSync(path.join(js, 'winning-councils.js'), 'utf8') + '; return WIN_COUNCILS;')(); for (const f in old) if (!res[f]) res[f] = { best: old[f].slice(0, 3), win: old[f][3] / 100, any: old[f][4] / 100 }; }
    const rows = all.map(j => { const r = res[j.fid]; return `  ${j.fid}: ['${r.best.join("', '")}', ${Math.round(r.win * 100)}, ${Math.round(r.any * 100)}],`; }).join('\n');
    fs.writeFileSync(path.join(js, 'winning-councils.js'), `// The strongest council found for each house, made by tools/council-sim.js (don't edit by hand; run it again after a\n// rules or coach change). [treasurer, marshal, chancellor (ability ids), win % with it, win % with a random council],\n// from ${N3} fresh test games each: every rule on, Normal rivals, half of 12 rounds and half of 20.\nconst WIN_GAMES = ${N3};\nconst WIN_COUNCILS = {\n${rows}\n};\n`);
  }
}
