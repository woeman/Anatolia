// ---------- Easy Vassalia: the real game with fewer choices, gentler pacing, and a Watch mode ----------
// An easy game is an ordinary campaign (same maps, art, board and engine) started with a fixed, gentle setup:
//   * your country's first house, with its first counsellors: no council to choose
//   * the core rules only (settle, build, fight): no events, unrest, research, diplomacy or historical moments
//   * relaxed rival bots, 12 rounds, and a small head start of goods
//   * no tutorial, advisers, decrees or scholar questions, and a quieter screen (see body.easy in css/easy.css)
// It keeps its own save slot, so it never touches the saved full campaign.
// Watch mode plays your house for you, one move at a time, with a few words per move, until you press Take over.
const EASY = (() => {
  const SLOT = 'vassalia.easy.v1';
  const W = { on: false, run: 0 };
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
        <b>${esc(m.name)}</b><span class="mut small">${m.p.length} ${esc(m.units)}${m.id === FIRST_MAP ? ' · best first map' : ''}</span></button>`).join('')}</div>`;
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
    newGame({ map, fid: MAPS[map].houses[0].id, treas: CO.treas[0].k, marsh: CO.marsh[0].id, chan: CO.ch[0].k, rounds: 12, diff: 'relaxed', rules: Object.fromEntries(RULES.map(k => [k, false])) });
    S.easy = 1; S.laddered = 1; S.sel = -1; TITLE_PREVIEW = false;
    const me = S.f[S.hi]; for (const r of RES) me.res[r] += 2; // a gentle head start
    $('#setup').hidden = true; $('#over').hidden = true; $('#title').hidden = true;
    sideTab = null; renderTabs();
    resize(); renderAll(); frame(me.cap);
    W.on = !!watch; bar(watch ? 'Watching' : '');
    runTurn();
  }
  function resume() {
    const sv = saved(); if (!sv) return pick(false);
    $('#easyPick').hidden = true; GUIDE.close(); closeQuiz(); scholarOn = false;
    setMap(sv.map); S = sv; TITLE_PREVIEW = false; logSeen = null; busy = false; W.on = false; bar('');
    $('#setup').hidden = true; $('#title').hidden = true;
    resize(); renderAll(); frame(S.f[S.hi].cap);
  }
  // frame the board on your capital, closer in than the whole country (again once the new map's 3D world has settled)
  function frame(cap) {
    const go = () => { if (V3.on) { V3.reset(); V3.zoomBy(0.5); } centreOn(cap); };
    go(); setTimeout(go, 700);
  }
  function save() { if (W.on) return; try { localStorage.setItem(SLOT, JSON.stringify(S)); } catch (e) { } }
  function ended() { W.on = false; bar(''); try { localStorage.removeItem(SLOT); } catch (e) { } }

  // ---------- the caption bar ----------
  function bar(text, col) {
    const el = $('#watchBar');
    document.body.classList.toggle('watching', W.on);
    if (!W.on) { el.hidden = true; return; }
    el.hidden = false;
    el.querySelector('.wcap').innerHTML = `${col ? `<i style="background:${col}"></i>` : ''}${esc(text)}`;
  }

  // ---------- Watch: your house plays itself ----------
  // A few words for each move: what was done, and the one reason that matters.
  function words(phase, p, fresh) {
    const n = P[p] ? P[p].n : '', said = re => fresh.some(l => re.test(l.s));
    if (phase === 'claim') return `Settle ${n} · ${P[p].pr}`;
    if (phase === 'attack') return said(new RegExp(`stormed §p${p}§`)) ? `Took ${n}!` : `Attack on ${n} fails`;
    if (phase === 'move') return `March to ${n} · front line`;
    if (phase === 'market') return `Market in ${n} · more goods`;
    if (phase === 'defend') return `Guard ${n} · rivals near`;
    if (phase === 'secure') return said(/raised an army/) ? `Guard ${n} · new land` : `Steady ${n} · new land`;
    if (phase === 'recruit') return `Army in ${n} · get ready`;
    if (phase === 'research') return 'Research';
    if (phase === 'diplo') return 'Offer a pact';
    return n;
  }
  async function play() {
    const id = ++W.run, me = S.hi, f = S.f[me];
    busy = true; renderHeader();
    // one guard a turn is plenty against relaxed rivals; the rest goes on growing
    if (!f.bc.def) f.bc.def = 2;
    bar('Your turn', f.col); await wait(gap());
    for (let n = 0; n < 40; n++) {
      if (!W.on || id !== W.run || S.over) break;
      const top = S.log[0], diff = S.diff;
      S.diff = 'normal'; // your house plays a little bolder than the relaxed rivals
      let p; try { p = botStep(me); } finally { S.diff = diff; }
      if (p === null) break;
      const phase = f.bp; // botStep stops on the phase that acted
      const fresh = []; for (const l of S.log) { if (l === top) break; fresh.push(l); }
      bar(words(phase, p, fresh), f.col);
      botFlash = p; renderAll();
      if (phase === 'claim' || phase === 'attack') centreOn(p);
      await wait(gap());
    }
    botFlash = -1;
    if (!W.on || id !== W.run) return;
    if (S.over) { busy = false; return finish(); }
    bar('End turn', f.col); await wait(gap() * 0.6);
    if (!W.on || id !== W.run) return;
    busy = false;
    endTurnNow();
  }
  function myTurn() { if (W.on && !S.over) play(); }
  function rivalTurn(fi) { if (W.on) bar(`Rival: ${S.f[fi].name}`, S.f[fi].col); }
  function takeOver() {
    W.on = false; W.run++; botFlash = -1; bar('');
    if (S && !S.over && S.turn === S.hi) busy = false;
    toast('Your turn to play.', 2200);
    renderAll();
  }
  function watchNow() { if (!S || !S.easy || S.over) return; W.on = true; S.sel = -1; bar('Watching'); if (S.turn === S.hi && !busy) play(); }

  // a link straight into an easy game: ?easy=irq, or ?watch=irq (any map id; empty means the best first map)
  function boot() {
    const q = new URLSearchParams(location.search), w = q.has('watch'), m = q.get(w ? 'watch' : 'easy');
    if (!w && !q.has('easy')) return;
    const map = MAPS[m] ? m : FIRST_MAP;
    setTimeout(() => start(map, w), 300);
  }
  return { pick, start, resume, save, ended, myTurn, rivalTurn, takeOver, watchNow, boot, get watching() { return W.on; } };
})();
EASY.boot();
