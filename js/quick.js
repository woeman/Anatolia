// ---------- The Crown Race: a quick game of Vassalia ----------
// A short game on a small map: eight rounds, first house to the target score wins at once,
// and each round one frontier province is the Crown. Whoever holds it when the round ends
// earns a crown, worth 2 points. Rivals chase the Crown too, so every round is a little race.
//
// Nothing in engine.js changes: this file wraps a few engine and screen functions, and every
// wrapper does exactly what it did before unless S.quick is set. Campaigns play as they always have.
// The first half needs only the engine (tests/quick-sim.js loads it); the second half is the screens.

const QUICK = {
  ROUNDS: 8,
  CROWN: 2, // points a crown is worth
  KEY: 'vassalia.quick.v1', // its own save slot, so a quick game never touches a saved campaign
  MAPS: ['irq', 'irl', 'chn', 'pak'], // the small maps: a game fits in a lunch break
  // houses dealt in a quick game: the starts that win a fair share of races (25 to 75 per cent when a bot
  // plays them in tests/quick-sim.js), so nobody is dealt a hopeless corner or a walkover
  FAIR: { irq: [1, 2, 5, 6, 7], irl: [0, 2, 3, 6, 7], chn: [1, 3, 4, 7], pak: [1, 3, 6, 7] },
  RULES: { unrest: false, research: false, diplo: false, events: true, cunning: true, crises: false },
  // the score that wins at once. Tuned in tests/quick-sim.js so rivals reach it near the end of
  // round 8 about half the time when nobody pushes, and a player who keeps the Crown gets there sooner.
  target(np) { return Math.round(24 + np * 0.06); },
  on() { return !!(S && S.quick); },
};

// start a quick game: o is the usual newGame options; the rest is set here
QUICK.newGame = function (o) {
  newGame({ ...o, rounds: QUICK.ROUNDS, rules: { ...QUICK.RULES } });
  S.quick = { target: QUICK.target(NP), crowns: S.f.map(() => 0), prize: -1, last: null, t0: Date.now(), history: [] };
  S.laddered = 1; // a quick game never moves the new-player rule ladder on
  S.f.forEach(f => { f.res = { F: 3, M: 3, G: 3 }; }); // a fuller purse, so the first turn already does something
  QUICK.pickPrize();
};

// the Crown: a province next to the player's land that they don't hold, best of all one a rival borders too
QUICK.pickPrize = function () {
  const q = S.quick, alive = S.f.map((f, i) => i).filter(i => S.f[i].alive);
  if (!alive.length) return;
  const h = S.hi >= 0 && S.f[S.hi].alive ? S.hi : alive[Math.floor(RNG() * alive.length)];
  const c = [], w = [];
  for (let p = 0; p < NP; p++) {
    if (isCap(p) || S.pv[p].o === h || p === q.prize) continue;
    if (!P[p].adj.some(x => S.pv[x].o === h)) continue;
    const contested = P[p].adj.some(x => S.pv[x].o >= 0 && S.pv[x].o !== h);
    c.push(p); w.push(1 + (S.pv[p].o === -1 ? 1 : 0) + (contested ? 2 : 0) + (isKey(p) ? 1 : 0));
  }
  if (!c.length) { for (let p = 0; p < NP; p++) if (!isCap(p) && S.pv[p].o !== h) { c.push(p); w.push(1); } }
  if (!c.length) { q.prize = -1; return; }
  let r = RNG() * w.reduce((a, b) => a + b, 0), k = 0;
  while (k < c.length - 1 && (r -= w[k]) > 0) k++;
  q.prize = c[k];
  log(-1, `The Crown rests on §p${q.prize}§ this round.`);
};

QUICK.score = fi => scoreOf(fi).total;
// anyone at the target wins at once; if two get there together, the higher score takes it
QUICK.check = function () {
  if (!QUICK.on() || S.over) return;
  let best = -1, bs = -1;
  S.f.forEach((f, i) => { if (!f.alive) return; const s = QUICK.score(i); if (s >= S.quick.target && s > bs) { bs = s; best = i; } });
  if (best >= 0) { S.over = { type: 'race', fi: best }; log(best, `§f${best}§ reached ${S.quick.target} points and won the Crown Race.`); }
};

// the end of a round: the Crown goes to whoever holds it, then a new one is set
QUICK.roundEnd = function (r) {
  const q = S.quick, p = q.prize, h = p >= 0 ? S.pv[p].o : -1;
  if (h >= 0 && S.f[h].alive) { q.crowns[h] = (q.crowns[h] || 0) + 1; log(h, `§f${h}§ held §p${p}§ at the end of round ${r} and won the Crown.`); }
  q.last = { p, h, r };
  q.history.push({ r, p, h });
  QUICK.check();
  if (!S.over) QUICK.pickPrize();
};

// ---------- engine wrappers (no change at all unless S.quick is set) ----------
(function () {
  const _score = scoreOf;
  scoreOf = function (fi) {
    const s = _score(fi);
    if (S && S.quick) { const c = S.quick.crowns[fi] || 0; s.crowns = c; s.total += c * QUICK.CROWN; }
    return s;
  };
  const _next = nextTurn;
  nextTurn = function () {
    if (!QUICK.on()) return _next();
    const r = S.round, ok = _next();
    if (S.round !== r || (S.over && S.over.type === 'rounds')) {
      const final = S.over && S.over.type === 'rounds';
      if (final) S.over = null; // let the last Crown count first
      QUICK.roundEnd(r);
      if (final && !S.over) S.over = { type: 'rounds' };
    }
    return S.over ? false : ok;
  };
  const _after = afterChange;
  afterChange = function (fi) { _after(fi); QUICK.check(); };
  // rivals want the Crown too: once a turn, a bot next to it settles it or attacks it when the odds are good
  const _bot = botStep;
  botStep = function (fi) {
    if (!QUICK.on() || S.over) return S.over ? null : _bot(fi);
    const f = S.f[fi], p = S.quick.prize;
    if (p >= 0 && !f.bc.qz && S.pv[p].o !== fi) {
      f.bc.qz = 1;
      const v = S.pv[p];
      if (v.o === -1 && adjOwned(fi, p) && tryAfford(fi, claimCost(fi)) && doClaim(fi, p)) { QUICK.check(); return p; }
      if (v.o >= 0 && relOf(fi, v.o) === 0 && S.round >= 2 && RNG() < 0.8) {
        let from = -1, bp = 0;
        for (const x of P[p].adj) {
          if (S.pv[x].o !== fi) continue;
          const k = ready(x); if (k < 1) continue;
          const [ab, db] = bonuses(fi, p), pr = winProb(k, v.a, ab, db);
          if (pr > bp) { bp = pr; from = x; }
        }
        if (from >= 0 && bp >= 0.55) { doAttack(fi, from, p); QUICK.check(); return p; }
      }
    }
    const r = _bot(fi);
    QUICK.check();
    return S.over ? null : r;
  };
})();

// ---------- the screens (skipped when only the engine is loaded) ----------
if (typeof renderTitle === 'function') (function () {
  const $q = s => document.querySelector(s);
  const qset = { map: null, fid: null };
  let fastWas = null;
  const stored = () => { try { return localStorage.getItem('anatolia81.fast') === '1'; } catch (e) { return fast; } };

  // ---- saving: a quick game keeps to its own slot ----
  const _save = save, _clear = clearSave, _erase = eraseProgress;
  save = function () { if (!QUICK.on()) return _save(); if (ONLINE) return; try { localStorage.setItem(QUICK.KEY, JSON.stringify(S)); } catch (e) { } };
  clearSave = function () { if (!QUICK.on()) return _clear(); try { localStorage.removeItem(QUICK.KEY); } catch (e) { } };
  eraseProgress = function () { try { localStorage.removeItem(QUICK.KEY); } catch (e) { } return _erase(); };
  QUICK.saved = function () {
    try {
      const o = JSON.parse(localStorage.getItem(QUICK.KEY) || 'null');
      return o && o.quick && !o.over && o.f && o.f[o.turn] && o.f[o.turn].human && MAPS[o.map] ? o : null;
    } catch (e) { return null; }
  };

  // bots play quickly in a race; the Fast bots setting comes back for campaigns
  function speedUp() { if (fastWas === null) fastWas = stored(); fast = true; }
  function speedBack() { fast = stored(); fastWas = null; }
  const _begin = begin, _resume = resumeSave;
  begin = function (t) { speedBack(); return _begin(t); };
  resumeSave = function () { const r = _resume(); if (r) speedBack(); return r; };

  // ---- the quick setup sheet: one choice of land, a house dealt at random, and go ----
  function smallMaps() { return QUICK.MAPS.filter(m => MAPS[m]); }
  function fairHouses(map) {
    const hs = MAPS[map].houses, ok = (QUICK.FAIR[map] || []).map(i => map + i), f = hs.filter(h => ok.includes(h.id));
    return f.length ? f : hs;
  }
  function deal(map) {
    const hs = fairHouses(map);
    qset.map = map; qset.fid = hs[Math.floor(Math.random() * hs.length)].id;
  }
  function councilFor(map) {
    const CO = typeof council === 'function' ? council(map) : null, r = a => a[Math.floor(Math.random() * a.length)];
    if (!CO) return {};
    const base = l => l.filter(x => !x.late);
    return { treas: r(base(CO.treas)).k, marsh: r(CO.marsh).id, chan: r(base(CO.ch)).k };
  }
  function renderQuickSetup() {
    const box = $q('#qsetup .box'), maps = smallMaps();
    if (!qset.map || !maps.includes(qset.map)) deal(maps.includes(opt.map) ? opt.map : maps[0]);
    const m = MAPS[qset.map], h = m.houses.find(x => x.id === qset.fid) || m.houses[0];
    const tgt = QUICK.target(m.p.length);
    box.innerHTML = `<div class="qhead"><span class="kicker">A quick game</span><h2>The Crown Race</h2>
      <p>Be the first house to <b>${tgt} points</b>, or lead after <b>${QUICK.ROUNDS} rounds</b>. Each round a <b>Crown</b> sits on a province next to you. Hold it when the round ends for <b>+${QUICK.CROWN}</b>. Your rivals want it too.</p></div>
      <div class="qlbl">Choose a land</div>
      <div class="qmaps">${maps.map(id => `<button class="qmap" data-act="qmap" data-id="${id}" aria-pressed="${id === qset.map}"><span class="art" aria-hidden="true">${mapArt(id)}</span><b>${esc(MAPS[id].name)}</b><span class="mut small">${MAPS[id].p.length} ${MAPS[id].units} · ${MAPS[id].bots} rival${MAPS[id].bots > 1 ? 's' : ''}</span></button>`).join('')}</div>
      <div class="qlbl">Your house</div>
      <div class="qhouse">${crest(h, 56, qset.map)}<div><b>${esc(h.name)}</b><span class="mut small">Capital ${esc(h.cap)}</span><p class="small">${esc(h.blurb)}</p></div><button class="ghost qdeal" data-act="qdeal">${uic('dice', 16)} Another</button></div>
      <p class="mut small">Your council is chosen for you. Core rules only: settle, build, march. No research or treaties to slow you down.</p>
      <div class="btns"><button class="qgo" data-act="qgo">Start the race</button><button class="ghost" data-act="qback">Back</button></div>`;
  }
  function openQuickSetup() { $q('#title').hidden = true; renderQuickSetup(); $q('#qsetup').hidden = false; }

  QUICK.begin = function () {
    const map = qset.map || smallMaps()[0];
    GUIDE.close(); if (typeof closeQuiz === 'function') closeQuiz();
    setMap(map);
    QUICK.newGame({ map, fid: qset.fid || map + '0', ...councilFor(map), diff: 'normal' });
    S.sel = -1; TITLE_PREVIEW = false; logSeen = null; speedUp();
    $q('#qsetup').hidden = true; $q('#setup').hidden = true; $q('#over').hidden = true; $q('#title').hidden = true;
    resize(); renderAll(); if (V3.on) { V3.reset(); V3.zoomBy(0.62); } centreOn(S.f[S.hi].cap);
    save();
    herald('The Crown Race', `First to ${S.quick.target} points wins. The Crown sits on ${P[S.quick.prize] ? P[S.quick.prize].n : 'a province near you'}: hold it when round 1 ends.`, '#c9a65b', 'idea');
    runTurn();
  };
  QUICK.resume = function () {
    const sv = QUICK.saved(); if (!sv) return false;
    setMap(sv.map); S = sv; TITLE_PREVIEW = false; logSeen = null; speedUp();
    $q('#qsetup').hidden = true; $q('#setup').hidden = true; $q('#title').hidden = true; busy = false;
    resize(); if (V3.on) V3.reset(); renderAll(); centreOn(S.f[S.hi].cap);
    toast(`Back in the race · round ${S.round} of ${S.maxRounds}, your turn`);
    return true;
  };

  // ---- the race strip: you and your rivals against the target, the round, and the Crown ----
  let strip = function () {
    let el = $q('#race');
    if (!el) { el = document.createElement('div'); el.id = 'race'; el.className = 'race'; document.body.appendChild(el); }
    if (!QUICK.on() || TITLE_PREVIEW) { el.hidden = true; document.body.classList.remove('quick'); return; }
    document.body.classList.add('quick');
    el.hidden = false;
    const q = S.quick, t = q.target, p = q.prize;
    const rows = S.f.map((f, i) => ({ i, s: QUICK.score(i), f })).filter(x => x.f.alive).sort((a, b) => b.s - a.s);
    const holder = p >= 0 ? S.pv[p].o : -1;
    el.innerHTML = `<div class="rhead"><span class="rround">${S.round === S.maxRounds ? '<b>Final round</b>' : `Round <b>${S.round}</b> of ${S.maxRounds}`}</span><span class="rgoal">First to <b>${t}</b></span></div>
      <div class="rbars">${rows.map(x => `<div class="rbar${x.i === S.hi ? ' me' : ''}" title="${esc(x.f.name)}: ${x.s} of ${t}"><i style="width:${Math.min(100, x.s / t * 100)}%;background:${x.f.col}"></i><span>${x.i === S.hi ? 'You' : esc(x.f.name.replace(/^(The |House of )/, ''))}</span><b>${x.s}${q.crowns[x.i] ? ` <em aria-label="${q.crowns[x.i]} crowns">${'♛'.repeat(Math.min(4, q.crowns[x.i]))}${q.crowns[x.i] > 4 ? '+' : ''}</em>` : ''}</b></div>`).join('')}</div>
      ${p >= 0 ? `<button class="rcrown" data-act="qcrown"><span class="crownic" aria-hidden="true">♛</span><span>Crown: <b>${esc(P[p].n)}</b></span><span class="mut">${holder === S.hi ? 'Yours. Hold it!' : holder >= 0 ? `held by ${esc(S.f[holder].name)}` : 'unclaimed'}</span></button>` : ''}`;
  }
  const _renderAll = renderAll;
  renderAll = function () { const r = _renderAll.apply(this, arguments); try { strip(); } catch (e) { } return r; };
  // the Crown province gets a gold pin over the map, flat or 3D, placed with the labels
  let lastProj = null;
  function placePin(proj) {
    const layer = $q('#labels'); if (!layer) return;
    let pin = $q('#crownpin');
    if (!pin) { pin = document.createElement('button'); pin.id = 'crownpin'; pin.className = 'crownpin'; pin.dataset.act = 'qcrown'; pin.setAttribute('aria-label', 'The Crown'); pin.innerHTML = '<span>♛</span>'; layer.appendChild(pin); }
    const p = QUICK.on() && !TITLE_PREVIEW ? S.quick.prize : -1, pt = p >= 0 && proj ? proj(p) : null;
    if (!pt) { pin.hidden = true; return; }
    pin.hidden = false; pin.style.transform = `translate(${Math.round(pt[0])}px, ${Math.round(pt[1])}px)`;
    const h = S.pv[p].o; pin.classList.toggle('mine', h === S.hi); pin.style.setProperty('--c', h >= 0 ? S.f[h].col : '#f3d27a');
  }
  if (typeof LBL === 'object' && LBL.place) {
    const _place = LBL.place;
    LBL.place = function (proj, zf) { const r = _place.apply(this, arguments); lastProj = proj; try { placePin(proj); } catch (e) { } return r; };
  }
  const _strip = strip;
  strip = function () { _strip(); try { placePin(lastProj); } catch (e) { } };
  QUICK.strip = strip;

  // a round that ends with the Crown changing hands gets a herald, and the last round gets a warning
  let lastSeen = null;
  const _runTurn = runTurn;
  runTurn = function () {
    if (QUICK.on() && S.quick.last && S.quick.last !== lastSeen && S.hi >= 0) {
      lastSeen = S.quick.last;
      const L = S.quick.last, nm = L.p >= 0 ? P[L.p].n : '';
      if (L.h === S.hi) { herald('You won the Crown', `${nm} was yours when round ${L.r} ended: +${QUICK.CROWN} points.`, '#c9a65b', 'idea'); if (typeof SFX !== 'undefined') SFX.play('coin'); }
      else if (L.h >= 0) herald(`${S.f[L.h].name} took the Crown`, `They held ${nm} when round ${L.r} ended. The next Crown sits on ${P[S.quick.prize] ? P[S.quick.prize].n : 'another province'}.`, S.f[L.h].col);
      else if (S.round === S.maxRounds) herald('Final round', `The leader after this round wins. The last Crown sits on ${P[S.quick.prize] ? P[S.quick.prize].n : 'a province near you'}.`, '#c9a65b');
      if (S.round === S.maxRounds && L.h >= 0) setTimeout(() => toast(`Final round. The leader when it ends wins.`, 5000), 2600);
    }
    return _runTurn.apply(this, arguments);
  };

  // ---- the result ----
  const _finish = finish;
  finish = function () {
    if (!QUICK.on()) return _finish.apply(this, arguments);
    busy = false; clearSave(); renderAll();
    const q = S.quick, rk = ranking(), o = S.over || { type: 'rounds' }, me = S.hi;
    let won = false, head, sub;
    if (o.type === 'defeat') { head = 'Knocked out of the race'; sub = 'Your last province fell. Try again: the race is short.'; }
    else if (o.type === 'domination') { won = o.fi === me; head = won ? 'You hold every capital' : `${S.f[o.fi].name} took every capital`; sub = won ? 'A clean sweep ends the race early.' : 'They swept the board.'; }
    else if (o.type === 'race') { won = o.fi === me; head = won ? 'First to the line' : `${S.f[o.fi].name} win the race`; sub = `${won ? 'You' : 'They'} reached ${q.target} points in round ${S.round} of ${S.maxRounds}.`; }
    else { const w = rk[0].i; won = w === me; head = won ? 'You lead at the bell' : `${S.f[w].name} lead at the bell`; sub = `Nobody reached ${q.target}, so the leader after round ${S.maxRounds} wins.`; }
    const mins = Math.round((Date.now() - (q.t0 || Date.now())) / 60000), took = mins > 0 && mins < 120 ? ` A ${mins}-minute game.` : '';
    const mine = me >= 0 ? q.crowns[me] || 0 : 0;
    const meF = me >= 0 ? S.f[me] : null;
    $q('#over .box').innerHTML = `<div class="overhero quickover ${won ? 'won' : 'lost'}"><span class="svgart">${mapArt(MAPD.id, 'o')}</span><div class="ovt">${meF ? crest(meF, 80) : ''}<div><span class="kicker">${won ? 'The Crown Race is yours' : 'The Crown Race'}</span><h2>${esc(head)}</h2><p>${esc(sub + took)}</p></div></div></div>
      <table class="stack"><thead><tr><th>House</th><th class="n">${esc(MAPD.units[0].toUpperCase() + MAPD.units.slice(1))}</th><th class="n">Crowns</th><th class="n">Score</th></tr></thead><tbody>${rk.map(({ i, s }) => `<tr class="${i === me ? 'me' : ''}"><td>${fn(i)}</td><td class="n">${s.prov}</td><td class="n">${q.crowns[i] || 0}</td><td class="n"><b>${s.total}</b></td></tr>`).join('')}</tbody></table>
      <p class="mut">${mine ? `You won the Crown ${mine === 1 ? 'once' : mine + ' times'}.` : 'You never held the Crown at a round’s end.'} ${S.stats.atk} battles were fought.</p>
      <div class="btns"><button data-act="qagain">Race again</button><button class="ghost" data-act="qother">Another land</button><button class="ghost" data-act="close">Look at the map</button></div>`;
    $q('#over').hidden = false;
    if (typeof SFX !== 'undefined') SFX.play(won ? 'victory' : 'defeat');
    if (typeof MUSIC !== 'undefined') MUSIC.ended(won);
  };

  // ---- the title screen gets the quick game near the top ----
  function addQuickBtn() {
    const btns = $q('#title .tbtns'); if (!btns || btns.querySelector('.quickbtn')) return;
    const sv = QUICK.saved(), inQuick = QUICK.on() && !S.over && !TITLE_PREVIEW;
    const b = document.createElement('button');
    b.className = 'quickbtn'; b.dataset.act = inQuick ? 'tclose' : sv ? 'qresume' : 'quick';
    b.innerHTML = `<span class="crownic" aria-hidden="true">♛</span><span><b>${inQuick ? 'Back to the race' : sv ? `Continue the race: ${esc(MAPS[sv.map].name)}, round ${sv.round}` : 'Quick game'}</b><small>${inQuick || sv ? 'Your Crown Race is waiting' : `The Crown Race · ${QUICK.ROUNDS} rounds · about 15 minutes`}</small></span>`;
    btns.insertBefore(b, btns.children[1] || null);
    if (sv && !inQuick) { const n = document.createElement('button'); n.className = 'ghost'; n.dataset.act = 'quick'; n.textContent = 'New quick game'; btns.insertBefore(n, b.nextSibling); }
  }
  const _title = renderTitle;
  renderTitle = function () { const r = _title.apply(this, arguments); addQuickBtn(); return r; };
  addQuickBtn(); // the title screen was drawn before this file loaded

  // the quick game's own screen
  const qs = document.createElement('section');
  qs.id = 'qsetup'; qs.className = 'modal qsetup'; qs.hidden = true;
  qs.setAttribute('role', 'dialog'); qs.setAttribute('aria-label', 'Quick game');
  qs.innerHTML = '<div class="box"></div>';
  document.body.appendChild(qs);

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const a = b.dataset.act;
    if (a === 'quick') { if (S && !S.over && !TITLE_PREVIEW && !QUICK.on() && !ONLINE) { if (typeof SFX !== 'undefined') SFX.play('click'); } openQuickSetup(); }
    else if (a === 'qmap') { deal(b.dataset.id); renderQuickSetup(); }
    else if (a === 'qdeal') { const hs = fairHouses(qset.map), i = hs.findIndex(h => h.id === qset.fid); qset.fid = hs[(i + 1) % hs.length].id; renderQuickSetup(); }
    else if (a === 'qgo') { if (typeof SFX !== 'undefined') SFX.play('turn'); QUICK.begin(); }
    else if (a === 'qback') { $q('#qsetup').hidden = true; showTitle(); }
    else if (a === 'qresume') { if (!QUICK.resume()) openQuickSetup(); }
    else if (a === 'qagain') { $q('#over').hidden = true; QUICK.begin(); }
    else if (a === 'qother') { $q('#over').hidden = true; TITLE_PREVIEW = true; openQuickSetup(); }
    else if (a === 'qcrown') { if (QUICK.on() && S.quick.prize >= 0) { S.sel = S.quick.prize; renderAll(); centreOn(S.quick.prize); } }
  });
  // leaving for the main menu or a new campaign hides the strip
  document.addEventListener('click', e => { const b = e.target.closest('[data-act="newyes"],[data-act="again"]'); if (b) setTimeout(strip, 0); });
})();
