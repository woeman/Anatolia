// Balance check for the phone edition: plays many games with a simple greedy player in every house.
// Run: node tests/phone-sim.js [campaign] [games]
const fs = require('fs'), path = require('path');
global.window = {};
eval(fs.readFileSync(path.join(__dirname, '../js/maps.js'), 'utf8') + ';global.MAPS=MAPS;');
const Geo = require('../phone/geo.js'), C = require('../phone/data.js'), R = require('../phone/rules.js');
const id = process.argv[2] || 'irq', games = +process.argv[3] || 400, c = C[id], geo = Geo.build(c, MAPS[id]);
// the test player: the same priorities as a rival, but with three actions and a little more nerve
function playerTurn(S, style) {
  R.collect(S, S.me, c);
  while (S.ap > 0 && S.phase === 'play') {
    const a = style === 'timid' ? null : bestAttack(S);
    let r = a ? R.march(S, S.me, a.f, a.t) : null;
    if (!r) r = R.botAction(S, S.me, c);
    if (!r) break;
    R.check(S);
  }
}
function bestAttack(S) {
  let best = null;
  for (const f of R.owned(S, S.me)) for (const t of R.marchTargets(S, S.me, f)) {
    if (t.kind !== 'attack') continue; const o = R.odds(S, f, t.to); if (o.p < 0.6) continue;
    if (!best || o.p > best.p) best = { f, t: t.to, p: o.p };
  }
  return best;
}
const tally = {};
for (let h = 0; h < c.houses.length; h++) for (const style of ['bold', 'timid']) {
  let won = 0, turns = 0, regs = 0, lt = 0; const reasons = {}; let clockWins = 0;
  for (let g = 0; g < games; g++) {
    const S = R.newGame(c, geo, h, { seed: 1 + g * 7919 + h });
    while (S.phase === 'play') {
      playerTurn(S, style);
      if (R.check(S) !== 'play') break;
      for (let b = 0; b < S.houses.length; b++) {
        if (b === S.me || !S.houses[b].alive) continue;
        R.collect(S, b, c);
        for (let k = 0; k < R.botActions(S); k++) { if (!R.botAction(S, b, c)) break; if (R.check(S) !== 'play') break; }
        if (S.phase !== 'play') break;
      }
      if (S.phase !== 'play') break;
      R.nextTurn(S);
    }
    if (S.phase === 'won') { won++; turns += S.turn; if (S.byClock) clockWins++; } else { const why = R.count(S,S.me)===0?'wiped':S.turn>S.maxTurn?'clock':'rival'; reasons[why]=(reasons[why]||0)+1; lt+=S.turn; }
    regs += R.count(S, S.me);
  }
  tally[c.houses[h].n + ' ' + style] = `won ${(100 * won / games).toFixed(0)}%, avg win turn ${won ? (turns / won).toFixed(1) : '-'}, clock wins ${clockWins}, avg regions ${(regs / games).toFixed(1)}, lost: ${JSON.stringify(reasons)} at turn ${(lt/Math.max(1,games-won)).toFixed(1)}`;
}
console.table(tally);
