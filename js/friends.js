// ---------- Play with friends: two to four people taking turns on one laptop ----------
// The rules already seat several people (newGame's `humans`, first used by online play). This file adds what a shared
// screen needs, and changes no rule:
//   * a setup screen: a country, a name, a house and a council for each person, and how many rivals the computer plays
//   * a hand-over screen between turns. It covers the board, names the next player and tells them what happened since
//     they last played. The board shows a player's own stores and offers only once they press the button.
//   * a shared view while the computer's houses move (S.hi is -1, so nobody's stores are on show)
//   * a podium at the end
// A shared game is an ordinary game state with S.friends = 1 and a name (pname) on each person's house. S.hi is the person
// at the laptop. It has its own save slot, so it never touches the full campaign's save or the easy game's.
const friendsOn = () => !!(typeof S !== 'undefined' && S && S.friends);
const FRIENDS = (() => {
  const SLOT = 'vassalia.friends.v1', PREFS = 'vassalia.friends.setup', MAX = 4;
  const ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];
  const F = { map: FIRST_MAP, seats: [], rivals: 1, diff: 'normal', rounds: 12, full: false, open: null };
  const tabs = {};          // each person's open drawer page, given back to them on their next turn
  let pend = null;          // the hand-over on screen: { game, fi, go }
  const people = () => S.f.map((f, i) => i).filter(i => S.f[i].human);
  const living = () => people().filter(i => S.f[i].alive);
  const nameOf = i => S.f[i].pname || S.f[i].name;
  const pts = n => `${n} point${n === 1 ? '' : 's'}`;
  const listed = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  const el = (id, cls, label) => { const d = document.createElement('div'); d.id = id; d.className = cls; d.hidden = true; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', label); document.body.appendChild(d); return d; };
  const setupEl = el('friendsSetup', 'modal', 'Play with friends'), handEl = el('handover', 'modal handover', 'Pass the laptop');

  // ---------- saving ----------
  function saved() { try { const o = JSON.parse(localStorage.getItem(SLOT) || 'null'); return o && o.friends && o.f && o.f[o.turn] && o.f[o.turn].human && MAPS[o.map] && !o.over ? o : null; } catch (e) { return null; } }
  function save() { try { localStorage.setItem(SLOT, JSON.stringify(S)); } catch (e) { } }
  function clear() { try { localStorage.removeItem(SLOT); } catch (e) { } }

  // ---------- setup ----------
  const housesOf = () => MAPS[F.map].houses;
  const maxRivals = () => Math.min(5, housesOf().length - F.seats.length);
  const lists = () => { const C = council(F.map); return { treas: C.treas.filter(x => !x.late), marsh: C.marsh, ch: C.ch.filter(x => !x.late) }; };
  const keyOf = (seat, x) => seat === 'marsh' ? x.id : x.k;
  const freeHouse = () => housesOf().find(h => !F.seats.some(s => s.fid === h.id)).id;
  // everyone starts with a different council; F.seats[i] holds the pick for each of the three places
  function freeCouncil(s) { const L = lists(); for (const k of ['treas', 'marsh', 'ch']) if (!L[k].some(x => keyOf(k, x) === s[k])) { const u = L[k].find(x => !F.seats.some(o => o !== s && o[k] === keyOf(k, x))) || L[k][0]; s[k] = keyOf(k, u); } }
  function addSeat(name) { const s = { name: name || '', fid: freeHouse() }; F.seats.push(s); freeCouncil(s); }
  function setMapChoice(id) {
    F.map = id; F.open = null; const old = F.seats; F.seats = [];
    for (const s of old) addSeat(s.name);
    F.rivals = Math.max(0, Math.min(maxRivals(), MAPS[id].bots + 1 - F.seats.length));
  }
  function loadPrefs() {
    let p = null; try { p = JSON.parse(localStorage.getItem(PREFS) || 'null'); } catch (e) { }
    const names = p && Array.isArray(p.names) ? p.names.filter(n => typeof n === 'string').slice(0, MAX).map(n => n.slice(0, 14)) : [];
    while (names.length < 2) names.push('');
    F.seats = names.map(name => ({ name }));
    if (p && typeof p.full === 'boolean') F.full = p.full;
    setMapChoice(p && MAPS[p.map] ? p.map : FIRST_MAP);
  }
  function savePrefs() { try { localStorage.setItem(PREFS, JSON.stringify({ names: F.seats.map(s => s.name), map: F.map, full: F.full })); } catch (e) { } }

  function open() {
    if (!F.seats.length) loadPrefs();
    for (const id of ['title', 'setup', 'over', 'easyPick']) $('#' + id).hidden = true;
    render(); setupEl.hidden = false; setupEl.scrollTop = 0;
  }
  const paint = (a, fb, cls = 'scene') => a ? artImg(a, { cls, fallback: fb, eager: true, alt: false }) : fb;
  function seatCard(s, i) {
    const h = housesOf().find(x => x.id === s.fid), L = lists();
    const m = (k, label) => { const x = L[k].find(y => keyOf(k, y) === s[k]), on = F.open && F.open.i === i && F.open.k === k; return `<button class="fr-seatm" data-fr="council" data-i="${i}" data-k="${k}" aria-expanded="${!!on}" title="${label}: ${esc(x.name)} · ${esc(x.ab)}. Press to change">${medal(x, k)}<span>${esc(x.sh || x.name)}</span></button>`; };
    return `<article class="fr-seat" style="--h:${h.col};--hd:${h.dk}">
      <div class="fr-art">${paint(houseScene(h.id, F.map), `<span class="svgart">${houseArt(h, F.map)}</span>`)}
        <button class="ghost fr-arrow l" data-fr="house" data-i="${i}" data-d="-1" aria-label="Previous house">${uic('chev', 20)}</button><button class="ghost fr-arrow r" data-fr="house" data-i="${i}" data-d="1" aria-label="Next house">${uic('chev', 20)}</button>
        ${F.seats.length > 2 ? `<button class="ghost fr-drop" data-fr="drop" data-i="${i}" aria-label="Remove player ${i + 1}">${uic('close', 14)}</button>` : ''}</div>
      <span class="fr-crest">${crest(h, 58, F.map, { ribbon: false })}</span>
      <label class="fr-name"><span class="sr">Name of player ${i + 1}</span><input data-fr-name="${i}" maxlength="14" autocomplete="off" spellcheck="false" placeholder="Player ${i + 1}" value="${esc(s.name)}"></label>
      <b class="fr-house">${esc(h.name)}</b><span class="mut small">${esc(h.cap)}</span>
      <div class="fr-council">${m('treas', 'Treasurer')}${m('marsh', 'Marshal')}${m('ch', 'Chancellor')}</div></article>`;
  }
  function picker() {
    if (!F.open) return '';
    const { i, k } = F.open, s = F.seats[i], who = esc(s.name || `Player ${i + 1}`);
    return `<div class="fr-pick"><div class="fr-pickh"><h3>${SEATN[k]} for ${who}</h3><button class="ghost" data-fr="pickclose">Done</button></div><div class="fr-people">${lists()[k].map(x => {
      const id = keyOf(k, x), other = F.seats.findIndex((o, j) => j !== i && o[k] === id);
      return `<button class="ghost" data-fr="person" data-id="${esc(id)}" aria-pressed="${s[k] === id}" ${other >= 0 ? 'disabled' : ''}>${medal(x, k)}<span><b>${esc(x.name)}</b><small>${other >= 0 ? `Serving ${esc(F.seats[other].name || `Player ${other + 1}`)}` : esc(x.ab)}</small></span></button>`; }).join('')}</div></div>`;
  }
  function render() {
    const sv = saved(), M = MAPS[F.map], chip = (act, v, label, on) => `<button class="chip" data-fr="${act}" data-v="${v}" aria-pressed="${on}">${label}</button>`;
    F.rivals = Math.min(F.rivals, maxRivals());
    const cover = COVERS[F.map];
    setupEl.innerHTML = `<div class="box fr-box"><div class="fr-hero" aria-hidden="true">${cover ? `<img src="${cover}" alt="">` : ''}</div>
      <div class="fr-head"><button class="ghost back" data-fr="menu">‹ Menu</button><span class="kicker">One laptop, taking turns</span><h2>Play with friends</h2></div>
      ${sv ? `<div class="resume"><span>Unfinished game in ${esc(MAPS[sv.map].name)}, round ${sv.round} of ${sv.maxRounds}: ${esc(listed(sv.f.filter(f => f.human).map(f => f.pname || f.name)))}.</span><span class="rbtns"><button data-fr="resume">Continue</button></span></div>` : ''}
      <div class="fr-maps" role="group" aria-label="Country">${Object.values(MAPS).map(m => `<button data-fr="map" data-v="${m.id}" aria-pressed="${m.id === F.map}">${COVERS[m.id] ? `<img src="${COVERS[m.id]}" alt="" decoding="async">` : ''}<b>${esc(m.name)}</b></button>`).join('')}</div>
      <div class="fr-seats n${F.seats.length}">${F.seats.map(seatCard).join('')}${F.seats.length < MAX ? `<button class="ghost fr-add" data-fr="add">${uic('plus', 30)}<span>Add a player</span></button>` : ''}</div>
      ${picker()}
      <div class="fr-opts">
        <div class="seg"><span class="lbl">Rules</span>${chip('full', 0, 'Simple: settle, build, fight', !F.full)}${chip('full', 1, 'Full: research, pacts and events too', F.full)}</div>
        <div class="seg"><span class="lbl">Length</span>${[[8, '8 rounds'], [12, '12 rounds'], [20, '20 rounds']].map(([n, l]) => chip('rounds', n, l, F.rounds === n)).join('')}</div>
        <div class="seg"><span class="lbl">Computer rivals</span>${Array.from({ length: maxRivals() + 1 }, (_, n) => chip('rivals', n, n || 'None', F.rivals === n)).join('')}</div>
        ${F.rivals ? `<div class="seg"><span class="lbl">Rivals play</span>${['relaxed', 'normal', 'ruthless'].map(k => chip('diff', k, DIFF[k].name, F.diff === k)).join('')}</div>` : ''}
      </div>
      <div class="go"><button data-fr="start" class="big">Begin</button></div></div>`;
  }
  setupEl.addEventListener('input', e => { const i = e.target.dataset.frName; if (i !== undefined) F.seats[i].name = e.target.value; });

  // ---------- starting and going back to a game ----------
  function begin() {
    if (ONLINE) leaveOnline();
    F.seats.forEach((s, i) => { s.name = s.name.trim(); }); savePrefs();
    const names = F.seats.map((s, i) => s.name || `Player ${i + 1}`);
    setMap(F.map);
    // newGame fills the table up to the map's usual number of rivals; here the players choose that number
    const M = MAPS[F.map], usual = M.bots;
    try {
      M.bots = F.rivals + F.seats.length - 1;
      newGame({ map: F.map, humans: F.seats.map(s => ({ fid: s.fid, treas: s.treas, marsh: s.marsh, ch: s.ch, uid: null })), rounds: F.rounds, diff: F.diff, rules: Object.fromEntries(RULES.map(k => [k, F.full || k === 'cunning'])) });
    } finally { M.bots = usual; }
    S.friends = 1; S.laddered = 1; S.hi = -1;
    names.forEach((n, i) => { S.f[i].pname = n; });
    enter(); runTurn();
  }
  function resume() {
    const sv = saved(); if (!sv) return render();
    if (ONLINE) leaveOnline();
    setMap(sv.map); S = sv; const fi = S.turn, rolled = !S.wait; S.hi = -1;
    enter();
    if (rolled) passTo(fi).then(ok => { if (ok) { busy = false; renderAll(); } }); else runTurn();
  }
  function enter() {
    if (typeof EASY !== 'undefined') EASY.quiet();
    GUIDE.close(); closeQuiz(); scholarOn = false; // questions are for one player; leaveEasy() brings the setting back
    for (const k in tabs) delete tabs[k];
    S.sel = -1; sideTab = null; TITLE_PREVIEW = false; logSeen = null; busy = true; lastRes = null;
    for (const id of ['title', 'setup', 'over', 'easyPick']) $('#' + id).hidden = true; setupEl.hidden = true;
    resize(); if (V3.on) { V3.reset(); V3.zoomBy(0.62); } renderAll();
  }

  // ---------- the hand-over ----------
  // called at the start of every house's turn, before the dice. Resolves true when the turn may go on.
  async function handover(fi) {
    busy = true; const lv = living();
    if (S.hi >= 0 && S.hi !== fi) park(S.hi);
    if (!S.f[fi].human) { const v = lv.length > 1 ? -1 : lv[0]; if (S.hi !== v) { S.hi = v; quietBoard(); renderAll(); } return true; }
    if (lv.length === 1 && S.hi === fi) return true; // the last person standing keeps the laptop
    S.wait = 1; S.hi = -1; save();
    const ok = await passTo(fi); if (ok) S.wait = 0;
    return ok;
  }
  // remember how a player left things, to tell them later what changed
  function park(i) { tabs[i] = sideTab; S.f[i].left = { own: ownList(i), top: S.log[0] ? S.log[0].r + '|' + S.log[0].s : '', paid: 0 }; }
  function quietBoard() {
    S.sel = -1; sideTab = null; breakArm = -1; swapF = { to: -1, gn: 1, gr: 'F', wn: 1, wr: 'G' }; hoverP = -1;
    GUIDE.close(); closeQuiz(); $('#toast').classList.remove('show'); $('#herald').innerHTML = ''; $('#advise').hidden = true; $('#tip').hidden = true;
  }
  function news(fi) {
    const f = S.f[fi], L = f.left, out = []; if (!L) return null;
    const lost = L.own.filter(p => S.pv[p].o !== fi), by = {};
    for (const p of lost) (by[S.pv[p].o] = by[S.pv[p].o] || []).push(P[p].n);
    for (const o in by) { const n = by[o], w = n.length > 3 ? `${n.slice(0, 2).join(', ')} and ${n.length - 2} more` : listed(n); out.push(['bad', +o < 0 ? `${w} revolted and left you` : `${S.f[o].pname || theName(+o)} took ${w}`]); }
    let held = 0; for (const l of S.log) { if (l.r + '|' + l.s === L.top) break; if (new RegExp(`attacked §p\\d+§.*but §f${fi}§ held`).test(l.s)) held++; }
    if (held) out.push(['good', held === 1 ? 'Your walls held against an attack' : `Your walls held against ${held} attacks`]);
    if (L.paid) out.push(['good', `The dice paid you ${L.paid} good${L.paid === 1 ? '' : 's'}`]);
    const from = [...new Set((S.offers || []).filter(o => o.to === fi && S.f[o.from].alive).map(o => S.f[o.from].pname || S.f[o.from].name))];
    if (from.length) out.push(['idea', `${listed(from)} sent you an offer. It is waiting in Diplomacy`]);
    if (!out.length) out.push(['', 'All quiet since your last turn']);
    return out;
  }
  function passTo(fi) {
    const game = S, f = S.f[fi], a = houseScene(f.fid, MAPD.id) || campaignArt(MAPD.id, 'title'), n = news(fi), rk = ranking(), me = rk.findIndex(x => x.i === fi), first = !n;
    const half = side => `<div class="ho-half ${side}"><div class="ho-pic">${paint(a, `<span class="svgart">${houseArt(f, MAPD.id)}</span>`)}</div></div>`;
    const other = me ? rk[0] : rk[1], by = other ? Math.abs(other.s.total - rk[me].s.total) : 0, on = other && esc(nameOf(other.i));
    const gap = !other ? '' : !by ? `level with ${on}` : `${pts(by)} ${me ? 'behind' : 'ahead of'} ${on}`;
    const last = S.round === S.maxRounds;
    handEl.style.setProperty('--h', f.col); handEl.style.setProperty('--hd', f.dk);
    handEl.className = 'modal handover'; handEl.dataset.fi = fi;
    handEl.innerHTML = `${half('l')}${half('r')}<div class="ho-shade"></div><div class="ho-motes" aria-hidden="true">${Array.from({ length: 22 }, (_, i) => `<i style="--x:${(i * 37 + 11) % 100}%;--s:${2 + i * 7 % 4}px;--t:${9 + i * 5 % 9}s;--d:-${i * 13 % 17}s;--w:${(i % 2 ? 1 : -1) * (12 + i * 11 % 40)}px"></i>`).join('')}</div>
      <button class="ghost ho-menu" data-act="menu">${uic('menu', 18)} Menu</button>
      <div class="ho-body"><div class="ho-banner" aria-hidden="true"><span class="ho-rod"></span><div class="ho-cloth"><div class="ho-field"><span class="ho-crest">${crest(f, 128, MAPD.id, { ribbon: false })}</span></div></div></div>
      <div class="ho-text"><span class="kicker">${last ? 'The last round' : `Round ${S.round} of ${S.maxRounds}`} · pass the laptop to</span>
        <h2 class="${nameOf(fi).length > 9 ? 'long' : ''}">${esc(nameOf(fi))}</h2>
        <p class="ho-house">${esc(theName(fi))} · ${esc(P[f.cap].n)}</p>
        ${first ? `<p class="ho-blurb">${esc(f.blurb)}</p><div class="ho-council">${councilOf(fi).map(([k, x]) => `<div>${medal(x, k)}<span><b>${esc(x.name)}</b><small>${esc(x.ab)}</small></span></div>`).join('')}</div>`
        : `<ul class="ho-news">${n.map(([k, t]) => `<li class="${k}">${esc(t)}</li>`).join('')}</ul><p class="ho-rank"><b>${ORD[me]}</b> with ${pts(rk[me].s.total)}${gap ? `, ${gap}` : ''}</p>`}
        <button class="big ho-go" data-fr="ready">I’m ${esc(nameOf(fi))}. ${first ? 'Take command' : 'Take my turn'}</button></div></div>
      <ol class="ho-table" aria-label="Scores">${rk.map(({ i, s }) => `<li class="${i === fi ? 'me' : ''}${S.f[i].alive ? '' : ' dead'}" style="--h:${S.f[i].col}">${crest(S.f[i], 30, MAPD.id)}<span>${esc(nameOf(i))}</span><b>${s.total}</b></li>`).join('')}</ol>`;
    handEl.hidden = false; quietBoard(); renderAll(); centreOn(f.cap);
    if (S.round > 1 || fi > 0) SFX.play('turn');
    setTimeout(() => { const b = handEl.querySelector('.ho-go'); if (b && !handEl.hidden && $('#title').hidden) b.focus({ preventScroll: true }); }, reduce ? 50 : 900); // late, so a stray Enter from the last player doesn't open it
    return new Promise(done => { pend = { game, fi, done }; });
  }
  async function ready() {
    if (!pend || S !== pend.game) return; const { fi, done, game } = pend; pend = null;
    SFX.play('click'); S.hi = fi; sideTab = tabs[fi] || null; renderAll();
    if (!S.f[fi].left && V3.on) { V3.reset(); V3.zoomBy(0.62); centreOn(S.f[fi].cap); } // the first look at the board: the same view a campaign opens with
    handEl.classList.add('open'); if (!reduce) await wait(900);
    if (S === game) handEl.hidden = true;
    done(S === game);
  }
  // another game was started from the menu while a hand-over was up: take it down (renderAll calls this)
  function sync() { if (pend && pend.game !== S) { const d = pend.done; pend = null; handEl.hidden = true; d(false); } document.body.classList.toggle('friends', friendsOn()); }

  // ---------- while the others play ----------
  // every roll pays every house, so tell the table who was paid and count it for the hand-over
  function rolled(fi, t) {
    const g = S.lastGain || [], got = [];
    for (const i of people()) { const n = g[i] ? g[i].F + g[i].M + g[i].G : 0; if (!n || !S.f[i].alive) continue; if (S.f[i].left && i !== S.hi) S.f[i].left.paid += n; got.push(`${nameOf(i)} +${n}`); }
    if (S.hi < 0) { toast(`${theName(fi)} rolled ${t}${t === 7 ? ` · ${plain(S.evText || 'nobody is paid')}` : got.length ? ` · ${got.join(', ')}` : ''}`); if (got.length) SFX.play('coin'); }
  }
  function rivalMove(fi) {
    const s = (S.log[0] || {}).s || '', m = s.match(/stormed §p(\d+)§.*from §f(\d+)§/);
    if (S.hi < 0 && m && S.f[+m[2]].human) { SFX.play('lose'); herald(`${P[+m[1]].n} has fallen`, `${theName(fi)} took it from ${nameOf(+m[2])}`, S.f[fi].col, 'war bad'); }
  }

  // ---------- the result ----------
  function finish() {
    busy = false; const sv = saved(); if (!sv || sv.round <= S.round) clear();
    S.hi = -1; handEl.hidden = true; quietBoard(); renderAll();
    const o = S.over || { type: 'rounds' }, rk = ranking(), land = MAPD.id === 'tur' ? 'Anatolia' : MAPD.name;
    if (o.type === 'domination') { const k = rk.findIndex(x => x.i === o.fi); if (k > 0) rk.unshift(rk.splice(k, 1)[0]); } // whoever took the map stands first, whatever the points say
    const w = rk[0].i, won = o.type !== 'defeat' && S.f[w].human, second = rk[1];
    const head = o.type === 'defeat' ? 'The rivals win' : `${nameOf(w)} ${!won && isPeople(S.f[w].name) ? 'win' : 'wins'}`;
    const lead = second ? rk[0].s.total - second.s.total : 0;
    const sub = o.type === 'defeat' ? 'Every house at this table has fallen.' : o.type === 'domination' ? `${theName(w)} ${isPeople(S.f[w].name) ? 'hold' : 'holds'} all of ${land}.` : lead ? `${pts(lead)} ahead of ${nameOf(second.i)} after ${S.maxRounds} rounds.` : `Level on points with ${nameOf(second.i)}, and settled by land held.`;
    // one honour each for the best at something, counted from the final board
    const HON = [['Most land', s => s.prov], ['Most markets', s => s.mk], ['Most key places', s => s.key], ['Most regions', s => s.regions.length], ['Most research', s => s.tech]], hon = {};
    for (const [t, get] of HON) { const best = Math.max(...rk.map(x => get(x.s))), who = rk.filter(x => get(x.s) === best); if (best > 0 && who.length === 1) (hon[who[0].i] = hon[who[0].i] || []).push(t); }
    const scene = houseScene(S.f[w].fid, MAPD.id) || campaignArt(MAPD.id, 'title');
    const step = (x, place) => x ? `<div class="po-col p${place}" style="--h:${S.f[x.i].col};--hd:${S.f[x.i].dk}"><div class="po-top">${crest(S.f[x.i], place === 1 ? 104 : 76, MAPD.id, { ribbon: false })}<b>${esc(nameOf(x.i))}</b><span class="mut small">${S.f[x.i].human ? esc(S.f[x.i].name) : 'Computer rival'}</span>${(hon[x.i] || []).slice(0, 2).map(t => `<em>${t}</em>`).join('')}</div><div class="po-step"><span>${place}</span><small>${pts(x.s.total)}</small></div></div>` : '';
    const names = `${MAPD.units[0].toUpperCase()}${MAPD.units.slice(1)}`, res = R('research');
    $('#over .box').innerHTML = `<div class="po-stage${won ? ' won' : ''}">${paint(scene, '')}${won && !reduce ? `<div class="po-gold" aria-hidden="true">${Array.from({ length: 40 }, (_, i) => `<i style="--x:${(i * 41 + 7) % 100}%;--t:${3.4 + i * 7 % 30 / 10}s;--d:${(i * 17 % 50) / 10}s;--c:${i % 3 ? 'var(--gold2)' : S.f[w].col}"></i>`).join('')}</div>` : ''}
      <div class="po-title"><span class="kicker">${o.type === 'domination' ? 'The whole map' : o.type === 'defeat' ? 'Defeat' : 'The campaign ends'}</span><h2>${esc(head)}</h2><p>${esc(sub)}</p></div>
      <div class="po-row">${step(rk[1], 2)}${step(rk[0], 1)}${step(rk[2], 3)}</div></div>
      <table class="stack"><thead><tr><th>House</th><th class="n">${names}</th><th class="n">Markets</th><th class="n">Key</th><th class="n">Capitals</th>${res ? '<th class="n">Research</th>' : ''}<th>Regions</th><th class="n">Score</th></tr></thead><tbody>${rk.map(({ i, s }) => `<tr class="${i === w ? 'me' : ''}"><td>${fn(i)}</td><td class="n">${s.prov}</td><td class="n">${s.mk}</td><td class="n">${s.key}</td><td class="n">${s.cap}</td>${res ? `<td class="n">${s.tech}</td>` : ''}<td>${s.regions.map(r => esc(REG[r])).join(', ')}</td><td class="n"><b>${s.total}</b></td></tr>`).join('')}</tbody></table>
      <div class="btns"><button data-fr="again">Play again</button><button class="ghost" data-act="close">Look at the map</button><button class="ghost" data-fr="menu">Main menu</button></div>`;
    $('#over').hidden = false; $('#over').scrollTop = 0;
    SFX.play(won ? 'victory' : 'defeat'); MUSIC.ended(won);
  }

  // ---------- clicks ----------
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-fr]'); if (!b || b.disabled) return;
    const a = b.dataset.fr, i = +b.dataset.i, v = b.dataset.v;
    if (a === 'ready') return ready();
    if (a === 'start') { SFX.play('turn'); return begin(); }
    if (a === 'resume') return resume();
    SFX.play('click');
    if (a === 'open' || a === 'again') return open();
    if (a === 'menu') { setupEl.hidden = true; $('#over').hidden = true; return showTitle(); }
    if (a === 'map') setMapChoice(v);
    else if (a === 'add') { addSeat(''); F.open = null; }
    else if (a === 'drop') { F.seats.splice(i, 1); F.open = null; }
    else if (a === 'house') { const H = housesOf(), s = F.seats[i]; let k = H.findIndex(h => h.id === s.fid); do k = (k + +b.dataset.d + H.length) % H.length; while (F.seats.some(o => o !== s && o.fid === H[k].id)); s.fid = H[k].id; }
    else if (a === 'council') F.open = F.open && F.open.i === i && F.open.k === b.dataset.k ? null : { i, k: b.dataset.k };
    else if (a === 'pickclose') F.open = null;
    else if (a === 'person') F.seats[F.open.i][F.open.k] = b.dataset.id;
    else if (a === 'full') F.full = v === '1';
    else if (a === 'rounds') F.rounds = +v;
    else if (a === 'rivals') F.rivals = +v;
    else if (a === 'diff') F.diff = v;
    const top = setupEl.scrollTop; render(); setupEl.scrollTop = top;
    // keep the keyboard where it was: the page was drawn again
    const same = [...setupEl.querySelectorAll(`[data-fr="${a}"]`)].find(x => ['i', 'k', 'v', 'd', 'id'].every(k => x.dataset[k] === b.dataset[k])); if (same) same.focus({ preventScroll: true });
    if (a === 'council' && F.open) setupEl.querySelector('.fr-pick').scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
  });
  return { open, resume, handover, rolled, rivalMove, finish, save, clear, sync, saved, nameOf, setup: F };
})();
