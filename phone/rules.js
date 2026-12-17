// rules.js: the whole of the phone edition's rules. No menus, four actions, three a turn.
//   Build    raise a region's level (1 to 3): it yields more and defends better. Costs gold.
//   Recruit  +2 figures in a region. Costs 2 grain.
//   March    move a region's figures (all but one) to a neighbour. Into a rival or unclaimed
//            land that is one battle: the odds are shown, then one roll settles it.
//   Treaty   with an unclaimed neighbour: it joins you peacefully, for influence.
//            With a rival house: a five-turn truce, for 2 influence.
// Every turn each house collects what its regions yield: level x the region's good, plus 1 of
// each from its capital. Rule the campaign's goal (7 of 12 regions) before turn 20 ends.
// Pure: no DOM, so tests/phone-sim.js can play thousands of games in node.
const PhoneRules = (() => {
  const RES = ['gold', 'grain', 'inf'];
  const RNAME = { gold: 'gold', grain: 'grain', inf: 'influence' };
  const AP = 3, CAP_TROOPS = 9, TRUCE_TURNS = 5;

  function newGame(c, geo, me, opt = {}) {
    const n = c.regions.length;
    const S = {
      v: 1, camp: c.id, turn: 1, maxTurn: c.turns || 20, goal: c.goal || 7, me, ap: AP, phase: 'play', seed: opt.seed || Date.now() % 1e9,
      reg: c.regions.map(r => ({ o: -1, t: (c.garrison && c.garrison[r.id]) || 2, lv: 1 })),
      houses: c.houses.map((h, i) => ({ res: { gold: 3, grain: 3, inf: 2 }, cap: c.regions.findIndex(r => r.id === h.cap), alive: true, bot: i !== me })),
      truce: {}, log: [], evNext: 4, evUsed: [], stats: { won: 0, lost: 0, built: 0, treaties: 0 },
    };
    S.houses.forEach((h, i) => { const r = S.reg[h.cap]; r.o = i; r.t = 4; r.lv = 2; });
    S.adj = geo.adj; S.n = n;
    return S;
  }
  // tiny seeded random so a saved game rolls the same way when replayed in tests
  function rnd(S) { S.seed = (S.seed * 1103515245 + 12345) % 2147483648; return S.seed / 2147483648; }

  const owned = (S, h) => S.reg.map((r, i) => r.o === h ? i : -1).filter(i => i >= 0);
  const count = (S, h) => S.reg.reduce((a, r) => a + (r.o === h ? 1 : 0), 0);
  const tkey = (a, b) => a < b ? a + '-' + b : b + '-' + a;
  const inTruce = (S, a, b) => a >= 0 && b >= 0 && (S.truce[tkey(a, b)] || 0) >= S.turn;
  const buildCost = lv => lv >= 3 ? null : lv * 2;           // 1 -> 2 costs 2 gold, 2 -> 3 costs 4
  const recruitCost = () => 2;
  const annexCost = (S, r) => 1 + S.reg[r].t + (S.reg[r].lv - 1); // influence to win an unclaimed land over
  const truceCost = () => 2;

  function income(S, h, c) {
    const g = { gold: 0, grain: 0, inf: 0 };
    for (const i of owned(S, h)) g[c.regions[i].t] += S.reg[i].lv;
    if (S.reg[S.houses[h].cap].o === h) { g.gold++; g.grain++; g.inf++; }
    return g;
  }
  function collect(S, h, c) { const g = income(S, h, c); for (const k of RES) S.houses[h].res[k] += g[k]; return g; }

  // ---- what can be done ----
  const canBuild = (S, h, r) => S.reg[r].o === h && buildCost(S.reg[r].lv) !== null && S.houses[h].res.gold >= buildCost(S.reg[r].lv);
  const canRecruit = (S, h, r) => S.reg[r].o === h && S.reg[r].t < CAP_TROOPS && S.houses[h].res.grain >= recruitCost();
  function marchTargets(S, h, from) {
    if (S.reg[from].o !== h || S.reg[from].t < 2) return [];
    return S.adj[from].filter(to => !inTruce(S, h, S.reg[to].o)).map(to => ({ to, kind: S.reg[to].o === h ? 'move' : 'attack' }));
  }
  function treatyTargets(S, h) {
    const mine = owned(S, h), out = [];
    for (let r = 0; r < S.n; r++) {
      const o = S.reg[r].o; if (o === h) continue;
      if (!mine.some(m => S.adj[m].includes(r))) continue;
      if (o < 0) out.push({ to: r, kind: 'annex', cost: annexCost(S, r), ok: S.houses[h].res.inf >= annexCost(S, r) });
      else if (!inTruce(S, h, o)) out.push({ to: r, kind: 'truce', cost: truceCost(), ok: S.houses[h].res.inf >= truceCost(), house: o });
    }
    return out;
  }
  // defence: the figures there, plus the region's walls (level 2 +1, level 3 +2) and +1 at a capital
  function defence(S, r) {
    const g = S.reg[r], cap = g.o >= 0 && S.houses[g.o].cap === r;
    return g.t + (g.lv - 1) + (cap ? 1 : 0);
  }
  function odds(S, from, to) {
    const atk = S.reg[from].t - 1, def = defence(S, to);
    let p = atk * atk / (atk * atk + def * def);
    p = Math.max(0.05, Math.min(0.95, p));
    const pct = Math.round(p * 100);
    const keep = Math.max(1, atk - Math.floor(S.reg[to].t / 2)), lose = Math.ceil(atk / 2);
    return { atk, def, p: pct / 100, pct, keep, lose };
  }

  // ---- doing it (each returns a small record the interface animates; null if not allowed) ----
  function spendAP(S, h) { if (h === S.me) S.ap--; }
  function build(S, h, r) {
    if (!canBuild(S, h, r)) return null;
    S.houses[h].res.gold -= buildCost(S.reg[r].lv); S.reg[r].lv++; spendAP(S, h); if (h === S.me) S.stats.built++;
    return { a: 'build', h, r, lv: S.reg[r].lv };
  }
  function recruit(S, h, r) {
    if (!canRecruit(S, h, r)) return null;
    S.houses[h].res.grain -= recruitCost(); S.reg[r].t = Math.min(CAP_TROOPS, S.reg[r].t + 2); spendAP(S, h);
    return { a: 'recruit', h, r };
  }
  function march(S, h, from, to, roll) {
    const tg = marchTargets(S, h, from).find(x => x.to === to); if (!tg) return null;
    spendAP(S, h);
    if (tg.kind === 'move') {
      const n = S.reg[from].t - 1, room = CAP_TROOPS - S.reg[to].t, k = Math.min(n, room);
      S.reg[from].t -= k; S.reg[to].t += k;
      return { a: 'move', h, from, to, n: k };
    }
    const o = odds(S, from, to), was = S.reg[to].o, r = roll === undefined ? rnd(S) : roll, won = r < o.p;
    if (won) {
      S.reg[from].t = 1; S.reg[to].o = h; S.reg[to].t = o.keep;
      if (S.reg[to].lv > 1 && was >= 0) S.reg[to].lv--; // the walls suffer in the assault
      if (h === S.me) S.stats.won++;
    } else {
      S.reg[from].t = 1 + (o.atk - o.lose);
      S.reg[to].t = Math.max(1, S.reg[to].t - Math.floor(o.atk / 3));
      if (h === S.me) S.stats.lost++;
    }
    if (was >= 0 && count(S, was) === 0) S.houses[was].alive = false;
    return { a: 'battle', h, from, to, was, won, pct: o.pct, roll: r, n: o.atk };
  }
  function treaty(S, h, r) {
    const tg = treatyTargets(S, h).find(x => x.to === r); if (!tg || !tg.ok) return null;
    S.houses[h].res.inf -= tg.cost; spendAP(S, h); if (h === S.me) S.stats.treaties++;
    if (tg.kind === 'annex') { S.reg[r].o = h; return { a: 'annex', h, r }; }
    S.truce[tkey(h, tg.house)] = S.turn + TRUCE_TURNS; return { a: 'truce', h, r, other: tg.house, until: S.turn + TRUCE_TURNS };
  }

  // ---- the rival houses: three plain priorities, so they read as people, not as a puzzle ----
  function botAction(S, h, c) {
    const H = S.houses[h], mine = owned(S, h); if (!mine.length) return null;
    const lateGame = S.turn >= 12;
    // 1. a battle worth fighting; unclaimed land first, the player only when the odds are good
    let best = null;
    for (const f of mine) for (const t of marchTargets(S, h, f)) {
      if (t.kind !== 'attack') continue;
      const o = odds(S, f, t.to), tgt = S.reg[t.to].o, isMe = tgt === S.me;
      const need = tgt < 0 ? 0.6 : isMe ? (lateGame ? 0.62 : 0.7) : 0.65;
      if (o.p < need) continue;
      const v = o.p + (tgt < 0 ? 0.1 : 0) + (S.houses[tgt] && S.houses[tgt].cap === t.to ? 0.15 : 0) + (c.regions[t.to].t === 'gold' ? 0.03 : 0);
      if (!best || v > best.v) best = { v, f, t: t.to };
    }
    if (best) return march(S, h, best.f, best.t);
    // 2. win an unclaimed neighbour over peacefully when it can afford it
    const ann = treatyTargets(S, h).filter(x => x.kind === 'annex' && x.ok).sort((a, b) => a.cost - b.cost)[0];
    if (ann) return treaty(S, h, ann.to);
    // 3. strengthen the border region that faces the most danger (or the biggest army, to attack next turn)
    if (H.res.grain >= recruitCost()) {
      let br = null, bs = -1;
      for (const r of mine) {
        if (S.reg[r].t >= CAP_TROOPS) continue;
        const threat = S.adj[r].reduce((a, j) => a + (S.reg[j].o !== h ? (S.reg[j].o < 0 ? S.reg[j].t * 0.6 : S.reg[j].t) : 0), 0);
        if (threat <= 0) continue;
        const s = threat - S.reg[r].t * 0.5 + (r === H.cap ? 1 : 0);
        if (s > bs) { bs = s; br = r; }
      }
      if (br !== null) return recruit(S, h, br);
    }
    // 4. move idle figures from safe interior regions toward the front
    for (const r of mine) {
      if (S.reg[r].t < 3) continue;
      const safe = S.adj[r].every(j => S.reg[j].o === h);
      if (!safe) continue;
      const front = S.adj[r].find(j => S.adj[j].some(k => S.reg[k].o !== h));
      if (front !== undefined) return march(S, h, r, front);
    }
    // 5. build where it pays most
    const b = mine.filter(r => canBuild(S, h, r)).sort((x, y) => S.reg[x].lv - S.reg[y].lv)[0];
    if (b !== undefined) return build(S, h, b);
    return null;
  }
  // rivals take 2 actions a turn, 3 from turn 12 on: approachable early, tense late
  const botActions = S => S.turn >= 12 ? 3 : 2;

  // a historical moment every four turns, from the main game's own event cards for this country
  function eventDue(S) { return S.turn >= S.evNext; }
  function applyEvent(S, c, card) {
    const H = S.houses[S.me], fx = card.fx || {}, out = [];
    if (fx.G) { H.res.gold = Math.max(0, H.res.gold + fx.G); out.push(`${fx.G > 0 ? '+' : ''}${fx.G} gold`); }
    if (fx.F) { H.res.grain = Math.max(0, H.res.grain + fx.F); out.push(`${fx.F > 0 ? '+' : ''}${fx.F} grain`); }
    if (fx.M) { H.res.grain = Math.max(0, H.res.grain + fx.M); out.push(`${fx.M > 0 ? '+' : ''}${fx.M} grain`); }
    if (fx.rp || fx.vp) { const v = (fx.rp || 0) + (fx.vp || 0); H.res.inf = Math.max(0, H.res.inf + v); out.push(`${v > 0 ? '+' : ''}${v} influence`); }
    if (fx.a) {
      const big = owned(S, S.me).sort((a, b) => S.reg[b].t - S.reg[a].t)[0];
      if (big !== undefined) { S.reg[big].t = Math.max(1, Math.min(CAP_TROOPS, S.reg[big].t + fx.a)); out.push(`${fx.a > 0 ? '+' : ''}${fx.a} figure in ${c.regions[big].n}`); }
    }
    if (!out.length) { H.res.inf += 1; out.push('+1 influence'); }
    S.evNext = S.turn + 4;
    return out.join(', ');
  }

  function check(S) {
    if (S.phase !== 'play') return S.phase;
    if (count(S, S.me) >= S.goal) return (S.phase = 'won');
    if (count(S, S.me) === 0) return (S.phase = 'lost');
    if (S.houses.some((h, i) => i !== S.me && count(S, i) >= S.goal)) return (S.phase = 'lost');
    return 'play';
  }
  // after the rivals move: the next turn begins, or the clock runs out
  function nextTurn(S) {
    S.turn++; S.ap = AP;
    if (S.turn > S.maxTurn && S.phase === 'play') {
      // the clock ran out: the house ruling the most regions wins, and a tie goes to the player
      const mine = count(S, S.me), best = Math.max(...S.houses.map((h, i) => i === S.me ? 0 : count(S, i)));
      S.phase = mine >= best ? 'won' : 'lost'; S.byClock = true; S.turn = S.maxTurn;
    }
    return S.phase;
  }

  return { RES, RNAME, AP, CAP_TROOPS, newGame, rnd, owned, count, inTruce, buildCost, recruitCost, annexCost, truceCost, income, collect, canBuild, canRecruit, marchTargets, treatyTargets, defence, odds, build, recruit, march, treaty, botAction, botActions, eventDue, applyEvent, check, nextTurn };
})();
if (typeof module !== 'undefined') module.exports = PhoneRules;
