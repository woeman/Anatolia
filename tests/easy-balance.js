// Bot balance test for the Easy game: does the lead still change hands late, is anyone left with nothing to do?
// Plays seeded Easy games headlessly through the game's own rules (maps, engine, js/easy-rules.js and the Hint), with
// the player's seat run by one of several styles, and prints win rates, how late the result is settled and idle turns.
//   node tests/easy-balance.js                     every map, every style, 40 games each
//   node tests/easy-balance.js irq,chn hint,plan 100
// Styles: hint (a new player who does what the Hint button says; Watch mode plays this way too), plan (settle the best
// land, trade with the bank, then build markets, never fight), random (random legal moves), idle (always End turn).
// NOCROWN=1 leaves out the crown of the last rounds, for comparison.
// OLD=1 plays the first Easy rules (12 rounds, +2 head start, rivals that never attack, no catch-up) for comparison.
'use strict';
const fs = require('fs'), path = require('path');
const js = path.join(__dirname, '..', 'js');
const code = ['maps.js', 'roster.js', 'engine.js', 'chronicle.js', 'voices.js', 'easy-rules.js', 'hint.js'].map(f => fs.readFileSync(path.join(js, f), 'utf8')).join('\n');
const stubs = `const window = {}, document = { addEventListener(){}, querySelector(){ return null; } };
  const localStorage = { getItem(){ return null; }, setItem(){}, removeItem(){} };
  const $ = () => null, esc = s => String(s), toast = () => {}, myTurn = () => true, pickTerr = () => {}, renderTabs = () => {}, SFX = { play(){} };
  const renderAll = () => {}, renderSetup = () => {}, paint = () => {}, centreOn = () => {}, resize = () => {}; let sideTab = null;`;
const driver = `
  function legal(fi) {
    const A = [];
    for (let p = 0; p < NP; p++) { const v = S.pv[p];
      if (v.o === -1 && adjOwned(fi, p) && has(fi, claimCost(fi))) A.push(['claim', p]);
      if (v.o === fi) { if (!v.mk && has(fi, marketCost(fi))) A.push(['market', p]); if (has(fi, recruitCost(fi))) A.push(['recruit', p]);
        if (ready(p) > 0) for (const q of P[p].adj) if (S.pv[q].o >= 0 && S.pv[q].o !== fi) A.push(['attack', p, q]); } }
    return A;
  }
  const POL = {
    idle() { return 0; },
    random(fi) { let n = 0; for (let k = 0; k < 30; k++) { const A = legal(fi); if (!A.length || RNG() < 0.15) break; const a = A[Math.floor(RNG() * A.length)];
      if (a[0] === 'claim') doClaim(fi, a[1]); else if (a[0] === 'market') doMarket(fi, a[1]); else if (a[0] === 'recruit') doRecruit(fi, a[1]); else doAttack(fi, a[1], a[2]); n++; } return n; },
    plan(fi) { let n = 0;
      for (let k = 0; k < 20; k++) { const c = []; for (let p = 0; p < NP; p++) if (S.pv[p].o === -1 && adjOwned(fi, p)) c.push(p); if (!c.length) break;
        c.sort((a, b) => pips(S.pv[b].num) + (isKey(b) ? 6 : 0) - pips(S.pv[a].num) - (isKey(a) ? 6 : 0)); if (!tryAfford(fi, claimCost(fi))) break; doClaim(fi, c[0]); n++; }
      for (let k = 0; k < 20; k++) { const c = ownList(fi).filter(p => !S.pv[p].mk).sort((a, b) => pips(S.pv[b].num) - pips(S.pv[a].num)); if (!c.length || !tryAfford(fi, marketCost(fi))) break; doMarket(fi, c[0]); n++; }
      return n; },
    hint(fi) { let n = 0;
      for (let k = 0; k < 30; k++) { const h = HINT.pick(fi); if (h.end || h.p < 0) break; const p = h.p, v = S.pv[p]; let ok = false;
        if (v.o === -1) ok = tryAfford(fi, claimCost(fi)) && doClaim(fi, p);
        else if (v.o !== fi) { const a = P[p].adj.filter(q => S.pv[q].o === fi).sort((x, y) => ready(y) - ready(x))[0]; ok = a !== undefined && !!doAttack(fi, a, p); }
        else if (/market/.test(h.t)) ok = tryAfford(fi, marketCost(fi)) && doMarket(fi, p);
        else ok = tryAfford(fi, recruitCost(fi)) && doRecruit(fi, p);
        if (!ok) break; n++; }
      return n; },
  };
  run.R = EASY_RULES; return run;
  function run(map, seed, pol, opt = {}) {
    let s = seed >>> 0;
    RNG = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const CO = council(map);
    newGame({ map, fid: MAPS[map].houses[0].id, treas: CO.treas[0].k, marsh: CO.marsh[0].id, chan: CO.ch[0].k, rounds: opt.old ? 12 : opt.rounds || EASY_RULES.rounds(map), diff: 'gentle', rules: Object.fromEntries(RULES.map(k => [k, false])) });
    S.easy = 1; EASY_RULES.setup(); if (opt.old) Object.assign(DIFF.gentle, { thr: 0.9, start: 13 }); const me = S.hi; EASY_RULES.headStart(opt.old ? 2 : opt.head);
    const traj = [], acts = []; let rivalAtk = 0;
    for (let g = 0; g < 400 && !S.over; g++) {
      const fi = S.turn; if (!opt.old) EASY_RULES.catchUp(fi); if (!opt.old && !opt.nocrown && fi === me) EASY_RULES.crownTurn();
      beginTurn(); if (S.over) break; if (!opt.old) EASY_RULES.turnBegun(fi);
      if (fi === me) { acts.push(POL[pol](me)); traj.push(S.f.map((f, i) => scoreOf(i).total)); }
      else { const a0 = S.stats.atk; while (botStep(fi) !== null) { } rivalAtk += S.stats.atk - a0; }
      if (S.over || !nextTurn()) break;
    }
    traj.push(S.f.map((f, i) => scoreOf(i).total));
    const rk = ranking();
    return { place: rk.findIndex(x => x.i === me) + 1, win: rk[0].i, traj, acts, rivalAtk, crown: S.crown && { ...S.crown, end: S.pv[S.crown.p].o, adj: P[S.crown.p].adj.some(q => S.pv[q].o === me || S.pv[S.crown.p].o === me) }, wiped: !S.f[me].alive, scores: traj[traj.length - 1] };
  }`;
const run = new Function(stubs + code + driver)();
module.exports = run;

if (require.main === module) {
  const maps = (process.argv[2] || 'irq,irl,chn,pak,jpn,usa,tur,gbr').split(','), pols = (process.argv[3] || 'hint,plan,random,idle').split(','), N = +process.argv[4] || 40;
  const lead = s => s.indexOf(Math.max(...s));
  console.log('map  style   wins   settled at  lead changed after half-time  close finish (≤2 pts)  blowout (≥8)  you led at half-time  lead changed in last 3 rounds  idle turns  rival raids  wiped');
  for (const m of maps) for (const pol of pols) {
    let win = 0, dec = 0, flip = 0, half = 0, late = 0, idle = 0, turns = 0, raids = 0, wiped = 0, close = 0, blow = 0;
    for (let i = 0; i < N; i++) {
      const r = run(m, 1000 + i * 7919, pol, { old: process.env.OLD === '1', nocrown: process.env.NOCROWN === '1' });
      const fin = [...r.scores].sort((a, b) => b - a), mg = fin[0] - fin[1]; if (mg <= 2) close++; if (mg >= 8) blow++;
      if (r.place === 1) win++; if (r.wiped) wiped++; raids += r.rivalAtk;
      const T = r.traj; let d = T.length - 1; while (d > 0 && lead(T[d - 1]) === r.win) d--; dec += d / (T.length - 1);
      if (lead(T[Math.floor((T.length - 1) / 2)]) !== r.win) flip++;
      if (lead(T[Math.floor((T.length - 1) / 2)]) === 0) half++;
      for (let k = Math.max(1, T.length - 3); k < T.length; k++) if (lead(T[k]) !== lead(T[k - 1])) { late++; break; }
      for (const n of r.acts) { turns++; if (!n) idle++; }
    }
    console.log(`${m.padEnd(4)} ${pol.padEnd(7)} ${String(win).padStart(3)}/${N}   ${(100 * dec / N).toFixed(0).padStart(4)}%       ${(100 * flip / N).toFixed(0).padStart(4)}% of games               ${(100 * close / N).toFixed(0).padStart(4)}%              ${(100 * blow / N).toFixed(0).padStart(4)}%          ${(100 * half / N).toFixed(0).padStart(4)}%                 ${(100 * late / N).toFixed(0).padStart(4)}%                     ${(100 * idle / turns).toFixed(0).padStart(4)}%     ${(raids / N).toFixed(1).padStart(5)}      ${wiped}`);
  }
}
