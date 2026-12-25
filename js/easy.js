// ---------- Easy Vassalia: the real game with fewer choices, gentler pacing, and a Watch mode ----------
// An easy game is an ordinary campaign (same maps, art, board and engine) started with a fixed, gentle setup:
//   * your country's first house, with its first counsellors: no council to choose
//   * the core rules only (settle, build, fight): no events, unrest, research, diplomacy or historical moments
//   * gentle rival bots (DIFF.gentle) that raid only in the last rounds, a length and head start fitted to the map, and
//     extra goods for any house that trails the leader (all in js/easy-rules.js, tuned with tests/easy-balance.js)
//   * no tutorial, advisers, decrees or scholar questions, and a quieter screen (see body.easy in css/easy.css)
// It keeps its own save slot, so it never touches the saved full campaign. Each easy game carries an id (S.eid), and a game
// that ends clears the slot only if the slot holds that same game, so finishing a Watch game never wipes your saved one.
// Watch mode plays your house for you the way the Hint button says, one move at a time, with a few words per move,
// until you press Take over.
const EASY = (() => {
  const SLOT = 'vassalia.easy.v1';
  const W = { on: false, paused: false, run: 0 };
  const gap = () => (window.EASY_GAP || (typeof reduce !== 'undefined' && reduce ? 900 : 1300));

  // ---------- picking a country ----------
  function saved() { try { const o = JSON.parse(localStorage.getItem(SLOT) || 'null'); return o && o.f && MAPS[o.map] && !o.over ? o : null; } catch (e) { return null; } }
  function pick(watch) {
    const box = $('#easyPick .box'), sv = !watch && saved();
    const maps = Object.values(MAPS).sort((a, b) => (b.id === FIRST_MAP) - (a.id === FIRST_MAP) || a.p.length - b.p.length);
    box.innerHTML = `<button class="ghost x" data-act="easyclose" aria-label="Back to the menu">${uic('close', 18)}</button>
      <h2>${watch ? 'Watch a game' : 'Easy game'}</h2>
      <p class="mut">${watch ? 'Pick a country. Take over whenever you like.' : 'Pick a country.'}</p>
      ${sv ? `<button class="eresume" data-act="easyresume">Continue: ${esc(MAPS[sv.map].name)}, round ${sv.round}</button>` : ''}
      <div class="emaps">${maps.map(m => `<button class="emap" data-act="easymap" data-id="${m.id}" data-watch="${watch ? 1 : 0}">
        <span class="eimg">${COVERS[m.id] ? `<img src="${COVERS[m.id]}" alt="" loading="lazy" decoding="async">` : `<span class="svgart">${mapArt(m.id)}</span>`}</span>
        <b>${esc(m.name)}</b><span class="ehouse">${crest(m.houses[0], 20, m.id)}${esc(m.houses[0].name)}</span><span class="mut small">${m.p.length} ${esc(m.units)}${m.id === FIRST_MAP ? ' · best first map' : ''}</span></button>`).join('')}</div>`;
    $('#title').hidden = true; $('#setup').hidden = true; $('#over').hidden = true;
    $('#easyPick').hidden = false;
  }

  // ---------- starting ----------
  function start(map, watch) {
    if (typeof ONLINE !== 'undefined' && ONLINE) leaveOnline();
    $('#easyPick').hidden = true;
    GUIDE.close(); closeQuiz(); scholarOn = false;
    const CO = council(map);
    setMap(map);
    newGame({ map, fid: MAPS[map].houses[0].id, treas: CO.treas[0].k, marsh: CO.marsh[0].id, chan: CO.ch[0].k, rounds: EASY_RULES.rounds(map), diff: 'gentle', rules: Object.fromEntries(RULES.map(k => [k, false])) });
    S.easy = 1; EASY_RULES.setup(); S.eid = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); S.laddered = 1; S.sel = -1; TITLE_PREVIEW = false;
    EASY_RULES.headStart(); const me = S.f[S.hi]; // a head start fitted to the map
    $('#setup').hidden = true; $('#over').hidden = true; $('#title').hidden = true;
    sideTab = null; renderTabs();
    resize(); renderAll(); frame(me.cap);
    EASY_FX.clear(); W.on = !!watch; W.paused = false; S.watched = watch ? 1 : 0; pace(); bar('Watching', -1, 'eye');
    if (!watch) setTimeout(() => herald(theName(S.hi), `Most points after ${S.maxRounds} rounds wins. In the last ${EASY_RULES.K.raids}, rivals raid and a crown is up for grabs.`, me.col), 900);
    runTurn();
  }
  function resume() {
    const sv = saved(); if (!sv) return pick(false);
    $('#easyPick').hidden = true; GUIDE.close(); closeQuiz(); scholarOn = false;
    setMap(sv.map); S = sv; EASY_RULES.setup(); TITLE_PREVIEW = false; logSeen = null; busy = false; W.on = false; W.paused = false; pace(); bar('');
    $('#setup').hidden = true; $('#title').hidden = true;
    resize(); renderAll(); frame(S.f[S.hi].cap); EASY_FX.clear(); EASY_FX.watch();
  }
  // frame the board on your capital, closer in than the whole country (again once the new map's 3D world has settled)
  function frame(cap) {
    const go = () => { if (V3.on) { V3.reset(); V3.zoomBy(0.5); } centreOn(cap); };
    go(); setTimeout(go, 700);
  }
  function save() { if (W.on) return; try { localStorage.setItem(SLOT, JSON.stringify(S)); } catch (e) { } }
  // only the game that is in the slot may clear it (a save from before ids existed has none, and matches a game without one)
  function ended() { EASY_FX.clear(); W.on = false; W.paused = false; pace(); bar(''); try { const o = JSON.parse(localStorage.getItem(SLOT) || 'null'); if (o && o.eid === S.eid) localStorage.removeItem(SLOT); } catch (e) { } }

  // ---------- the caption bar ----------
  // one line: an icon (or the house's coat of arms), a few words, and the controls: pause, speed, Take over
  const ICON = {
    settle: '<path d="M6 21V4"/><path d="M6 4h11l-2.5 4L17 12H6"/>',
    guard: '<path d="M12 3l7 3v5c0 5-3.2 8.3-7 10-3.8-1.7-7-5-7-10V6z"/>',
    army: '<path d="M12 3l7 3v5c0 5-3.2 8.3-7 10-3.8-1.7-7-5-7-10V6z"/><path d="M12 8v8M8 12h8"/>',
    attack: '<path d="M4 4l10 10M14 14l2 2M15 18l3-3M4 20l5-5"/><path d="M20 4L10 14M10 14l-2 2M9 18l-3-3M20 20l-5-5"/>',
    march: '<path d="M4 12h14M13 6l6 6-6 6"/>',
    market: '<path d="M4 10l2-5h12l2 5M4 10h16M5 10v10h14V10M9 20v-5h6v5"/>',
    trade: '<path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5"/>',
    end: '<path d="M7 3h10M7 21h10M8 3c0 5 8 6 8 9s-8 4-8 9M16 3c0 5-8 6-8 9"/>',
    eye: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    pause: '<path d="M9 5v14M15 5v14"/>', play: '<path d="M8 5l11 7-11 7z"/>'
  };
  const svg = (k, s = 20) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k] || ''}</svg>`;
  let speed = 1; try { speed = localStorage.getItem('vassalia.watchSpeed') === '2' ? 2 : 1; } catch (e) { }
  let userFast = null;
  function pace() { // 2x also speeds up the rivals' turns, through the game's own Fast bots switch
    if (W.on) { if (userFast === null) userFast = fast; fast = userFast || speed === 2; }
    else if (userFast !== null) { fast = userFast; userFast = null; }
  }
  function controls() {
    const el = $('#watchBar');
    el.querySelector('.wctl').innerHTML = `<button class="ghost icon" data-act="wpause" aria-label="${W.paused ? 'Play' : 'Pause'}" title="${W.paused ? 'Play' : 'Pause'} (Space)">${svg(W.paused ? 'play' : 'pause', 18)}</button><button class="ghost wspd" data-act="wspeed" aria-label="Speed" title="Speed">${speed}×</button>`;
  }
  function bar(text, who, kind) {
    const el = $('#watchBar');
    document.body.classList.toggle('watching', W.on);
    document.body.classList.toggle('wpaused', W.on && W.paused);
    if (!W.on) { el.hidden = true; return; }
    if (el.hidden) { el.hidden = false; controls(); }
    const f = who >= 0 && S.f[who], cap = el.querySelector('.wcap');
    const mark = kind ? `<span class="wico" style="--c:${f ? f.col : 'var(--gold)'}">${svg(kind)}</span>` : f ? `<span class="wcrest">${crest(f, 26)}</span>` : '';
    cap.innerHTML = `${mark}<span class="wtxt">${esc(text)}</span>`;
    cap.classList.remove('pop'); void cap.offsetWidth; cap.classList.add('pop');
  }

  // ---------- Watch: your house plays itself ----------
  // A few words for each move: what was done, and the one reason that matters (yours only; rivals get just the what).
  function words(phase, p, fresh, mine) {
    const n = P[p] ? P[p].n : '', said = re => fresh.some(l => re.test(l.s)), why = w => mine ? ` · ${w}` : '';
    if (phase === 'claim') return [`Settle ${n}${why(P[p].pr)}`, 'settle'];
    if (phase === 'attack') return said(new RegExp(`stormed §p${p}§`)) ? [`Took ${n}!`, 'attack'] : [`Attack on ${n} fails`, 'attack'];
    if (phase === 'move') return [`March to ${n}${why('front line')}`, 'march'];
    if (phase === 'market') return [`Market in ${n}${why('more goods')}`, 'market'];
    if (phase === 'defend') return [`Guard ${n}${why('rivals near')}`, 'guard'];
    if (phase === 'secure') return said(/raised an army/) ? [`Guard ${n}${why('new land')}`, 'guard'] : [`Steady ${n}${why('new land')}`, 'march'];
    if (phase === 'recruit') return [`Army in ${n}${why('get ready')}`, 'army'];
    return [n, 'eye'];
  }
  // while paused, every step of the game waits here (your moves and the rivals')
  async function hold() { while (W.on && W.paused) await wait(150); }
  const step = () => gap() / speed;
  // one move the Hint would make, done for you: a bank trade first when one is needed (shown as its own step, since
  // trading is the move new players miss), then the move. Returns false when the Hint says to end the turn.
  async function hintMove(id, me) {
    const h = HINT.pick(me); if (h.end || h.p < 0) return false;
    const p = h.p, v = S.pv[p], n = P[p].n, raid = EASY_RULES.raidSoon();
    const kind = v.o === -1 ? 'settle' : v.o !== me ? 'attack' : /market/.test(h.t) ? 'market' : 'army';
    const cost = { settle: claimCost(me), market: marketCost(me), army: recruitCost(me) }[kind];
    if (cost && !has(me, cost)) {
      const before = { ...S.f[me].res }; if (!tryAfford(me, cost)) return false;
      const gave = RES.filter(r => S.f[me].res[r] < before[r]).map(r => RN[r]).join(' and '), got = RES.filter(r => S.f[me].res[r] > before[r]).map(r => RN[r]).join(' and ');
      bar(`Trade ${gave} for ${got} at the bank`, me, 'trade'); renderAll();
      await wait(step()); await hold(); if (!W.on || id !== W.run || S.over) return false;
    }
    let t;
    if (kind === 'settle') { if (!doClaim(me, p)) return false; t = [`Settle ${n} · ${P[p].pr}`, 'settle']; }
    else if (kind === 'market') { if (!doMarket(me, p)) return false; t = [`Market in ${n} · more goods`, 'market']; }
    else if (kind === 'army') { if (!doRecruit(me, p)) return false; t = [`Guard ${n} · ${raid ? 'raids coming' : 'rivals near'}`, 'guard']; }
    else {
      const a = P[p].adj.filter(q => S.pv[q].o === me).sort((x, y) => ready(y) - ready(x))[0];
      const r = a !== undefined && doAttack(me, a, p); if (!r) return false;
      t = [r.won ? `Took ${n}!` : `Attack on ${n} fails`, 'attack'];
    }
    bar(t[0], me, t[1]);
    botFlash = p; centreOn(p); renderAll();
    if (kind === 'settle' || t[0].startsWith('Took')) V3.burst(p, S.f[me].col);
    await wait(step()); await hold();
    return true;
  }
  async function play() {
    const id = ++W.run, me = S.hi;
    busy = true; renderHeader(); S.sel = -1;
    bar(S.crown && S.crown.r === S.round ? `Crown in ${P[S.crown.p].n}` : S.round === S.maxRounds ? 'Last round' : 'Your turn', me); await EASY_FX.done(); await wait(step()); await hold();
    for (let n = 0; n < 40; n++) {
      if (!W.on || id !== W.run || S.over) break;
      if (!(await hintMove(id, me))) break;
    }
    botFlash = -1;
    if (!W.on || id !== W.run) return;
    if (S.over) { busy = false; return finish(); }
    bar('End turn', me, 'end'); await wait(step() * 0.6); await hold();
    if (!W.on || id !== W.run) return;
    busy = false;
    endTurnNow();
  }
  // news at the start of your turn in an easy game: the crown or last-round scene and what the rivals did (js/easy-fx.js),
  // catch-up goods, the raid warning, and (twice a game) a bank-trade tip
  function turnNews(cu) {
    const me = S.hi, f = S.f[me];
    if (S.round > 1) (S.leads = S.leads || [])[S.round - 2] = leader(); // who led after each round, for the story at the end
    const crown = EASY_RULES.crownTurn(); // raised once a game, as the raid rounds begin
    EASY_FX.turn(crown);
    if (cu) { const got = RES.filter(r => cu[r]).map(r => `+${cu[r]} ${RN[r]}`).join(', '); setTimeout(() => toast(`Behind the leader: ${got} to help you catch up`), 2600); }
    if (S.round === DIFF.gentle.start - 1 && !S.raidWarn) { S.raidWarn = 1; setTimeout(() => herald('Rivals are arming', `Next round they may raid your land, and a crown worth points is raised. Guard your borders.`, '#b8473a', 'bad'), 1200); }
    else if (!W.on && (S.tradeTips || 0) < 2 && /^Trade /.test(HINT.pick(me).t)) { S.tradeTips = (S.tradeTips || 0) + 1; setTimeout(() => toast('Tip: short of a good? Press Hint, and the card offers a bank trade that pays for the move.', 6000), 4200); }
  }
  function myTurn() { if (W.on && !S.over) play(); }
  function rivalTurn(fi) { if (W.on) bar(S.f[fi].name, fi); else if (!EASY_FX.snap) { EASY_FX.hideRace(); EASY_FX.remember(); } }
  // how long a rival's move stays on screen when you are playing: a blink for settling and building, a moment for a battle
  // elsewhere, and a real pause, with the camera and crossed swords, for an attack on your land or on the crown
  function rivalPause(p) {
    const l = (S.log[0] || {}).s || '', m = /(stormed|attacked) §p(\d+)§/.exec(l); if (!m) return 90;
    const mine = new RegExp(`(from|but) §f${S.hi}§`).test(l), crown = S.crown && S.crown.p === +m[2];
    if (!mine && !crown) return 260;
    centreOn(p); setTimeout(() => EASY_FX.clash(p, m[1] === 'stormed'), V3.on && !reduce ? 420 : 0); return 1500;
  }
  function rivalMove(fi, p) { if (!W.on || p === null || !P[p]) return; const [t, k] = words(S.f[fi].bp, p, S.log.slice(0, 3), false); bar(t, fi, k); }
  function takeOver() {
    W.on = false; W.paused = false; W.run++; botFlash = -1; pace(); bar(''); if (S) S.took = 1;
    if (S && !S.over && S.turn === S.hi) busy = false;
    if (S && !S.over) save(); // the game is yours now, so it is kept straight away
    renderAll();
    if (S && !S.over && S.turn === S.hi) herald('Your move', '', S.f[S.hi].col);
  }
  function watchNow() { if (!S || !S.easy || S.over) return; W.on = true; W.paused = false; S.watched = 1; S.sel = -1; pace(); bar('Watching', -1, 'eye'); if (S.turn === S.hi && !busy) play(); }
  function quiet() { EASY_FX.clear(); W.on = false; W.paused = false; W.run++; pace(); bar(''); }
  function togglePause() { if (!W.on) return; W.paused = !W.paused; controls(); document.body.classList.toggle('wpaused', W.paused); }
  function toggleSpeed() { speed = speed === 2 ? 1 : 2; try { localStorage.setItem('vassalia.watchSpeed', String(speed)); } catch (e) { } pace(); controls(); }
  // keys while watching: Space pauses, T takes over; End turn and Hint keys do nothing
  document.addEventListener('keydown', e => {
    if (!W.on || e.target.closest('input,select,textarea') || modalOpen()) return;
    if (e.key === ' ') { e.preventDefault(); e.stopImmediatePropagation(); togglePause(); }
    else if (e.key === 't' || e.key === 'T') { e.stopImmediatePropagation(); takeOver(); }
    else if (/^[eEhH]$/.test(e.key)) e.stopImmediatePropagation();
  }, true);

  // ---------- the result screen of an easy game ----------
  function overButtons() {
    const name = MAPS[S.map].name;
    return S.watched && !S.took
      ? `<button data-act="easymap" data-id="${S.map}" data-watch="0">Play ${esc(name)} yourself</button><button class="ghost" data-act="easy">Another country</button><button class="ghost" data-act="close">Look at the map</button>`
      : `<button data-act="easymap" data-id="${S.map}" data-watch="0">Play again</button><button class="ghost" data-act="easy">Another country</button><button class="ghost" data-act="newgame">Try the full game</button>`;
  }
  // the story of the race, for the result screen: who led when, and by how much it ended ("You overtook Characene in
  // round 5 and won by 2 points."). Close finishes are the point of an easy game, so the result says how close it was.
  function story() {
    const me = S.hi, rk = ranking(), fin = rk[0].i, L = (S.leads || []).filter(x => x !== undefined).concat(fin);
    const m = rk[0].s.total - rk[1].s.total, pts = n => `${n} point${n === 1 ? '' : 's'}`, nm = i => S.f[i].name;
    const by = m ? `by ${pts(m)}` : 'on a tie-break';
    // L[i] is the leader after round i + 1, and the last entry the final result
    let k = L.length - 1; while (k > 0 && L[k - 1] === fin) k--; // from L[k] on, the winner led for good
    const when = k === L.length - 1 ? 'in the last round' : `in round ${k + 1}`;
    const cr = S.crown && S.pv[S.crown.p].o === fin && m < S.crown.v ? ' The crown decided it.' : ''; // without it, the winner would not have won
    if (fin === me) return (k === 0 ? `You led from the first turn and won ${by}.` : `You overtook ${nm(L[k - 1])} ${when} and won ${by}.`) + cr;
    const mine = rk.find(x => x.i === me), gap = rk[0].s.total - (mine ? mine.s.total : 0);
    const j = L.lastIndexOf(me);
    if (j >= 0) return `${nm(L[j + 1])} overtook you in round ${j + 2}${L[j + 1] === fin ? '' : `, and ${nm(fin)} won`}. You finished ${pts(gap)} behind.${cr}`;
    return `${nm(fin)} led ${k === 0 ? 'from the first round' : `from round ${k + 1}`}. You finished ${pts(gap)} behind.${cr}`;
  }
  // a short hint: the first words of the full Hint, without the reasons
  function shortHint(t) {
    if (/^(Save up|Nothing is worth)/.test(t)) return 'End your turn and save up';
    // keep the exact trade, drop where the bank is and the reasons: "Trade 2 Gold for 1 Materials, then build a market in Saladin"
    const s = t.replace(/ with the bank \(in the Market\)/, ' at the bank').split(/[:.]/)[0];
    return s[0].toUpperCase() + s.slice(1);
  }

  // a link straight into an easy game: ?easy=irq, or ?watch=irq (any map id; empty means the best first map)
  function boot() {
    const q = new URLSearchParams(location.search), w = q.has('watch'), m = q.get(w ? 'watch' : 'easy');
    if (!w && !q.has('easy')) return;
    const map = MAPS[m] ? m : FIRST_MAP;
    setTimeout(() => start(map, w), 300);
  }
  return { pick, start, resume, save, ended, myTurn, turnNews, rivalTurn, rivalPause, rivalMove, takeOver, watchNow, togglePause, toggleSpeed, hold, overButtons, story, shortHint, quiet, boot, get watching() { return W.on; } };
})();
EASY.boot();
