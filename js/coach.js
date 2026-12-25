// ---------- the coach: how to win, one reasoned move at a time ----------
// Pure strategy with no screen code. The "how to win" tour (js/guide.js) shows these moves on the board and says why;
// tools/council-sim.js plays the same moves in thousands of test games to find each house's strongest council
// (js/winning-councils.js), so the advice on screen is the advice that was tested.
// It rolls no dice and changes nothing: COACH.pick() only reads the board.
const globalCouncil = council; // engine.js: everyone who can sit on a campaign's council
const COACH = (() => {
  const armiesOf = i => ownList(i).reduce((a, p) => a + S.pv[p].a, 0);
  // goods a house can expect each round: its dice income (every house's roll pays) plus its capital's and pacts' tribute
  function income(i) {
    const f = S.f[i], rolls = S.f.filter(x => x.alive).length; let n = 0;
    for (const p of ownList(i)) {
      const v = S.pv[p]; if (v.un > 0 && !hasT(i, 'bur')) continue;
      n += ((isKey(p) ? 2 : 1) + (v.mk ? (f.treas === 'ricardo' ? 2 : 1) + (f.ch === 'locke' ? 1 : 0) + (hasT(i, 'rail') ? 1 : 0) : 0)) * pips(v.num) / 36 * rolls;
      if (isCap(p) && !unsettled(p)) n += 3; if (isKey(p) && !unsettled(p)) n += 1;
    }
    return n + tradePartners(i).length;
  }
  // everything worth comparing about a house, read from the board
  function stats(i) {
    const s = scoreOf(i);
    return { i, score: s.total, land: s.prov, armies: armiesOf(i), income: income(i), goods: total(i), tech: s.tech, markets: s.mk, key: s.key };
  }
  // the rival that can hurt you most right now: armies on your shared border, less for a pact partner
  function menace(me) {
    let best = null;
    S.f.forEach((f, j) => {
      if (j === me || !f.alive || !borders(me, j)) return;
      const [mine, theirs] = borderArms(me, j), pact = relOf(me, j) > 0, v = (theirs - mine) * (pact ? 0.4 : 1) + theirs * 0.1;
      if (!best || v > best.v) best = { j, mine, theirs, pact, v };
    });
    return best;
  }
  const plan = (me, c) => HINT.plan(me, c);
  // the order research pays back best: income first, then the cheap points
  const ORDER = ['irr', 'fest', 'roads', 'port', 'pat', 'law', 'bur', 'fort', 'steel', 'ind', 'sch', 'nat', 'rail', 'bank', 'con', 'enl', 'uni', 'ins'];
  function research(me) {
    if (!R('research')) return null;
    for (const t of ['pro', 'ide']) {
      const pool = S.f[me][t === 'pro' ? 'pin' : 'pif'] || 0;
      const id = ORDER.find(x => { const k = TECH.find(y => y.id === x); return k.t === t && techOK(me, k); });
      const k = id && TECH.find(y => y.id === id);
      if (k && pool >= TCOST[k.tier]) return { kind: 'tech', id, p: -1 };
    }
    return null;
  }
  // which rival to offer a pact: a neighbour first (it stops an attack), then anyone, for the Gold and the 2-for-1 bank
  function pact(me, asked) {
    if (!R('diplo') || S.round < 2 || distrusted(me)) return null;
    const open = S.f.map((f, j) => j).filter(j => j !== me && S.f[j].alive && !S.f[j].human && relOf(me, j) < 2 && !cooling(me, j) && !distrusted(j) && !asked.has(j));
    if (!open.length || asked.size >= 2) return null;
    const press = j => { if (!borders(me, j)) return -5; const [m, t] = borderArms(me, j); return t - m; };
    // never sign away the target you are about to beat: a much weaker neighbour stays open to attack
    const worth = open.filter(j => !(borders(me, j) && press(j) <= -1 && S.round >= 3));
    const j = worth.sort((a, b) => press(b) - press(a) || scoreOf(b).total - scoreOf(a).total)[0];
    if (j === undefined) return null;
    return { kind: relOf(me, j) === 1 || !borders(me, j) ? 'ptrade' : 'pnap', j, p: S.f[j].cap };
  }
  // a neighbour much weaker than you is worth more as a target than as a friend
  const prey = (me, j) => { if (!borders(me, j) || S.round < 3) return false; const [m, t] = borderArms(me, j); return t - m <= -1; };
  // a pact somebody has offered you: take it, unless it would save a neighbour you are about to beat
  function answer(me) {
    const o = R('diplo') && (S.offers || []).find(o => o.to === me && o.kind !== 'swap' && S.f[o.from].alive && relOf(me, o.from) < (o.kind === 'trade' ? 2 : 1) && !prey(me, o.from));
    return o ? { kind: 'accept', id: o.id, j: o.from, o: o.kind, p: S.f[o.from].cap } : null;
  }
  const openLand = me => { const c = []; for (let p = 0; p < NP; p++) if (S.pv[p].o === -1 && adjOwned(me, p)) c.push(p); return c; };
  // what a piece of empty land is worth: points now, goods every round, a region nearly finished, goods you lack
  function landValue(me, p) {
    const held = {}; for (const q of ownList(me)) held[P[q].res] = (held[P[q].res] || 0) + pips(S.pv[q].num);
    const low = RES.reduce((a, r) => (held[r] || 0) < (held[a] || 0) ? r : a, 'F'), rp = REGP[P[p].r], left = rp.filter(q => S.pv[q].o !== me).length;
    // land a rival could settle next turn is worth taking first; quiet land behind your lines can wait
    const raced = P[p].adj.some(q => S.pv[q].o >= 0 && S.pv[q].o !== me);
    const steps = P[p].adj.filter(q => S.pv[q].o === -1).length;
    return pips(S.pv[p].num) + (isKey(p) ? 8 : 0) + (left === 1 ? 5 : 2 * (rp.length - left) / rp.length) + (P[p].res === low ? 1.5 : 0) + (raced ? 1.2 : 0) + Math.min(3, steps) * 0.5
      + (P[p].adj.some(q => isKey(q) && S.pv[q].o === -1) ? 2 : 0);
  }
  function attack(me) {
    let best = null; const cap = S.f[me].cap, last = S.round >= S.maxRounds;
    for (const a of ownList(me)) {
      const k = ready(a); if (!k) continue;
      for (const q of hostileAdj(me, a)) {
        if (!last && a === cap && hostileAdj(me, a).some(z => z !== q)) continue;
        const [ab, db] = bonuses(me, q), pr = winProb(k, S.pv[q].a, ab, db);
        // in the last round land counts at once and armies kept home score nothing, so thinner odds are worth taking
        if (pr < (last ? 0.35 : 0.58)) continue;
        const v = pr * (3 + pips(S.pv[q].num) * 0.6 + (isKey(q) ? 5 : 0) + (isCap(q) ? 6 : 0) + (S.pv[q].o === leader() ? 2 : 0) + S.pv[q].mk) - (1 - pr) * k * 0.5;
        if (!best || v > best.v) best = { kind: 'attack', from: a, p: q, pr, k, d: S.pv[q].a, v };
      }
    }
    return best && best.v > 0 ? best : null;
  }
  // armies cost goods to raise but nothing to march, so spare ones go where they are needed before new ones are bought
  // (a march uses an army up for the turn, so fights are looked at first)
  const spare = p => Math.max(0, Math.min(ready(p), S.pv[p].a - (unsettled(p) ? 2 : 1)));
  function reinforce(me, p) {
    const from = P[p].adj.filter(q => S.pv[q].o === me && spare(q) > 0 && (hostileAdj(me, q).length ? threatAt(me, q) + 1 : -9) <= (q === S.f[me].cap ? -1 : 0)).sort((a, b) => threatAt(me, a) - threatAt(me, b))[0];
    return from === undefined ? null : { kind: 'march', from, p, k: 1, why: 'danger' };
  }
  function toFront(me) {
    const mine = ownList(me), d = new Array(NP).fill(99), q = [];
    for (const p of mine) if (hostileAdj(me, p).length) { d[p] = 0; q.push(p); }
    while (q.length) { const x = q.shift(); for (const y of P[x].adj) if (S.pv[y].o === me && d[y] > d[x] + 1) { d[y] = d[x] + 1; q.push(y); } }
    const from = mine.filter(p => d[p] > 0 && d[p] < 99 && spare(p) > 0 && spare(p) === ready(p)).sort((a, b) => ready(b) - ready(a))[0]; if (from === undefined) return null;
    const p = P[from].adj.filter(y => S.pv[y].o === me && d[y] === d[from] - 1).sort((a, b) => threatAt(me, b) - threatAt(me, a))[0];
    return { kind: 'march', from, p, k: ready(from), why: d[p] ? 'way' : 'front' };
  }
  const buy = (kind, me, p, cost, x) => { const tr = plan(me, cost); return tr ? { kind, p, tr, ...x } : null; };
  // the best move now, or { kind: 'end' }. `asked` holds the rivals already offered a pact this turn.
  function pick(me, asked = askedNow()) {
    const f = S.f[me], cap = f.cap, mine = ownList(me), last = S.round >= S.maxRounds;
    const lastStand = () => {
      const w = p => threatAt(me, p) + (isKey(p) || isCap(p) ? 2 : 0), t = mine.filter(p => hostileAdj(me, p).length && threatAt(me, p) >= -1).sort((a, b) => w(b) - w(a))[0];
      return t === undefined ? null : reinforce(me, t) || buy('army', me, t, recruitCost(me), { why: 'last', t: threatAt(me, t) });
    };
    let m = research(me); if (m) return m;
    if ((m = answer(me))) return m;
    if (!last && (m = pact(me, asked))) return m;
    // 1. hold what matters: a capital or key land the armies next door can take
    if (!last) {
      const danger = mine.filter(p => (p === cap || isKey(p)) && threatAt(me, p) >= 1).sort((a, b) => (b === cap) - (a === cap) || threatAt(me, b) - threatAt(me, a))[0];
      if (danger !== undefined && (m = reinforce(me, danger))) return m;
      if (danger !== undefined && (m = buy('army', me, danger, recruitCost(me), { why: 'danger', t: threatAt(me, danger) }))) return m;
    }
    // 2. a good fight comes before spending: it costs nothing
    if (S.round >= 3 && (m = attack(me))) return m;
    // 3. land: the race for free land decides most games
    const land = openLand(me).sort((a, b) => landValue(me, b) - landValue(me, a))[0];
    if (land !== undefined && (m = buy('claim', me, land, claimCost(me)))) return m;
    // 4. any border a neighbour could walk through: land you lose costs twice, once to you and once in the enemy's score
    if (!last && S.round >= 3) {
      const thin = mine.filter(p => hostileAdj(me, p).length && threatAt(me, p) >= 1).sort((a, b) => threatAt(me, b) - threatAt(me, a))[0];
      if (thin !== undefined && (m = reinforce(me, thin))) return m;
      if (thin !== undefined && (m = buy('army', me, thin, recruitCost(me), { why: 'danger', t: threatAt(me, thin) }))) return m;
    }
    // 5. new land with one army can revolt or be snatched: steady it
    if (!last && R('unrest') && f.ch !== 'confucius') {
      const shaky = mine.find(p => unsettled(p) && S.pv[p].a <= 1);
      if (shaky !== undefined && (m = buy('army', me, shaky, recruitCost(me), { why: 'revolt' }))) return m;
    }
    // 6. a market: a point at once, and more goods. While free land is left, keep the price of the next settlement
    const mk = mine.filter(p => !S.pv[p].mk && (last || threatAt(me, p) <= 1)).sort((a, b) => pips(S.pv[b].num) - pips(S.pv[a].num))[0];
    if (mk !== undefined && (land === undefined || total(me) >= 8) && (m = buy('market', me, mk, marketCost(me)))) return m;
    // 7. an army on the border where it opens or stops a fight
    if (!last && land === undefined) {
      const edge = mine.filter(p => hostileAdj(me, p).length).sort((a, b) => (threatAt(me, b) + S.pv[b].a * 0.5) - (threatAt(me, a) + S.pv[a].a * 0.5))[0];
      if (edge !== undefined && (m = buy('army', me, edge, recruitCost(me), { why: 'edge', t: threatAt(me, edge) }))) return m;
    }
    // 8. you move first, so every rival still has a turn after your last one: what is left goes on the borders
    if (last && (m = lastStand())) return m;
    // 9. nothing left to buy: a big store wins nothing and tempts raiders, so turn it into armies, on quiet borders too
    if (!last && total(me) > 10) {
      const w = p => Math.max(...enemyAdj(me, p).map(q => S.pv[q].a)) - S.pv[p].a + (isKey(p) || isCap(p) ? 2 : 0), t = mine.filter(p => enemyAdj(me, p).length).sort((a, b) => w(b) - w(a))[0];
      if (t !== undefined && (m = buy('army', me, t, recruitCost(me), { why: 'spare' }))) return m;
    }
    // 10. armies behind the lines do nothing: march them up
    if ((m = toFront(me))) return m;
    return { kind: 'end', p: -1, save: land };
  }
  // a historical moment: which answer is worth most to this house, worked out as the rivals do but with an even temper
  function moment(me) {
    const q = S.crisis, c = q && q.fi === me && crisisById(q.id); if (!c) return null;
    const f = S.f[me], a = f.aggr; let l;
    f.aggr = 0.5; try { l = c.o.map((o, k) => ({ k, v: crisisCanPay(me, o.fx) ? crisisWorth(me, o.fx, q.p) : -1e9 })); } finally { f.aggr = a; }
    l.sort((x, y) => y.v - x.v || x.k - y.k); return (l = l.filter(x => x.v > -1e9)).length ? { k: l[0].k, c, p: q.p } : null;
  }
  // plays a move for real (the test games use it; on screen the player presses the buttons)
  function play(me, m, asked = new Set()) {
    if (m.kind === 'tech') return doResearch(me, m.id);
    if (m.kind === 'pnap' || m.kind === 'ptrade') { asked.add(m.j); propose(me, m.j, m.kind === 'pnap' ? 'nap' : 'trade'); return true; }
    if (m.kind === 'attack') return !!doAttack(me, m.from, m.p);
    if (m.kind === 'claim') return tryAfford(me, claimCost(me)) && doClaim(me, m.p);
    if (m.kind === 'army') return tryAfford(me, recruitCost(me)) && doRecruit(me, m.p);
    if (m.kind === 'accept') return answerOffer(me, m.id, true).ok;
    if (m.kind === 'march') return doMove(me, m.from, m.p, m.k);
    if (m.kind === 'market') return tryAfford(me, marketCost(me)) && doMarket(me, m.p);
    return false;
  }
  // the whole turn, worked out ahead on a copy of the board: the moves after this one, up to the first fight (the dice decide the rest)
  function turnPlan(me, max = 9) {
    const keep = S, asked = new Set(askedNow()), out = [];
    try {
      S = JSON.parse(JSON.stringify(keep));
      for (let n = 0; n < max; n++) {
        const m = pick(me, asked); out.push({ ...m, t: brief(m) });
        if (m.kind === 'end' || m.kind === 'attack') break;
        if (m.kind === 'pnap' || m.kind === 'ptrade') asked.add(m.j); // the answer is theirs to give, so plan as if they refuse
        else if (!play(me, m, asked)) break;
      }
    } finally { S = keep; }
    return out;
  }
  // which rivals the player has already offered a pact this turn, so the advice moves on after a refusal
  let askKey = '', askSet = new Set();
  function askedNow() { const k = `${S.map}.${S.round}.${S.turn}`; if (k !== askKey) { askKey = k; askSet = new Set(); } return askSet; }
  const noteAsk = j => askedNow().add(j);

  // ---------- the words: [what to do, why it is the best move now] ----------
  // *stars* mark the names to set in bold. Every number comes from the board as it stands.
  const n1 = (n, w, ws) => `${n} ${n === 1 ? w : ws || w + 's'}`, armiesW = n => n1(n, 'army', 'armies');
  // "the Ottomans", but "Urartu" (ui.js knows which house names are peoples)
  const the = n => isPeople(n) ? 'the ' + n : n, nameOf = i => the(S.f[i].name);
  const aN = n => (n === 8 || n === 11 ? 'an ' : 'a ') + n;
  const andList = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}` : l[0] || '';
  const cap1 = s => s[0].toUpperCase() + s.slice(1);
  function rivalAt(me, p) { // the strongest neighbour of a piece of land: who, and with how many armies
    const q = enemyAdj(me, p).sort((a, b) => S.pv[b].a - S.pv[a].a)[0]; return q === undefined ? null : { name: nameOf(S.pv[q].o), a: S.pv[q].a };
  }
  function whyLand(me, p) {
    const w = [], rp = REGP[P[p].r], left = rp.filter(q => S.pv[q].o !== me).length, n = S.pv[p].num;
    if (isKey(p)) w.push('it is key land: 4 points in all, and it pays double');
    if (left === 1) w.push(`it completes ${REG[P[p].r]} for 3 extra points`);
    const r = rivalAt(me, p); if (r) w.push(`${r.name} could take it next`);
    if (pips(n) >= 4) w.push(pips(n) === 5 ? `it pays on ${aN(n)}, and only 7 is rolled more often` : `it pays on ${aN(n)}, which comes up often`);
    if (!ownList(me).some(q => P[q].res === P[p].res)) w.push(`none of your land makes ${RN[P[p].res]} yet`);
    if (!w.length) { const k = P[p].adj.find(q => isKey(q) && S.pv[q].o === -1); if (k !== undefined) w.push(`it opens the way to ${P[k].n}, which is key land`); }
    if (!w.length) w.push(`it is a point now and ${RN[P[p].res]} on every ${n}`);
    return w.slice(0, 2).map(x => cap1(x) + '.').join(' ');
  }
  const TECHWHY = { irr: 'Food pays for every settlement, so this pays you back all game.', fest: 'More Influence now means every later idea comes sooner.', port: 'The more land you hold, the more Gold this brings.', pat: 'Your capital and key land each pay a Gold a turn.' };
  function say(me, m) {
    const nm = p => `*${P[p].n}*`, tr = m.tr && m.tr.length ? `trade ${HINT.tradeWords(me, m.tr)} at the bank, then ` : '';
    if (m.kind === 'claim') return [cap1(`${tr}settle ${nm(m.p)}.`), whyLand(me, m.p)];
    if (m.kind === 'march') {
      const r = rivalAt(me, m.p), many = m.k === 2 ? 'both ready armies' : m.k > 1 ? `all ${m.k} ready armies` : 'an army';
      return [`March ${many} from ${nm(m.from)} to ${nm(m.p)}.`, m.why === 'way' ? 'No rival can reach them where they are. This brings them a step nearer the border, and marching is free.'
        : `${r ? `${cap1(r.name)} have ${armiesW(r.a)} next door to your ${S.pv[m.p].a}. ` : ''}Marching is free, so it comes before paying for a new army.`];
    }
    if (m.kind === 'army') {
      const r = rivalAt(me, m.p), a = S.pv[m.p].a;
      const why = m.why === 'last' ? `Rivals still move after your last turn. ${r ? `${cap1(r.name)} have ${armiesW(r.a)} next door to your ${a}, and l` : 'L'}and lost now cannot be won back.`
        : m.why === 'spare' ? `You hold ${total(me)} goods with nothing better to buy, and goods in store score nothing. ${r ? `${cap1(r.name)} have ${armiesW(r.a)} next door to your ${a}${relOf(me, S.pv[enemyAdj(me, m.p).sort((x, y) => S.pv[y].a - S.pv[x].a)[0]].o) ? ', and pacts end' : ''}.` : ''}`
        : m.why === 'revolt' ? 'You took it lately. With only one army there it can revolt on a 7; two armies keep it quiet.'
        : m.why === 'edge' ? `No free land is left to settle, so armies decide it now. ${r ? `${cap1(r.name)} have ${armiesW(r.a)} next door to your ${a}.` : ''}`
        : `${r ? `${cap1(r.name)} have ${armiesW(r.a)} next door and you have ${a} there` : 'It is thinly held'}. ${m.p === S.f[me].cap ? 'It is your capital, so losing it hurts most.' : isKey(m.p) ? 'It is key land, worth 4 points.' : 'Land lost is points for them.'}`;
      return [cap1(`${tr}raise an army in ${nm(m.p)}.`), why];
    }
    if (m.kind === 'market') return [cap1(`${tr}build a market in ${nm(m.p)}.`), `It is a point at once, and pays extra on every ${S.pv[m.p].num}. ${openLand(me).length ? 'You have goods to spare after settling.' : 'No free land is left, so this is the cheapest point.'}`];
    if (m.kind === 'attack') {
      const o = S.pv[m.p].o, lead = o === leader();
      const g = [isCap(m.p) ? 'a capital, worth 3 points' : isKey(m.p) ? 'key land, worth 4 points' : 'a point for you and one less for them'];
      return [`Attack ${nm(m.p)} from ${nm(m.from)}.`, `${armiesW(m.k)} against ${m.d} wins ${Math.round(m.pr * 100)}% of the time. It is ${g[0]}${lead ? `, taken from ${nameOf(o)}, who lead` : ''}.`];
    }
    if (m.kind === 'tech') { const t = TECH.find(x => x.id === m.id); return [`Research *${t.n}*.`, `${t.tx} ${TECHWHY[m.id] || 'It is also worth a point.'}`]; }
    if (m.kind === 'accept') return [`Accept the ${m.o === 'trade' ? 'trade' : 'non-aggression'} pact *${nameOf(m.j)}* offered.`, `It stops them attacking you for ${pactLen(me, m.j)} rounds${m.o === 'trade' ? ', pays you Gold every turn and makes the bank 2 for 1' : ', so you can spend elsewhere'}.`];
    if (m.kind === 'pnap' || m.kind === 'ptrade') {
      const [a, b] = borderArms(me, m.j), near = borders(me, m.j), who = nameOf(m.j);
      const face = near ? `They have ${armiesW(b)} on your border to your ${a}. ` : '';
      return m.kind === 'pnap' ? [`Offer *${who}* a non-aggression pact.`, `${face}A pact stops them attacking for ${pactLen(me, m.j)} rounds, so you can spend on land. Asking is free.`]
        : [`Offer *${who}* a trade pact.`, `${face}It pays you Gold every turn and makes the bank 2 for 1. Asking is free.`];
    }
    return m.save !== undefined ? ['End your turn.', `You have spent what you can. Next, we settle ${P[m.save].n}.`] : ['End your turn.', 'You have spent what is worth spending. Goods carry over to next turn.'];
  }
  // how the rivals stand against you, and what that means for the plan: the figures the moves are chosen from
  function readRivals(me) {
    const my = stats(me), rk = ranking().filter(x => S.f[x.i].alive), top = rk.find(x => x.i !== me); if (!top) return null;
    const o = stats(top.i), M = menace(me), who = nameOf(top.i);
    const gap = my.score - o.score, t = `Your main rival is *${who}*: ${o.score} points to your ${my.score}, ${armiesW(o.armies)} to your ${my.armies}, and about ${o.income.toFixed(0)} goods a round to your ${my.income.toFixed(0)}.`;
    const danger = M && !M.pact && M.theirs > M.mine;
    const plan = danger ? `${cap1(nameOf(M.j))} have massed ${armiesW(M.theirs)} on your border to your ${M.mine}, so we guard that side first.`
      : openLand(me).length ? (o.income > my.income + 0.5 ? 'They earn more than you, so we race them for the free land that is left.' : 'You earn at least as much as they do, so we keep settling before they can.')
      : gap >= 0 ? 'You lead and the free land is gone, so we hold our borders and add markets.' : 'The free land is gone, so we catch up with markets, research and the fights we are likely to win.';
    return { t, plan, j: top.i };
  }
  // a move in a few words, for a list
  function brief(m) {
    const n = m.p >= 0 ? P[m.p].n : '';
    return m.kind === 'claim' ? `Settle ${n}` : m.kind === 'army' ? `Raise an army in ${n}` : m.kind === 'market' ? `Build a market in ${n}` : m.kind === 'attack' ? `Attack ${n}` : m.kind === 'march' ? `March ${m.k > 1 ? m.k + ' armies' : 'an army'} to ${n}`
      : m.kind === 'tech' ? `Research ${TECH.find(t => t.id === m.id).n}` : m.kind === 'pnap' || m.kind === 'ptrade' ? `Offer ${nameOf(m.j)} a pact` : m.kind === 'accept' ? `Accept the pact with ${nameOf(m.j)}` : 'End your turn';
  }
  // the four stages of a game, read from the board and the clock: what to aim for in each, and why
  const STAGES = ['Opening', 'Land race', 'Borders', 'Last rounds'];
  function stage(me) {
    const left = S.maxRounds - S.round, free = S.pv.filter(v => v.o === -1).length, near = openLand(me).length, us = MAPD.units, u = MAPD.unit;
    const first = S.f.some((f, j) => j !== me && f.human) ? 0 : DIFF[S.diff].start; // computer rivals never attack before this round
    if (left === 0) return { k: 3, t: 'Spend everything', d: 'Goods left over score nothing. Take land and build markets, then put your last armies on your borders, because every rival still moves after you.' };
    if (left <= 2) return { k: 3, t: 'Cash in', d: `${n1(left + 1, 'round')} left, counting this one. Buy what scores now: land, markets and research. Keep your borders strong enough to last.` };
    if (!near) return { k: 2, t: 'Hold and build', d: `${free ? `No free ${u} is left next to you` : 'The free land is gone'}, so points come from markets, research and fights you are likely to win. Lose nothing on the way.` };
    if (S.round <= Math.min(4, Math.max(2, first - 1))) return { k: 0, t: 'Grow fast', d: `Settle something every turn you can. ${first > S.round + 1 ? `Your rivals don't attack before round ${first}, so land comes before armies.` : 'Every new piece of land pays you for the rest of the game.'}` };
    return { k: 1, t: 'Take land before they do', d: `${n1(free, `free ${u}`, `free ${us}`)} left, ${near} next to you. Settle first where a rival could reach. Markets and spare armies can wait.` };
  }
  // what could go wrong before your next turn, the most pressing first
  function watch(me) {
    const w = [], f = S.f[me], mine = ownList(me), n = p => `*${P[p].n}*`, are = j => isPeople(S.f[j].name) ? 'are' : 'is';
    S.f.forEach((g, j) => { if (j !== me && g.alive && g.plot && g.plot.t === me && relOf(me, j)) w.push(`*${cap1(nameOf(j))}* ${are(j)} massing troops and may break your pact. Guard that border now.`); });
    S.f.forEach((g, j) => { const k = j !== me && g.alive && relOf(me, j) && borders(me, j) ? pactLen(me, j) - (S.round - ((S.since || {})[coolKey(me, j)] || 0)) : 9; if (k <= 1) w.push(`Your pact with *${nameOf(j)}* ends next round. Be ready for them on that border.`); });
    const weak = mine.filter(p => hostileAdj(me, p).length && threatAt(me, p) >= 1).sort((a, b) => threatAt(me, b) + (isCap(b) || isKey(b) ? 2 : 0) - threatAt(me, a) - (isCap(a) || isKey(a) ? 2 : 0))[0];
    if (weak !== undefined) { const r = S.pv[hostileAdj(me, weak).sort((a, b) => S.pv[b].a - S.pv[a].a)[0]]; w.push(`${n(weak)} is your weakest border: ${armiesW(r.a)} of ${nameOf(r.o)} next door to your ${S.pv[weak].a}.`); }
    const shaky = R('unrest') && f.ch !== 'confucius' && !hasT(me, 'con') ? mine.filter(p => unsettled(p) && S.pv[p].a <= 1) : [];
    if (shaky.length) w.push(`${n(shaky[0])} may revolt on a 7 with only one army there. Two keep it quiet.`);
    if (R('cunning') && S.diff !== 'relaxed' && S.round >= 5 && leader() === me && S.f.filter(g => g.alive).length >= 3) { const r = ranking().filter(x => S.f[x.i].alive), a = r[0].s.total, b = r[1].s.total; if (a >= b * 1.25 && a - b >= 5) w.push('You are far enough ahead that the other houses side against you. Expect fewer pacts and more attacks.'); }
    return w;
  }
  function hint() {
    const me = S.hi, m = pick(me), [t, why] = say(me, m), clean = s => s.replace(/\*/g, '');
    const p = m.kind === 'end' ? (m.save === undefined ? -1 : m.save) : m.p;
    if (p >= 0) { if (S.sel !== p) pickTerr(p); centreOn(p); }
    if (m.kind === 'tech') { rtab = TECH.find(x => x.id === m.id).t; if (sideTab !== 'research') openTab('research'); renderResearch(); }
    if (m.kind === 'pnap' || m.kind === 'ptrade' || m.kind === 'accept') { if (sideTab !== 'diplo') openTab('diplo'); }
    toast(clean(`${t} ${why}`), 9000); SFX.play('click');
  }

  // ---------- the council: which three to seat, and why ----------
  // the winning mix for each house comes from test games (js/winning-councils.js); these say what each member does for the plan
  const SEATWHY = {
    smith: 'Every spare good becomes the one you need, so you settle on turns when others wait.',
    ricardo: 'Markets are cheaper and pay more, so your income pulls away from theirs by mid-game.',
    malthus: 'Cheaper settling wins the race for free land, and that race decides most games.',
    keynes: 'You never have an empty turn, so you can always afford something.',
    tax: 'You will hold the most land, and this turns land into Gold.',
    granary: 'You can save for a big turn without raiders taking half of it.',
    interest: 'Steady Gold every turn pays for the armies that hold your borders.',
    catchup: 'It fills whichever good you are short of, until you take the lead.',
    alex: '+1 on every attack turns even fights into good ones.',
    belisarius: 'Your land is spread thin while you settle. This makes every border cost more to break.',
    alp: 'Armies without Gold leave that Gold for markets.',
    mehmed: 'Capitals and key land are worth the most points, and this is how you take them.',
    pincer: 'You will surround rivals as you grow, and then every attack gets +1.',
    momentum: 'One strong army can take several weak neighbours in a single turn.',
    castle: 'Your capital and key land hold most of your points, and this locks them down.',
    plunder: 'Each win also takes 3 goods from a rival: you gain and they fall behind.',
    hobbes: 'Land you conquer pays again after one turn, so a won fight helps straight away.',
    locke: 'You will build many markets, and each pays one more.',
    confucius: 'Nothing you take can revolt, so one army each is enough behind your lines.',
    machiavelli: 'Every capture brings 2 Gold, which pays for the next attack.',
    khaldun: 'While you are small, every battle leans your way, on both sides of the border.',
    concord: 'Rivals say yes to pacts more often, so you fight on one border at a time.',
    codifier: 'Extra Influence every turn brings research points, and conquests settle sooner.',
    virtue: 'A free Food every turn is half a settlement, and the Influence buys research points.',
  };
  function council(mid, fid) {
    const w = typeof WIN_COUNCILS !== 'undefined' && WIN_COUNCILS[fid]; if (!w) return null;
    const C = globalCouncil(mid), one = (l, id) => l.find(x => x.id === id && !x.late);
    return { treas: one(C.treas, w[0]), marsh: C.marsh.find(x => x.id === w[1]), ch: one(C.ch, w[2]), win: w[3], any: w[4], games: WIN_GAMES };
  }
  return { moment, turnPlan, brief, stage, STAGES, watch, council, the, SEATWHY, say, readRivals, hint, noteAsk, askedNow, pick, play, stats, income, menace, armiesOf, openLand, landValue };
})();
