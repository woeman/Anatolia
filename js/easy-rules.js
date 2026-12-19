// ---------- Easy game rules: the numbers that keep a quick game open to the end ----------
// Pure rules with no screen code, shared by js/easy.js and the bot balance test (tests/easy-balance.js).
// Bot games of the first Easy rules (Dec 19) found the winner was settled by round 2 or 3 on most maps: small maps ran
// out of free land by round 3 to 6, the rivals never fought, and the last rounds had nothing to do. So an easy game now
//   * lasts as long as its map has land to race for (ROUNDS),
//   * gives every house that trails the leader a few extra goods at the start of its turn (catchUp), and
//   * lets the rivals raid in the last rounds (RAIDS), when the leader is the juiciest target (botAttack adds +2 for it).
const EASY_RULES = (() => {
  // rounds per map: about two rounds past the point where free land usually runs out (Pakistan's and Turkey's first houses
  // ran away with longer games, so theirs are shorter)
  const ROUNDS = { irq: 7, irl: 8, chn: 8, pak: 7, jpn: 10, usa: 10, tur: 10, gbr: 12 };
  // the player's head start, in goods of each kind on top of the usual 2, per map. Tuned with tests/easy-balance.js so a
  // player who follows the Hint wins about 6 games in 10 (Pakistan's and Turkey's first houses start strong, so they
  // get fewer goods; China's starts boxed in, so it gets many more)
  const HEAD = { irq: 3, irl: 3, chn: 7, pak: -2, jpn: 5, usa: 1, tur: -1, gbr: 6 };
  // raids: rivals may attack in the last K.raids rounds, at win odds of K.thr or better, at most K.atk times a turn, and
  // raise at most K.rec armies a turn for it (a raid, not an invasion: when rivals could hoard armies all game, they
  // overran a new player's land on small maps).
  // catch-up: a trailing house gets 1 good for every K.step points behind the leader, at most K.cap a turn.
  const K = { raids: 3, thr: 0.75, atk: 1, rec: 1, step: 3, cap: 3 };
  // gentle rivals: they settle, build and guard like any bot, and attack only late, at good odds
  DIFF.gentle = { name: 'Gentle', thr: K.thr, start: 13, bonus: 0 };
  const rounds = map => ROUNDS[map] || 12;
  const head = map => HEAD[map] ?? 2;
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
    bc.rec = S.round >= DIFF.gentle.start ? Math.max(0, lim - K.rec) : lim;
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
  return { rounds, head, setup, catchUp, turnBegun, raidSoon, K, ROUNDS, HEAD };
})();
