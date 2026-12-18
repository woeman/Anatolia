// ---------- Easy Vassalia: the real game with fewer choices, gentler pacing, and a Watch mode ----------
// An easy game is an ordinary campaign (same maps, art, board and engine) started with a fixed, gentle setup:
//   * your country's first house, with its first counsellors: no council to choose
//   * the core rules only (settle, build, fight): no events, unrest, research, diplomacy or historical moments
//   * gentle rival bots (DIFF.gentle), 12 rounds, and a small head start of goods
//   * no tutorial, advisers, decrees or scholar questions, and a quieter screen (see body.easy in css/easy.css)
// It keeps its own save slot, so it never touches the saved full campaign. Each easy game carries an id (S.eid), and a game
// that ends clears the slot only if the slot holds that same game, so finishing a Watch game never wipes your saved one.
// Watch mode plays your house for you, one move at a time, with a few words per move, until you press Take over.
const EASY = (() => {
  const SLOT = 'vassalia.easy.v1';
  // gentle rivals, for easy games only: they settle, build markets and guard their borders like any bot, but never
  // start a war (their first attack round, 13, is past the 12-round game). An easy game is a race for land and
  // markets, and any fighting is yours to start. (Tried: attacks from round 9 or 11; the hoarded armies then
  // overran a new player's land on small maps such as Iraq.)
  DIFF.gentle = { name: 'Gentle', thr: 0.9, start: 13, bonus: 0 };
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
    newGame({ map, fid: MAPS[map].houses[0].id, treas: CO.treas[0].k, marsh: CO.marsh[0].id, chan: CO.ch[0].k, rounds: 12, diff: 'gentle', rules: Object.fromEntries(RULES.map(k => [k, false])) });
    S.easy = 1; S.eid = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); S.laddered = 1; S.sel = -1; TITLE_PREVIEW = false;
    const me = S.f[S.hi]; for (const r of RES) me.res[r] += 2; // a gentle head start
    $('#setup').hidden = true; $('#over').hidden = true; $('#title').hidden = true;
    sideTab = null; renderTabs();
    resize(); renderAll(); frame(me.cap);
    W.on = !!watch; W.paused = false; S.watched = watch ? 1 : 0; pace(); bar('Watching', -1, 'eye');
    if (!watch) setTimeout(() => herald(theName(S.hi), `Most points after ${S.maxRounds} rounds wins`, me.col), 900);
    runTurn();
  }
  function resume() {
    const sv = saved(); if (!sv) return pick(false);
    $('#easyPick').hidden = true; GUIDE.close(); closeQuiz(); scholarOn = false;
    setMap(sv.map); S = sv; TITLE_PREVIEW = false; logSeen = null; busy = false; W.on = false; W.paused = false; pace(); bar('');
    $('#setup').hidden = true; $('#title').hidden = true;
    resize(); renderAll(); frame(S.f[S.hi].cap);
  }
  // frame the board on your capital, closer in than the whole country (again once the new map's 3D world has settled)
  function frame(cap) {
    const go = () => { if (V3.on) { V3.reset(); V3.zoomBy(0.5); } centreOn(cap); };
    go(); setTimeout(go, 700);
  }
  function save() { if (W.on) return; try { localStorage.setItem(SLOT, JSON.stringify(S)); } catch (e) { } }
  // only the game that is in the slot may clear it (a save from before ids existed has none, and matches a game without one)
  function ended() { W.on = false; W.paused = false; pace(); bar(''); try { const o = JSON.parse(localStorage.getItem(SLOT) || 'null'); if (o && o.eid === S.eid) localStorage.removeItem(SLOT); } catch (e) { } }

  // ---------- the caption bar ----------
  // one line: an icon (or the house's coat of arms), a few words, and the controls: pause, speed, Take over
  const ICON = {
    settle: '<path d="M6 21V4"/><path d="M6 4h11l-2.5 4L17 12H6"/>',
    guard: '<path d="M12 3l7 3v5c0 5-3.2 8.3-7 10-3.8-1.7-7-5-7-10V6z"/>',
    army: '<path d="M12 3l7 3v5c0 5-3.2 8.3-7 10-3.8-1.7-7-5-7-10V6z"/><path d="M12 8v8M8 12h8"/>',
    attack: '<path d="M4 4l10 10M14 14l2 2M15 18l3-3M4 20l5-5"/><path d="M20 4L10 14M10 14l-2 2M9 18l-3-3M20 20l-5-5"/>',
    march: '<path d="M4 12h14M13 6l6 6-6 6"/>',
    market: '<path d="M4 10l2-5h12l2 5M4 10h16M5 10v10h14V10M9 20v-5h6v5"/>',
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
  async function play() {
    const id = ++W.run, me = S.hi, f = S.f[me];
    busy = true; renderHeader(); S.sel = -1;
    // while the gentle rivals hold back, one guard a turn is plenty; the rest goes on growing
    if (!f.bc.def && S.round < DIFF.gentle.start - 1) f.bc.def = 2;
    bar('Your turn', me); await wait(step()); await hold();
    for (let n = 0; n < 40; n++) {
      if (!W.on || id !== W.run || S.over) break;
      const top = S.log[0], diff = S.diff;
      S.diff = 'normal'; // your house plays a little bolder than the relaxed rivals
      let p; try { p = botStep(me); } finally { S.diff = diff; }
      if (p === null) break;
      const phase = f.bp; // botStep stops on the phase that acted
      const fresh = []; for (const l of S.log) { if (l === top) break; fresh.push(l); }
      const [t, k] = words(phase, p, fresh, true);
      bar(t, me, k);
      botFlash = p; centreOn(p); renderAll();
      if (k === 'settle' || t.startsWith('Took')) V3.burst(p, f.col);
      await wait(step()); await hold();
    }
    botFlash = -1;
    if (!W.on || id !== W.run) return;
    if (S.over) { busy = false; return finish(); }
    bar('End turn', me, 'end'); await wait(step() * 0.6); await hold();
    if (!W.on || id !== W.run) return;
    busy = false;
    endTurnNow();
  }
  function myTurn() { if (W.on && !S.over) play(); }
  function rivalTurn(fi) { if (W.on) bar(S.f[fi].name, fi); }
  function rivalMove(fi, p) { if (!W.on || p === null || !P[p]) return; const [t, k] = words(S.f[fi].bp, p, S.log.slice(0, 3), false); bar(t, fi, k); }
  function takeOver() {
    W.on = false; W.paused = false; W.run++; botFlash = -1; pace(); bar(''); if (S) S.took = 1;
    if (S && !S.over && S.turn === S.hi) busy = false;
    if (S && !S.over) save(); // the game is yours now, so it is kept straight away
    renderAll();
    if (S && !S.over && S.turn === S.hi) herald('Your move', '', S.f[S.hi].col);
  }
  function watchNow() { if (!S || !S.easy || S.over) return; W.on = true; W.paused = false; S.watched = 1; S.sel = -1; pace(); bar('Watching', -1, 'eye'); if (S.turn === S.hi && !busy) play(); }
  function quiet() { W.on = false; W.paused = false; W.run++; pace(); bar(''); }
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
  // a short hint: the first words of the full Hint, without the reasons
  function shortHint(t) {
    if (/^(Save up|Nothing is worth)/.test(t)) return 'End your turn and save up';
    // keep the exact trade, drop where the bank is and the reasons: "Trade 2 Gold for 1 Materials, then build a market in Saladin"
    const s = t.replace(/ with the bank \(in House\)/, '').split(/[:.]/)[0];
    return s[0].toUpperCase() + s.slice(1);
  }

  // a link straight into an easy game: ?easy=irq, or ?watch=irq (any map id; empty means the best first map)
  function boot() {
    const q = new URLSearchParams(location.search), w = q.has('watch'), m = q.get(w ? 'watch' : 'easy');
    if (!w && !q.has('easy')) return;
    const map = MAPS[m] ? m : FIRST_MAP;
    setTimeout(() => start(map, w), 300);
  }
  return { pick, start, resume, save, ended, myTurn, rivalTurn, rivalMove, takeOver, watchNow, togglePause, toggleSpeed, hold, overButtons, shortHint, quiet, boot, get watching() { return W.on; } };
})();
EASY.boot();
