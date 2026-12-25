// ---------- Easy game rules: the numbers that keep a quick game open to the end ----------
// Pure rules with no screen code, shared by js/easy.js and the bot balance test (tests/easy-balance.js).
// Bot games of the first Easy rules (Dec 19) found the winner was settled by round 2 or 3 on most maps: small maps ran
// out of free land by round 3 to 6, the rivals never fought, and the last rounds had nothing to do. So an easy game now
//   * lasts as long as its map has land to race for (ROUNDS),
//   * gives every house that trails the leader a few extra goods at the start of its turn (catchUp),
//   * lets the rivals raid in the last rounds (RAIDS), when the leader is the juiciest target (botAttack adds +2 for it), and
//   * raises a crown worth points beside the leader as those rounds begin, so the end is always worth fighting over (crownTurn).
const EASY_RULES = (() => {
  // rounds per map: about two rounds past the point where free land usually runs out (Pakistan's and Turkey's first houses
  // ran away with longer games, so theirs are shorter)
  const ROUNDS = { irq: 7, irl: 8, chn: 8, pak: 7, jpn: 10, usa: 10, tur: 10, gbr: 12 };
  // the player's head start, in goods of each kind on top of the usual 2, per map. Tuned with tests/easy-balance.js (Dec 25)
  // so that a player who follows the Hint wins about 6 games in 10 without already being in front at half-time in most of
  // them. Under -2 there is nothing left to take from the player, so the rest goes to each rival instead (headStart).
  const HEAD = { irq: 3, irl: 3, chn: 6, pak: -5, jpn: 3, usa: -1, tur: -7, gbr: 4 };
  // raids: rivals may attack in the last K.raids rounds, at win odds of K.thr or better, at most K.atk times a turn, and
  // raise at most K.rec armies a turn for it (a raid, not an invasion: when rivals could hoard armies all game, they
  // overran a new player's land on small maps).
  // catch-up: a trailing house gets 1 good for every K.step points behind the leader, at most K.cap a turn.
  const K = { raids: 3, thr: 0.75, atk: 1, rec: 1, step: 3, cap: 3 };
  // gentle rivals: they settle, build and guard like any bot, and attack only late, at good odds
  DIFF.gentle = { name: 'Gentle', thr: K.thr, start: 13, bonus: 0 };
  const rounds = map => ROUNDS[map] || 12;
  const head = map => HEAD[map] ?? 2;
  // hand out the head start of a new game: a player's goods never go below 0, so what is left of a head start under -2 goes
  // to each rival instead
  function headStart(hs = head(S.map)) {
    const under = Math.max(0, -2 - hs);
    S.f.forEach((f, i) => { for (const r of RES) f.res[r] = i === S.hi ? Math.max(0, f.res[r] + hs) : f.res[r] + under; });
  }
  // call once the game state S exists (a new game, or a resumed save)
  function setup() { DIFF.gentle.thr = K.thr; DIFF.gentle.start = Math.max(2, S.maxRounds - K.raids + 1); }
  // are the rivals' raid rounds here, or one round away? (the Hint starts guarding borders a round early)
  const raidSoon = () => !!(S && S.easy && S.round >= DIFF.gentle.start - 1);
  // once a rival's turn has begun (after the roll): it may attack at most K.atk times this turn, and raise armies to
  // attack with only in the raid rounds, at most K.rec a turn. botAttack stops at 6 attacks a turn and botRecruit at
  // 4 + goods / 8, so the counts start part-way. (Guarding a threatened border, botDefend, is not limited.)
  function turnBegun(fi) {
    if (!S || !S.easy || !S.f[fi] || S.f[fi].human) return;
    const bc = S.f[fi].bc, lim = 4 + Math.floor(total(fi) / 8);
    bc.atk = Math.max(0, 6 - K.atk);
    bc.rec = S.round >= DIFF.gentle.start ? Math.max(0, lim - (S.crown && S.pv[S.crown.p].o !== fi && P[S.crown.p].adj.some(q => S.pv[q].o === fi) ? CROWN.rec : K.rec)) : lim;
  }
  // at the start of house fi's turn: goods for trailing the leader. Returns the goods given ({F,M,G}), or null.
  function catchUp(fi) {
    if (!S || !S.easy || !S.f[fi] || !S.f[fi].alive) return null;
    let top = 0; S.f.forEach((f, i) => { if (f.alive) top = Math.max(top, scoreOf(i).total); });
    const n = Math.min(K.cap, Math.floor((top - scoreOf(fi).total) / K.step));
    if (n < 1) return null;
    const res = S.f[fi].res, got = { F: 0, M: 0, G: 0 };
    for (let k = 0; k < n; k++) { const low = RES.reduce((a, r) => res[r] < res[a] ? r : a, 'F'); res[low]++; got[low]++; }
    return got;
  }
  // The crown: as the raid rounds begin, a crown worth points at the end is raised on the land of the house chasing the
  // leader: yours if you are behind, else your closest rival's. It goes to land on a border, so it can be stormed, and
  // whoever holds that land when the game ends keeps the points. Returns the crown when it has just been raised, or null.
  // It is worth the gap to the leader, from min to max points. Rivals next to it may raise rec armies a turn for it, and a
  // player it is raised for gets rally goods of each kind (none where the first house is strong already).
  const CROWN = { min: 3, max: 4, rec: 2, rally: 2 }, NO_RALLY = ['pak', 'tur'];
  function crownTurn() {
    if (!S || !S.easy || S.over || S.crown || S.round < S.maxRounds - K.raids + 1) return null;
    const rk = ranking().filter(x => S.f[x.i].alive); if (rk.length < 2) return null;
    const beside = (a, b) => ownList(a).some(p => !isCap(p) && P[p].adj.some(q => S.pv[q].o === b)); // a chaser that can be fought for it
    const me = S.hi, lead = rk[0].i, to = me >= 0 && S.f[me].alive && lead !== me ? me : (rk.slice(1).find(x => beside(x.i, lead)) || rk[1]).i, foe = to === me ? lead : me >= 0 && S.f[me].alive ? me : lead;
    const gap = rk[0].s.total - rk.find(x => x.i === to).s.total;
    // plain land beside the house it is contested with; failing that beside any rival; never a capital
    const near = p => P[p].adj.filter(q => S.pv[q].o === foe).length, any = p => P[p].adj.some(q => S.pv[q].o >= 0 && S.pv[q].o !== to);
    const val = p => (near(p) ? 20 : any(p) ? 10 : 0) - (isCap(p) ? 40 : 0) - (isKey(p) ? 5 : 0) - S.pv[p].a + pips(S.pv[p].num) * 0.1;
    const p = ownList(to).sort((a, b) => val(b) - val(a))[0]; if (p === undefined) return null;
    const rally = to === me && !NO_RALLY.includes(S.map) ? CROWN.rally : 0;
    S.crown = { p, v: Math.max(CROWN.min, Math.min(CROWN.max, gap)), to, lead, gap, rally, r: S.round };
    for (const r of RES) S.f[to].res[r] += rally;
    log(to, `§f${to}§ raised the crown in §p${p}§.`);
    return S.crown;
  }
  return { rounds, head, headStart, crownTurn, setup, catchUp, turnBegun, raidSoon, K, CROWN, ROUNDS, HEAD };
})();
