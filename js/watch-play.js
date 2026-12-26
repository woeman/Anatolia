// ---------- Watch, the long version: the players ----------
// Who plays, where, and how. Pure rules with no screen code, so the same games can be played in Node by
// tests/watch-sim.js. js/watch-tv.js puts them on screen.
// Every move goes through the ordinary actions of js/engine.js (doClaim, doAttack, propose...), with the ordinary dice,
// so a watched game is a real game. The four players differ in what they care about:
//   sword   land first, then armies on one border at a time, aimed at rival capitals
//   coin    settle, build markets, research and stay friends with everyone
//   quill   the coach's own balanced play, with every rule on: pacts, research, moments of history
//   crown   a short game (the Easy rules) with a crown raised in the last rounds
const WATCHPLAY = (() => {
  const rng = seed => { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const COUNCIL = { sword: ['tax', 'mehmed', 'machiavelli'], coin: ['ricardo', 'belisarius', 'locke'], quill: ['smith', 'alex', 'concord'], crown: null };

  // long enough for the free land to run out and the borders to be fought over
  const ROUNDS = { irq: 12, irl: 12, pak: 12, chn: 14, jpn: 15, usa: 16, tur: 17, gbr: 18 };
  const rounds = (map, how) => how === 'crown' ? EASY_RULES.rounds(map) : ROUNDS[map] || 14;

  // ---------- starting a game ----------
  function start(c) {
    RNG = rng(c.seed);
    const CO = council(c.map), w = c.how === 'crown' || (typeof WIN_COUNCILS !== 'undefined' && c.best && WIN_COUNCILS[c.fid]) || COUNCIL[c.how];
    const seat = (l, id, i) => l.find(x => x.id === id && !x.late) || l.filter(x => !x.late)[i || 0];
    const t = seat(CO.treas, w[0]), m = CO.marsh.find(x => x.id === w[1]) || CO.marsh[0], h = seat(CO.ch, w[2]);
    const all = c.how !== 'crown';
    newGame({ map: c.map, fid: c.fid, treas: t.k, marsh: m.id, chan: h.k, rounds: c.rounds || rounds(c.map, c.how), diff: all ? c.diff || 'normal' : 'gentle', rules: Object.fromEntries(RULES.map(k => [k, all])) });
    if (!all) { S.easy = 1; EASY_RULES.setup(); EASY_RULES.headStart(); }
    S.sel = -1; ASKED = new Set(); askR = -1;
  }

  // ---------- the players ----------
  let ASKED = new Set(), askR = -1;
  const near = (me, p) => hostileAdj(me, p);
  // what taking a rival's land is worth to somebody who wants the whole map
  function prize(me, q) {
    const o = S.pv[q].o;
    return 2 + pips(S.pv[q].num) * 0.4 + (isCap(q) ? 8 : 0) + (isKey(q) ? 5 : 0) + (o === leader() ? 2 : 0) + (ownList(o).length <= 2 ? 3 : 0) + (S.crown && S.crown.p === q ? 8 : 0);
  }
  function bestFight(me, thr) {
    let b = null;
    for (const a of ownList(me)) { const k = ready(a); if (!k) continue; for (const q of near(me, a)) { const [x, y] = bonuses(me, q), pr = winProb(k, S.pv[q].a, x, y); if (pr < thr) continue; const v = pr * prize(me, q) - (1 - pr) * k * 0.6; if (!b || v > b.v) b = { kind: 'attack', from: a, p: q, pr, v }; } }
    return b && b.v > 0 ? b : null;
  }
  const canPay = (me, c) => !!HINT.plan(me, c);
  // where a sword piles up its armies: beside the best prize it could reach soonest
  function muster(me) {
    let b = null;
    for (const a of ownList(me)) for (const q of near(me, a)) { const need = Math.max(0, S.pv[q].a + 2 - S.pv[a].a), v = prize(me, q) - need * 1.3; if (!b || v > b.v) b = { a, q, v }; }
    return b;
  }
  function sword(me) {
    const last = S.round >= S.maxRounds, m0 = COACH.pick(me, ASKED); // research and offers come first, as the coach has them
    if (m0.kind === 'tech' || m0.kind === 'accept') return m0;
    const cap = S.f[me].cap, danger = threatAt(me, cap) >= 2;
    if (danger && canPay(me, recruitCost(me))) return { kind: 'army', p: cap };
    let m = S.round >= DIFF[S.diff].start - 1 && bestFight(me, last ? 0.4 : 0.6); if (m) return m;
    const land = COACH.openLand(me).sort((a, b) => COACH.landValue(me, b) - COACH.landValue(me, a))[0];
    if (land !== undefined && canPay(me, claimCost(me)) && (S.round <= NP / 9 || (S.f[me].bc.w || 0) < 2)) { S.f[me].bc.w = (S.f[me].bc.w || 0) + 1; return { kind: 'claim', p: land }; }
    const mu = muster(me);
    if (mu) { const from = P[mu.a].adj.filter(q => S.pv[q].o === me && ready(q) > 0 && q !== cap && threatAt(me, q) <= 0).sort((a, b) => ready(b) - ready(a))[0]; if (from !== undefined) return { kind: 'march', from, p: mu.a, k: ready(from) }; }
    if (mu && !last && canPay(me, recruitCost(me))) return { kind: 'army', p: mu.a };
    if (land !== undefined && canPay(me, claimCost(me))) return { kind: 'claim', p: land };
    if (m0.kind === 'march' || last) return m0;
    return { kind: 'end' };
  }
  function coin(me) {
    const m0 = COACH.pick(me, ASKED); if (m0.kind !== 'attack' && m0.kind !== 'army') return m0;
    if (m0.kind === 'army' && (m0.why === 'danger' || m0.why === 'last' || m0.why === 'revolt')) return m0;
    const land = COACH.openLand(me).sort((a, b) => COACH.landValue(me, b) - COACH.landValue(me, a))[0];
    if (land !== undefined && canPay(me, claimCost(me))) return { kind: 'claim', p: land };
    const mk = ownList(me).filter(p => !S.pv[p].mk && !unsettled(p)).sort((a, b) => pips(S.pv[b].num) - pips(S.pv[a].num))[0];
    if (mk !== undefined && canPay(me, marketCost(me))) return { kind: 'market', p: mk };
    return m0.kind === 'attack' && m0.pr < 0.8 ? { kind: 'end' } : m0;
  }
  const PICK = { sword, coin, quill: me => COACH.pick(me, ASKED), crown: me => { const m = COACH.pick(me, ASKED); if (S.crown && S.pv[S.crown.p].o !== me) { const f = bestFight(me, 0.45); if (f && f.p === S.crown.p) return f; } return m; } };

  // one step of the house whose turn it is: { kind, p, from, won, ... }, or null when it has finished.
  // look(move) is called just before a move of ours is made, so the screen can turn to it first.
  function next(c) {
    const fi = S.turn, me = S.hi;
    if (S.over) return null;
    if (fi !== me) return null;
    if (askR !== S.round) { askR = S.round; ASKED = new Set(); }
    const n = S.f[me].bc.t = (S.f[me].bc.t || 0) + 1; if (n > 24) return null;
    const m = PICK[c.how](me); return m.kind === 'end' ? null : m;
  }
  // make a move we picked: true if it was made. An attack keeps its result in m.r
  function make(m) {
    const me = S.hi;
    if (m.kind === 'attack') { m.o = S.pv[m.p].o; m.r = doAttack(me, m.from, m.p); m.won = !!(m.r && m.r.won); return !!m.r; }
    if (m.kind === 'pnap' || m.kind === 'ptrade') { ASKED.add(m.j); m.ok = propose(me, m.j, m.kind === 'pnap' ? 'nap' : 'trade').ok; return true; }
    return !!COACH.play(me, m, ASKED);
  }
  // a rival's step, through the game's own bots, told in the same words as ours by reading what changed
  function rival() {
    const fi = S.turn, top = S.log[0], n = S.stats.atk, phase = () => S.f[fi].bp;
    const own = S.pv.map(v => v.o), a = S.pv.map(v => v.a), mk = S.pv.map(v => v.mk), p = botStep(fi);
    if (p === null) return null;
    const m = { kind: 'other', p, fi, phase: phase() };
    if (S.stats.atk > n) {
      const l = S.log.find(x => /(stormed|attacked) §p/.test(x.s)), q = /(stormed|attacked) §p(\d+)§ from §p(\d+)§/.exec(l.s);
      m.kind = 'attack'; m.p = +q[2]; m.from = +q[3]; m.won = q[1] === 'stormed'; m.o = own[m.p];
    } else if (own[p] === -1 && S.pv[p].o === fi) m.kind = 'claim';
    else if (S.pv[p].mk > mk[p]) m.kind = 'market';
    else if (S.pv[p].a > a[p]) { const f = P[p].adj.find(q => own[q] === fi && S.pv[q].a < a[q]); m.kind = f === undefined ? 'army' : 'march'; m.from = f; }
    return m;
  }
  // a moment of history that waits for our answer: the answer the coach would give
  function moment() {
    const me = S.hi; if (!crisisPendingFor(me)) return null;
    const id = S.crisis.id, p = S.crisis.p, m = COACH.moment(me);
    if (!m || !crisisChoose(me, m.k)) { crisisBot(me); return { id, p }; }
    return { id, p, k: m.k, c: m.c };
  }
  const crisisPendingFor = me => !!(S.crisis && S.crisis.fi === me);
  // the start of a turn: the dice, and in a short game its catch-up goods and its crown
  function open() {
    const fi = S.turn, easy = !!S.easy; let crown = null;
    if (easy) { EASY_RULES.catchUp(fi); if (fi === S.hi) crown = EASY_RULES.crownTurn(); }
    const t = beginTurn(); if (easy && !S.over) EASY_RULES.turnBegun(fi);
    return { fi, t, crown };
  }

  // ---------- the whole game, played ahead ----------
  // The director looks at a game before showing it, the way an editor watches the rushes: which turns matter, where the
  // lead changes, how long it will take. The same seed then plays the same game again, for real, on the board.
  function rehearse(c) {
    start(c); const me = S.hi, turns = []; let lead = leader();
    for (let g = 0; g < 900 && !S.over; g++) {
      const o = open(), T = { fi: o.fi, round: S.round, t: o.t, crown: o.crown, moves: [], lead, k: turns.length }; turns.push(T); if (S.over) break;
      const x = o.fi === me ? moment() : null; if (x) T.moment = x;
      for (let n = 0; n < 70 && !S.over; n++) {
        let m; if (o.fi === me) { m = next(c); if (!m) break; if (!make(m)) break; m.fi = me; } else { m = rival(); if (!m) break; }
        const s = S.f.map(f => f.alive); m.big = weight(m, me); if (T.alive && s.some((a, i) => !a && T.alive[i])) { m.fallen = s.findIndex((a, i) => !a && T.alive[i]); m.big += 4; } T.alive = s;
        const l = leader(); if (l !== lead) { m.lead = l; lead = l; T.turned = l; }
        T.moves.push(m);
      }
      T.scores = S.f.map((f, i) => scoreOf(i).total);
      if (S.over || !nextTurn()) break;
    }
    return { me, turns, over: S.over, rank: ranking().map(r => [r.i, r.s.total]), stats: { ...S.stats }, houses: S.f.map(f => f.fid), rounds: S.round, free: S.pv.filter(v => v.o < 0).length };
  }
  // how much a move deserves the camera, 0 to about 10
  function weight(m, me) {
    if (m.kind !== 'attack') return m.fi === me ? 1 : 0;
    return 2 + (m.fi === me ? 1.5 : 0) + (m.o === me ? 2 : 0) + (isCap(m.p) ? 3 : 0) + (isKey(m.p) ? 1.5 : 0) + (S.crown && S.crown.p === m.p ? 3 : 0) + (m.won ? 0.5 : 0);
  }
  return { start, open, next, make, rival, moment, rehearse, rng, weight, rounds, COUNCIL };
})();
