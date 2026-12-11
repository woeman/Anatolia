// Headless rules regression harness for Vassalia (the rules are the original Anatolia 81's).
// Runs seeded all-bot campaigns on every map through the game's own rules code and prints a
// fingerprint of each final state. Run it against the original HTML and the enhanced build:
//   node tests/engine-sim.js original/Anatolia-81-original.html
//   node tests/engine-sim.js js
// Identical fingerprints mean the rules, bots and scoring behave identically.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const src = process.argv[2] || 'js';
let code;
if (src.endsWith('.html')) {
  const lines = fs.readFileSync(src, 'utf8').split('\n');
  const a = lines.findIndex(l => l.startsWith('const MAPS = '));
  const b = lines.findIndex(l => l.startsWith('// ---------- 3D board'));
  code = lines.slice(a, b).join('\n');
} else {
  // roster.js renames a few council members for display; it is loaded here too, to prove the rules are unchanged by it
  const roster = path.join(src, 'roster.js');
  // chronicle.js holds the historical moments; they only run when the 'crises' rule is on
  const chron = path.join(src, 'chronicle.js');
  code = fs.readFileSync(path.join(src, 'maps.js'), 'utf8') + '\n' + (fs.existsSync(roster) ? fs.readFileSync(roster, 'utf8') + '\n' : '') + fs.readFileSync(path.join(src, 'engine.js'), 'utf8') + (fs.existsSync(chron) ? '\n' + fs.readFileSync(chron, 'utf8') : '') + (fs.existsSync(path.join(src, 'voices.js')) ? '\n' + fs.readFileSync(path.join(src, 'voices.js'), 'utf8') : '');
}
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
    newGame({ map, bots: Math.min(MAPS[map].houses.length, opts.bots || MAPS[map].bots + 1), rounds: opts.rounds || 20, diff: opts.diff || 'normal', rules: Object.assign({ cunning: false }, opts.rules) });
    advance(true); let guard = 0;
    while (!S.over && guard++ < 5000) advance(false);
    const issues = [];
    S.pv.forEach((v, i) => { if (v.o >= 0 && v.a < 0) issues.push('negative army ' + i); if (v.o >= S.f.length) issues.push('bad owner ' + i); });
    S.f.forEach((f, i) => { for (const r of RES) if (f.res[r] < 0) issues.push('negative ' + r + ' for ' + f.name); });
    const rk = ranking().map(x => S.f[x.i].name + ':' + x.s.total);
    return { over: S.over.type, round: S.round, rank: rk, stats: S.stats, issues, hash: crypto.createHash('sha1').update(JSON.stringify(S.pv) + JSON.stringify(S.f.map(f => [f.res, f.tech, f.alive, f.pin, f.pif]))).digest('hex').slice(0, 12) };
  };
`;
const run = new Function('crypto', stubs + code + driver)(crypto);
const maps = ['tur', 'irq', 'chn', 'usa', 'jpn', 'irl', 'gbr', 'pak'];
// the classic rule sets: newer optional rules (historical moments) are switched off, so the fingerprint is the original's
const variants = [{ rules: { crises: false } }, { diff: 'ruthless', rules: { unrest: false, research: true, diplo: false, events: true, crises: false } }, { diff: 'relaxed', rounds: 12, rules: { unrest: true, research: false, diplo: true, events: false, crises: false } }];
let bad = 0; const out = [];
for (const m of maps) variants.forEach((o, k) => { for (const seed of [1, 42]) {
  const r = run(m, seed * 7919 + k, o); if (r.issues.length) bad++;
  out.push(`${m} v${k} seed${seed}: ${r.over} r${r.round} ${r.hash} | ${r.rank.join(' ')}${r.issues.length ? ' | ISSUES ' + r.issues.join('; ') : ''}`);
} });
console.log(out.join('\n'));
console.log(`\n${out.length} campaigns, ${bad} with invariant issues. Fingerprint: ` + crypto.createHash('sha1').update(out.join('\n')).digest('hex'));
// the same campaigns with historical moments on: invariants must hold here too (this fingerprint is not the original's)
if (!src.endsWith('.html') && fs.existsSync(path.join(src, 'chronicle.js'))) {
  const out2 = []; let bad2 = 0;
  for (const m of maps) [{}, { diff: 'ruthless', rules: { unrest: false, diplo: false } }].forEach((o, k) => { for (const seed of [1, 42]) {
    const r = run(m, seed * 7919 + k, o); if (r.issues.length) bad2++;
    out2.push(`${m} h${k} seed${seed}: ${r.over} r${r.round} ${r.hash}${r.issues.length ? ' | ISSUES ' + r.issues.join('; ') : ''}`);
  } });
  bad += bad2;
  console.log(`With historical moments: ${out2.length} campaigns, ${bad2} with invariant issues.` + (bad2 ? '\n' + out2.filter(l => l.includes('ISSUES')).join('\n') : ''));
}
process.exit(bad ? 1 : 0);
