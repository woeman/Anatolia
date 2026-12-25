// ---------- the Hint button: one good move for you this turn ----------
// It reads the board and picks a move the way a patient teacher would: keep your capital safe, grow onto good land,
// take a fight only when the odds are with you, then build. Nothing here rolls dice or changes the game.
const HINT = (() => {
  // can you pay `c`, counting trades with the bank? the trades it would take, or null if you cannot
  function plan(me, c) {
    if (has(me, c)) return [];
    const rate = tradeRate(me), r = { ...S.f[me].res }, tr = [];
    for (const need of RES) while (r[need] < (c[need] || 0)) {
      const donor = RES.filter(x => x !== need).sort((a, b) => (r[b] - (c[b] || 0)) - (r[a] - (c[a] || 0)))[0];
      if (r[donor] - (c[donor] || 0) >= rate) { r[donor] -= rate; r[need]++; tr.push(donor + need); } else return null;
    }
    return tr;
  }
  function tradeWords(me, tr) {
    const n = {}; for (const k of tr) n[k] = (n[k] || 0) + 1;
    const rate = tradeRate(me);
    return Object.entries(n).map(([k, c]) => `${rate * c} ${RN[k[0]]} for ${c} ${RN[k[1]]}`).join(' and ');
  }
  const first = (me, tr, what) => tr.length ? `Trade ${tradeWords(me, tr)} with the bank (in House), then ${what}` : what[0].toUpperCase() + what.slice(1);
  const odds = n => n === 6 || n === 8 ? 'one of the most rolled numbers' : n === 5 || n === 9 ? 'an often rolled number' : 'a less common number';
  function pick(me) {
    const f = S.f[me], mine = ownList(me), cap = f.cap;
    const held = new Set(mine.map(p => P[p].res));
    // 1. a capital or key land that rival armies next door outnumber (in an easy game's raid rounds, any land: see js/easy-rules.js)
    const raids = typeof EASY_RULES !== 'undefined' && EASY_RULES.raidSoon();
    // (and in raid rounds your capital is kept a step ahead, since a rival raises an army just before it raids)
    const crown = S.crown ? S.crown.p : -1; // the crown of an easy game's last rounds, worth points at the end
    const danger = mine.filter(p => (raids || isCap(p) || isKey(p)) && hostileAdj(me, p).length && threatAt(me, p) >= (raids && (p === cap || p === crown) ? 0 : 1))
      .sort((a, b) => (b === cap) - (a === cap) || (b === crown) - (a === crown) || threatAt(me, b) - threatAt(me, a));
    const guard = list => { for (const p of list) {
      const tr = plan(me, recruitCost(me));
      if (tr) return { p, t: first(me, tr, `raise an army in ${P[p].n}. Rival armies next door outnumber yours there, and ${p === cap ? 'it is your capital' : p === crown ? 'it holds the crown' : isKey(p) ? 'it is key land' : 'rivals raid in the last rounds'}.`) };
    } return null; };
    const urgent = guard(danger.filter(p => p === cap || p === crown)); if (urgent) return urgent;
    // 1b. a rival's crown next door: storm it when the odds are good, or raise the armies that would make them good
    if (crown >= 0 && S.pv[crown].o !== me && S.pv[crown].o >= 0) {
      const from = P[crown].adj.filter(q => S.pv[q].o === me && relOf(me, S.pv[crown].o) === 0).sort((x, y) => ready(y) - ready(x))[0];
      if (from !== undefined) {
        const [ab, db] = bonuses(me, crown), pr = n => winProb(ready(from) + n, S.pv[crown].a, ab, db), c = recruitCost(me);
        if (ready(from) && pr(0) >= 0.65) return { p: crown, t: `Attack ${P[crown].n} from ${P[from].n}. It holds the crown, worth ${S.crown.v} points, and you win that fight ${Math.round(pr(0) * 100)}% of the time.` };
        const max = Math.floor(RES.reduce((a, r) => a + S.f[me].res[r], 0) / RES.reduce((a, r) => a + (c[r] || 0), 0)), left = S.maxRounds - S.round;
        let n = 1; while (n < 9 && pr(n) < 0.65) n++;
        // worth starting if this turn's goods (and, before the last round, next turn's) can finish it
        const tr = n <= max + (left ? 2 : 0) ? plan(me, c) : null;
        if (tr) return { p: from, t: first(me, tr, `raise an army in ${P[from].n}. ${P[crown].n} next door holds the crown, worth ${S.crown.v} points.`) };
      }
    }
    const other = guard(danger); if (other) return other;
    // 2. good empty land next to yours: a common dice number, key land, and goods you do not make yet
    const open = []; for (let p = 0; p < NP; p++) if (S.pv[p].o === -1 && adjOwned(me, p)) open.push(p);
    const score = p => pips(S.pv[p].num) * 2 + (isKey(p) ? 3 : 0) + (held.has(P[p].res) ? 0 : 2) - Math.min(2, hostileAdj(me, p).length);
    const claim = open.sort((a, b) => score(b) - score(a))[0];
    if (claim !== undefined) {
      const n = S.pv[claim].num, why = [];
      if (pips(n) >= 4) why.push(`it pays out on a ${n}, ${odds(n)}`);
      if (isKey(claim)) why.push('it is key land, which pays double and scores 3 extra points');
      if (!held.has(P[claim].res)) why.push(`it makes ${RN[P[claim].res]}, which none of your land makes yet`);
      if (!why.length) why.push('it is the best empty land next to yours');
      const tr = plan(me, claimCost(me)), list = why.length > 1 ? why.slice(0, -1).join(', ') + ', and ' + why[why.length - 1] : why[0];
      if (tr) return { p: claim, t: first(me, tr, `settle ${P[claim].n}: ${list}.`) };
    }
    // 3. a battle you are likely to win
    let best = null;
    for (const a of mine) { const k = ready(a); if (!k) continue;
      // never empty your capital while another rival stands next to it: it would be left with one army to hold it
      const others = q => a === cap && hostileAdj(me, a).some(z => z !== q);
      for (const q of hostileAdj(me, a)) {
        if (others(q)) continue;
        const [ab, db] = bonuses(me, q), pr = winProb(k, S.pv[q].a, ab, db);
        if (pr < 0.6) continue;
        const v = pr * (pips(S.pv[q].num) + (isKey(q) ? 3 : 0) + (isCap(q) ? 6 : 0) + 1);
        if (!best || v > best.v) best = { a, q, pr, v };
      } }
    if (best) return { p: best.q, t: `Attack ${P[best.q].n} from ${P[best.a].n}. You win that fight ${Math.round(best.pr * 100)}% of the time.` };
    // 4. a market on your best-paying land
    const mk = mine.filter(p => !S.pv[p].mk && !unsettled(p)).sort((a, b) => pips(S.pv[b].num) - pips(S.pv[a].num))[0];
    if (mk !== undefined && pips(S.pv[mk].num) >= 3) {
      const tr = plan(me, marketCost(me));
      if (tr) return { p: mk, t: first(me, tr, `build a market in ${P[mk].n}. It pays out on a ${S.pv[mk].num}, so the market adds goods often, and markets count for points.`) };
    }
    // 5. an army on the border that rivals press hardest
    const edge = mine.filter(p => hostileAdj(me, p).length).sort((a, b) => threatAt(me, b) - threatAt(me, a))[0];
    if (edge !== undefined && threatAt(me, edge) >= 0) {
      const tr = plan(me, recruitCost(me));
      if (tr) return { p: edge, t: first(me, tr, `raise an army in ${P[edge].n}, your border that rivals press hardest.`) };
    }
    if (claim !== undefined) return { p: claim, end: true, t: `Save up. When you have the goods, settle ${P[claim].n}. End your turn for now.` };
    return { p: -1, end: true, t: 'Nothing is worth buying right now. End your turn and keep your goods for next time.' };
  }
  function show() {
    if (!S || S.hi < 0 || S.over) return;
    if (!myTurn()) return toast('Wait for your turn, then ask for a hint.');
    const h = pick(S.hi);
    if (h.p >= 0) { if (S.sel !== h.p) pickTerr(h.p); centreOn(h.p); }
    const easy = typeof easyOn === 'function' && easyOn();
    // a hint that starts with a trade opens the House panel and scrolls down to the bank (an easy game's province card
    // already has a "Trade …, then settle" button, so the wordy House panel stays shut and the board stays clear)
    if (/^Trade /.test(h.t) && !easy) { if (sideTab !== 'realm') { sideTab = 'realm'; renderTabs(); renderAll(); } const b = $('#trade'); if (b) b.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
    toast(easy ? EASY.shortHint(h.t) : h.t, easy ? 4500 : 9000); SFX.play('click');
  }
  // does the hint say to end the turn? (the End turn button glows in easy games only then, so the two always agree)
  const saysEnd = me => !!pick(me).end;
  return { pick, show, saysEnd, plan, tradeWords };
})();
