// Behaviour checks for the cunning rivals (js/engine.js, "cunning rivals" block).
//   node tests/rivals-checks.js
'use strict';
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, '..', 'js');
const code = ['maps.js', 'roster.js', 'engine.js'].map(f => fs.readFileSync(path.join(src, f), 'utf8')).join('\n');
const stubs = `
  const window = {}, document = { addEventListener(){}, querySelector(){ return null; } };
  const localStorage = { getItem(){ return null; }, setItem(){}, removeItem(){} };
  const $ = () => null, esc = s => String(s), toast = () => {}, myTurn = () => false;
  const renderAll = () => {}, renderSetup = () => {}, paint = () => {}, centreOn = () => {}, resize = () => {};
`;
const api = `
  const seedRNG = seed => { let s = seed >>> 0; RNG = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const all = []; const log0 = log; log = (fi, s) => { all.push({ r: S.round, fi, s }); log0(fi, s); };
  const step = first => { if (!first && !nextTurn()) return; beginTurn(); if (S.over) return; if (!S.f[S.turn].human) while (botStep(S.turn) !== null) { } };
  return { get S() { return S; }, all, seedRNG, newGame, step, propose, doAttack, wantsPact, grudgeOf, runaway, ownList, enemyAdj, setRel, P: () => P, FACTIONS: () => FACTIONS, MAPS };
`;
const make = () => new Function(stubs + code + api)();
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };

// 1. a house you attacked turns down your pact, and says why
{
  const E = make(); E.seedRNG(5); E.newGame({ map: 'tur', fid: E.MAPS.tur.houses[0].id, rounds: 20, rules: {} });
  const S = E.S; S.round = 6; S.rules.cunning = true;
  // find a bot province next to ours and take it by force
  let done = false;
  for (const p of E.ownList(0)) for (const q of E.enemyAdj(0, p)) if (!done && S.pv[q].o > 0) {
    const victim = S.pv[q].o; S.pv[p].a = 30; S.pv[p].sp = 0; S.pv[q].a = 1; S.pv[q].un = 0;
    const r = E.doAttack(0, p, q); done = true;
    ok(r && r.won, 'the player takes a rival province');
    ok(E.grudgeOf(victim, 0) >= 3, 'the rival holds a grudge (' + E.grudgeOf(victim, 0).toFixed(1) + ')');
    for (const x of E.ownList(0)) S.pv[x].a = 1; // no longer overwhelming on that border
    const d = E.wantsPact(victim, 0, 'nap');
    ok(!d.ok && /not forgotten/.test(d.why), 'they refuse a pact: "' + d.why + '"');
    for (const x of E.ownList(0)) S.pv[x].a = 40;
    ok(E.wantsPact(victim, 0, 'nap').why !== d.why, 'an outmatched rival swallows its pride and judges the offer as usual');
    S.round += 6; ok(E.grudgeOf(victim, 0) < 2, 'the grudge fades after a few rounds');
  }
  ok(done, 'found a border to test on');
}
// 2. a runaway leader is refused, and the others are told to stand together
{
  const E = make(); E.seedRNG(9); E.newGame({ map: 'chn', fid: E.MAPS.chn.houses[0].id, rounds: 20, rules: {} });
  const S = E.S; S.round = 7;
  let n = 0; for (let p = 0; p < S.pv.length && n < 14; p++) if (S.pv[p].o === -1) { S.pv[p].o = 0; S.pv[p].a = 1; n++; }
  S.rw = null; ok(E.runaway() === 0, 'a player far ahead counts as a runaway leader');
  const d = E.wantsPact(1, 0, 'nap'); ok(!d.ok && /standing together/.test(d.why), 'rivals refuse them: "' + d.why + '"');
  S.diff = 'relaxed'; S.rw = null; ok(E.runaway() === -1, 'on Relaxed nobody gangs up on the player');
}
// 3. over many all-bot games, every pact a cunning rival breaks was signalled at least a round before
{
  let breaks = 0, warned = 0, games = 0, unfinished = 0;
  for (const map of ['tur', 'irq', 'chn', 'usa', 'jpn', 'irl', 'gbr', 'pak']) for (let g = 0; g < 15; g++) {
    const E = make(); E.seedRNG(77 + g * 131); E.newGame({ map, bots: E.MAPS[map].bots + 1, rounds: 20, rules: {} }); games++;
    E.step(true); let guard = 0; while (!E.S.over && guard++ < 5000) E.step(false); if (!E.S.over) unfinished++;
    const F = s => [...s.matchAll(/§f(\d+)§/g)].map(m => +m[1]);
    for (const l of E.all) if (/broke their pact/.test(l.s)) {
      breaks++; const [a, b] = F(l.s);
      if (E.all.some(m => m.r < l.r && /massing troops/.test(m.s) && F(m.s)[0] === a && F(m.s)[1] === b)) warned++;
    }
  }
  ok(unfinished === 0, `all ${games} games finished`);
  ok(breaks > 0 && warned === breaks, `${warned} of ${breaks} broken pacts were signalled a round ahead`);
}
console.log(fails ? `\n${fails} checks failed` : '\nAll rival checks passed.');
process.exit(fails ? 1 : 0);
