// game.js: the pocket edition's interface. Title, house choice, the turn loop, the four action cards,
// the battle and treaty sheets, the rivals' turns, the adviser's tip and the ending.
(() => {
  const ROOT = window.PHONE_ROOT || '';
  const $ = s => document.querySelector(s), R = PhoneRules;
  const SAVE = 'vassalia.pocket.v1';
  const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

  // ---------- icons (drawn here so the prototype needs no icon files) ----------
  const IC = {
    gold: '<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5" fill="#e7c15a" stroke="#7a5a12" stroke-width="1.5"/><circle cx="12" cy="12" r="5.8" fill="none" stroke="#9a741c" stroke-width="1.4"/><path d="M12 8.5v7M9.8 10.5h4.4" stroke="#7a5a12" stroke-width="1.4"/></svg>',
    grain: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 22V7" stroke="#8a9a3a" stroke-width="1.6"/><g fill="#c8d872" stroke="#5f6a22" stroke-width=".8"><ellipse cx="12" cy="4.5" rx="2" ry="3"/><ellipse cx="9" cy="8.5" rx="1.8" ry="2.8" transform="rotate(-30 9 8.5)"/><ellipse cx="15" cy="8.5" rx="1.8" ry="2.8" transform="rotate(30 15 8.5)"/><ellipse cx="9" cy="13" rx="1.8" ry="2.8" transform="rotate(-30 9 13)"/><ellipse cx="15" cy="13" rx="1.8" ry="2.8" transform="rotate(30 15 13)"/></g></svg>',
    inf: '<svg class="ico" viewBox="0 0 24 24"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z" fill="#cfe0f3" stroke="#4d6f94" stroke-width="1.3"/><path d="M8 9h8M8 12h8M8 15h5" stroke="#4d6f94" stroke-width="1.2"/><circle cx="17" cy="18" r="3.2" fill="#b23a2c" stroke="#5a1410"/></svg>',
    fig: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 3l2.5 3.5h-5z" fill="#e6c983"/><circle cx="12" cy="8.5" r="2.4" fill="#f0d9b0"/><path d="M8 21l1.5-9h5L16 21z" fill="currentColor"/></svg>',
    sound: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>',
    mute: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 9l5 6M21 9l-5 6"/></svg>',
    menu: '<svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  };
  // card emblems: gold silhouettes on the lacquer, until painted card art is added (see docs/art/PHONE-ART.md)
  const EM = {
    build: '<svg class="em" viewBox="0 0 64 64"><defs><linearGradient id="gg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbe7a8"/><stop offset="1" stop-color="#b08636"/></linearGradient></defs><path d="M6 56h52v-8H50v-9h-7v-9h-6v-8h-10v8h-6v9h-7v9H6z" fill="url(#gg)" stroke="#4a3210" stroke-width="1.5"/><path d="M29 56v-9h6v9" fill="#3a2508"/><path d="M32 14V6" stroke="#fbe7a8" stroke-width="2"/><path d="M32 6l7 3-7 3" fill="#c23a2a"/></svg>',
    recruit: '<svg class="em" viewBox="0 0 64 64"><defs><linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbe7a8"/><stop offset="1" stop-color="#b08636"/></linearGradient></defs><path d="M44 4l-2 50" stroke="#c8a060" stroke-width="2.5"/><path d="M44 2l4 9h-8z" fill="#e8e2d2"/><path d="M14 38c0-12 8-20 18-20s18 8 18 20v6H14z" fill="url(#gr)" stroke="#4a3210" stroke-width="1.5"/><path d="M14 44h36v6H14z" fill="#8a6d33" stroke="#4a3210"/><path d="M32 18c-2-6 2-12 8-14-1 5-3 9-8 14z" fill="#c23a2a"/><path d="M22 38h20" stroke="#4a3210" stroke-width="3"/></svg>',
    march: '<svg class="em" viewBox="0 0 64 64"><defs><linearGradient id="gm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbe7a8"/><stop offset="1" stop-color="#b08636"/></linearGradient></defs><path d="M14 60V6" stroke="#c8a060" stroke-width="3"/><path d="M15 8h30l-7 9 7 9H15z" fill="#c23a2a" stroke="#4a1410" stroke-width="1.5"/><path d="M24 44h20v-7l12 11-12 11v-7H24z" fill="url(#gm)" stroke="#4a3210" stroke-width="1.5"/></svg>',
    treaty: '<svg class="em" viewBox="0 0 64 64"><defs><linearGradient id="gt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3cf"/><stop offset="1" stop-color="#d8bf86"/></linearGradient></defs><path d="M12 10h34a6 6 0 0 1 6 6v36H18a6 6 0 0 1-6-6z" fill="url(#gt)" stroke="#6a4c18" stroke-width="1.5"/><path d="M19 20h26M19 26h26M19 32h18" stroke="#6a4c18" stroke-width="2"/><circle cx="44" cy="46" r="9" fill="#b23a2a" stroke="#5a1410" stroke-width="1.5"/><path d="M40 46l3 3 5-6" stroke="#f3d6a6" stroke-width="2" fill="none"/></svg>',
  };
  const CARDS = [
    { id: 'build', n: 'Build', col: '#3a3a22' }, { id: 'recruit', n: 'Recruit', col: '#4a2420' },
    { id: 'march', n: 'March', col: '#4a1f1c' }, { id: 'treaty', n: 'Treaty', col: '#1f3446' },
  ];
  const ART = window.PHONE_ART || {}; // phone/art/manifest.js: painted card art, once it exists (paths from the repo root)

  // ---------- state ----------
  let C = null, GEO = null, S = null, sel = -1, mode = null, busy = false, chips = [], boardFor = null, pickCamp = 'irq', pickHouse = 0, tipShown = null, music = null, soundOn = true;
  const portrait = slug => `${ROOT}assets/characters/${slug}/avatar.webp`;
  const H = i => C.houses[i];

  // ---------- sound: the campaign's soundtrack, plus three tiny synthesised effects ----------
  let AC = null;
  function sfx(kind) {
    if (!soundOn) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.connect(g); g.connect(AC.destination);
      const set = { tap: [660, 0.05, 'triangle', 0.08], roll: [140, 0.5, 'square', 0.05], win: [523, 0.6, 'triangle', 0.12], lose: [110, 0.6, 'sawtooth', 0.06], coin: [880, 0.15, 'sine', 0.08] }[kind];
      o.type = set[2]; o.frequency.setValueAtTime(set[0], t); if (kind === 'win') o.frequency.linearRampToValueAtTime(784, t + 0.3);
      if (kind === 'lose') o.frequency.linearRampToValueAtTime(70, t + 0.5);
      g.gain.setValueAtTime(set[3], t); g.gain.exponentialRampToValueAtTime(0.0001, t + set[1]); o.start(t); o.stop(t + set[1]);
    } catch (e) { /* no audio: fine */ }
  }
  function startMusic() {
    if (!soundOn || !C || !C.music || !C.music.length) return;
    if (!music) { music = new Audio(); music.volume = 0.45; let k = 0; music.addEventListener('ended', () => { k = (k + 1) % C.music.length; music.src = ROOT + C.music[k]; music.play().catch(() => {}); }); music.src = ROOT + C.music[0]; }
    music.play().catch(() => {});
  }
  function setSound(on) { soundOn = on; $('#btnSound').innerHTML = on ? IC.sound : IC.mute; if (!on && music) music.pause(); if (on) startMusic(); try { localStorage.setItem('vassalia.pocket.sound', on ? '1' : '0'); } catch (e) {} }

  // ---------- title ----------
  const CAMPS = [['irq', 'Mesopotamia'], ['tur', 'Anatolia'], ['chn', 'China'], ['jpn', 'Japan'], ['usa', 'America'], ['gbr', 'Britain'], ['irl', 'Ireland'], ['pak', 'The Indus']];
  const DIFF = { irq: ['Contested', 'Steady', 'Gentle start', 'Hard'] };
  function showTitle() {
    $('#title').hidden = false; $('#game').hidden = true; $('#end').hidden = true;
    const c = PHONE_CAMPAIGNS[pickCamp];
    $('#coverImg').src = ROOT + c.cover;
    $('#campList').innerHTML = CAMPS.map(([id, n]) => { const ok = !!PHONE_CAMPAIGNS[id]; return `<button class="camp" role="listitem" data-camp="${id}" aria-pressed="${id === pickCamp}" ${ok ? '' : 'disabled'}>${ok ? `<img src="${ROOT}assets/covers/${id}.webp" alt="" loading="lazy">` : ""}<span>${n}</span>${ok ? '' : '<em>Soon</em>'}</button>`; }).join('');
    $('#houseList').innerHTML = c.houses.map((h, i) => `<button class="house" data-house="${i}" aria-pressed="${i === pickHouse}"><i class="crest" style="background:${h.col}"></i><b>${esc(h.n)}</b><small>${esc(c.regions.find(r => r.id === h.cap).n)} · ${DIFF[c.id] ? DIFF[c.id][i] : ''}</small></button>`).join('');
    const saved = load(); $('#btnContinue').hidden = !saved || saved.S.phase !== 'play';
  }
  $('#campList').addEventListener('click', e => { const b = e.target.closest('[data-camp]'); if (!b || b.disabled) return; pickCamp = b.dataset.camp; pickHouse = 0; sfx('tap'); showTitle(); });
  $('#houseList').addEventListener('click', e => { const b = e.target.closest('[data-house]'); if (!b) return; pickHouse = +b.dataset.house; sfx('tap'); document.querySelectorAll('.house').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  $('#btnBegin').onclick = () => { sfx('tap'); newGame(pickCamp, pickHouse); };
  $('#btnContinue').onclick = () => { sfx('tap'); const s = load(); if (s) resume(s); };
  $('#btnHow').onclick = () => howTo();

  // ---------- starting and saving ----------
  function useCampaign(id) {
    C = PHONE_CAMPAIGNS[id]; GEO = PhoneGeo.build(C, MAPS[id]);
  }
  async function newGame(campId, house) {
    useCampaign(campId);
    S = R.newGame(C, GEO, house); sel = -1; mode = null;
    await enterGame();
    toast(`You lead the ${H(S.me).n}. Rule ${S.goal} of the ${C.regions.length} regions within ${S.maxTurn} turns.`, H(S.me).col, 4200);
    beginTurn(true);
    if (!localStorage.getItem('vassalia.pocket.howto')) { try { localStorage.setItem('vassalia.pocket.howto', '1'); } catch (e) {} howTo(); }
  }
  async function resume(saved) {
    useCampaign(saved.camp); S = saved.S; S.adj = GEO.adj; S.n = C.regions.length; sel = -1; mode = null;
    await enterGame(); render(); tip(); save();
  }
  async function enterGame() {
    $('#title').hidden = true; $('#end').hidden = true; $('#game').hidden = false;
    if (boardFor !== C.id) {
      $('#board').innerHTML = ''; $('#chips').innerHTML = '';
      await PhoneBoard.init($('#board'), C, GEO, { root: ROOT, onTap: tapRegion });
      PhoneBoard.onFrame(placeChips); boardFor = C.id; makeChips();
    } else { PhoneBoard.fit(); }
    PhoneBoard.sync(S, C); startMusic();
  }
  function save() { const { adj, ...rest } = S; const data = { camp: C.id, S: rest }; try { localStorage.setItem(SAVE, JSON.stringify(data)); } catch (e) {} lastSave = data; }
  let lastSave = null;
  function load() { try { const s = JSON.parse(localStorage.getItem(SAVE) || 'null'); if (s && s.S && PHONE_CAMPAIGNS[s.camp]) return s; } catch (e) {} return lastSave; }

  // ---------- the turn ----------
  function beginTurn(first) {
    const g = R.collect(S, S.me, C);
    if (!first || true) toast(`Your lands yield ${R.RES.map(k => g[k] ? `+${g[k]} ${R.RNAME[k]}` : '').filter(Boolean).join(', ')}.`, '#c9a65b');
    bumpRes();
    render(); tip(); save();
    if (R.eventDue(S)) setTimeout(eventCard, 600);
  }
  async function endTurn() {
    if (busy || S.phase !== 'play') return;
    busy = true; mode = null; sel = -1; render(); hideTip(true);
    for (let b = 0; b < S.houses.length; b++) {
      if (b === S.me || !S.houses[b].alive || S.phase !== 'play') continue;
      banner(`The ${H(b).n} move`, H(b).col);
      R.collect(S, b, C);
      for (let k = 0; k < R.botActions(S); k++) {
        const a = R.botAction(S, b, C); if (!a) break;
        await showAction(a); R.check(S); if (S.phase !== 'play') break;
      }
      await wait(250);
    }
    banner(null);
    if (S.phase === 'play') R.nextTurn(S);
    busy = false;
    if (S.phase !== 'play') return finish();
    hideTip(false); beginTurn();
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));
  // animate one action (a rival's or yours) and say what happened
  async function showAction(a) {
    const who = H(a.h), mine = a.h === S.me, rn = i => C.regions[i].n;
    if (a.a === 'build') { PhoneBoard.sync(S, C); PhoneBoard.pulse(a.r, '#e6c983'); if (!mine) toast(`The ${who.n} built up ${rn(a.r)}.`, who.col); await wait(650); }
    else if (a.a === 'recruit') { PhoneBoard.sync(S, C); PhoneBoard.pulse(a.r, who.col); if (!mine) toast(`The ${who.n} raised 2 figures in ${rn(a.r)}.`, who.col); await wait(600); }
    else if (a.a === 'annex') { PhoneBoard.sync(S, C); PhoneBoard.pulse(a.r, who.col); toast(mine ? `${rn(a.r)} joins you by treaty.` : `${rn(a.r)} joined the ${who.n} by treaty.`, who.col); await wait(700); }
    else if (a.a === 'truce') { toast(mine ? `Truce with the ${H(a.other).n} until turn ${a.until}.` : `The ${who.n} made a truce.`, '#9fd79a'); await wait(400); }
    else if (a.a === 'move' || a.a === 'battle') {
      await new Promise(res => PhoneBoard.marchAnim(a.from, a.to, a.n || 2, C, a.h, res));
      PhoneBoard.sync(S, C);
      if (a.a === 'battle') {
        const vsMe = a.was === S.me;
        PhoneBoard.pulse(a.to, a.won ? who.col : '#ff5a3a');
        if (!mine) toast(a.won ? `The ${who.n} took ${rn(a.to)}${vsMe ? ' from you' : ''}.` : `The ${who.n} attacked ${rn(a.to)} and were thrown back.`, vsMe ? '#f0a291' : who.col, vsMe ? 4200 : 3200);
        if (!mine) sfx(vsMe ? (a.won ? 'lose' : 'win') : 'tap');
      }
      await wait(350);
    }
    render();
  }

  // ---------- tapping the board ----------
  function tapRegion(r) {
    if (busy || S.phase !== 'play') return;
    sfx('tap');
    if (r < 0) { mode = null; sel = -1; render(); return; }
    if (mode) {
      const m = mode;
      if (m.kind === 'build' || m.kind === 'recruit') { if (m.targets.includes(r)) { act(m.kind, r); } else cancelMode(); return; }
      if (m.kind === 'march-from') { if (m.targets.includes(r)) { sel = r; startMarch(r); } else cancelMode(); return; }
      if (m.kind === 'march-to') { const t = m.targets.find(x => x.to === r); if (t) { if (t.kind === 'move') act('move', m.from, r); else battleSheet(m.from, r); } else cancelMode(); return; }
      if (m.kind === 'treaty') { const t = m.targets.find(x => x.to === r); if (t) treatySheet(t); else cancelMode(); return; }
    }
    // no card in play: your army, then a neighbour, opens the battle (or treaty) choice directly
    if (sel >= 0 && S.reg[sel].o === S.me && S.reg[r].o !== S.me && S.adj[sel].includes(r) && S.ap > 0) {
      const can = R.marchTargets(S, S.me, sel).find(x => x.to === r);
      if (can) { battleSheet(sel, r); return; }
      const t = R.treatyTargets(S, S.me).find(x => x.to === r); if (t) { treatySheet(t); return; }
    }
    sel = sel === r ? -1 : r; render();
  }
  function cancelMode() { mode = null; render(); }
  function cardTap(id) {
    if (busy || S.phase !== 'play') return;
    sfx('tap');
    if (mode && mode.card === id) { cancelMode(); return; }
    const why = cardReason(id); if (why) { toast(why, '#8b8475'); return; }
    if (id === 'build' || id === 'recruit') {
      const targets = R.owned(S, S.me).filter(r => id === 'build' ? R.canBuild(S, S.me, r) : R.canRecruit(S, S.me, r));
      if (sel >= 0 && targets.includes(sel)) { act(id, sel); return; }
      mode = { kind: id, card: id, targets }; render(); return;
    }
    if (id === 'march') {
      if (sel >= 0 && R.marchTargets(S, S.me, sel).length) { startMarch(sel); return; }
      mode = { kind: 'march-from', card: 'march', targets: R.owned(S, S.me).filter(r => R.marchTargets(S, S.me, r).length) }; render(); return;
    }
    if (id === 'treaty') {
      const targets = R.treatyTargets(S, S.me);
      const t = sel >= 0 && targets.find(x => x.to === sel && x.ok); if (t) { treatySheet(t); return; }
      mode = { kind: 'treaty', card: 'treaty', targets }; render(); return;
    }
  }
  function startMarch(from) { mode = { kind: 'march-to', card: 'march', from, targets: R.marchTargets(S, S.me, from) }; sel = from; render(); }
  function cardReason(id) {
    if (S.ap <= 0) return 'No actions left this turn. Tap End turn.';
    const mine = R.owned(S, S.me), res = S.houses[S.me].res;
    if (id === 'build' && !mine.some(r => R.canBuild(S, S.me, r))) return mine.every(r => S.reg[r].lv >= 3) ? 'Every region you rule is fully built.' : `Building needs ${Math.min(...mine.map(r => R.buildCost(S.reg[r].lv) || 99))} gold. You have ${res.gold}.`;
    if (id === 'recruit' && !mine.some(r => R.canRecruit(S, S.me, r))) return res.grain < 2 ? `Recruiting needs 2 grain. You have ${res.grain}.` : 'Your regions are full.';
    if (id === 'march' && !mine.some(r => R.marchTargets(S, S.me, r).length)) return 'A region needs 2 or more figures to march (one always stays).';
    if (id === 'treaty') { const t = R.treatyTargets(S, S.me); if (!t.length) return 'No neighbours to treat with right now.'; if (!t.some(x => x.ok)) return `A treaty needs ${Math.min(...t.map(x => x.cost))} influence. You have ${res.inf}.`; }
    return '';
  }
  function act(kind, a, b) {
    let rec = null;
    if (kind === 'build') rec = R.build(S, S.me, a);
    else if (kind === 'recruit') rec = R.recruit(S, S.me, a);
    else if (kind === 'move') rec = R.march(S, S.me, a, b);
    if (!rec) return;
    mode = null; sel = kind === 'move' ? b : a;
    if (kind === 'build') { sfx('coin'); toast(`${C.regions[a].n} grows to level ${rec.lv}: it now yields ${rec.lv} ${R.RNAME[C.regions[a].t]} a turn.`, '#e6c983'); }
    if (kind === 'recruit') { sfx('coin'); toast(`Two more figures stand in ${C.regions[a].n}.`, H(S.me).col); }
    busy = true; showAction(rec).then(() => { busy = false; after(); });
  }
  function after() { R.check(S); save(); if (S.phase !== 'play') return finish(); render(); tip(); }

  // ---------- battle: the odds first, then one roll ----------
  function battleSheet(from, to) {
    const o = R.odds(S, from, to), g = S.reg[to], owner = g.o >= 0 ? H(g.o) : null, cap = g.o >= 0 && S.houses[g.o].cap === to;
    const tre = R.treatyTargets(S, S.me).find(x => x.to === to);
    const extra = [g.lv > 1 ? `walls +${g.lv - 1}` : '', cap ? 'capital +1' : ''].filter(Boolean).join(', ');
    const evPic = owner ? null : null;
    sheet(`
      <span class="kick">${owner ? `Battle with the ${esc(owner.n)}` : 'Unclaimed land'}</span>
      <h2>${esc(C.regions[from].n)} → ${esc(C.regions[to].n)}</h2>
      <div class="vs"><div class="side"><span class="n">${o.atk}</span><b style="color:${H(S.me).col}">${esc(H(S.me).n)}</b><small>marching</small></div><span class="x">against</span>
      <div class="side"><span class="n">${o.def}</span><b style="color:${owner ? owner.col : 'var(--mut)'}">${owner ? esc(owner.n) : 'Local guards'}</b><small>${g.t} figure${g.t === 1 ? '' : 's'}${extra ? ', ' + extra : ''}</small></div></div>
      <div class="oddsbar"><i style="width:${o.pct}%"></i><span>${o.pct}% to win</span></div>
      <div class="outcomes"><div class="w"><b>If you win</b>${esc(C.regions[to].n)} is yours, held by ${o.keep}.</div><div class="l"><b>If you lose</b>${o.lose} of your ${o.atk} fall.</div></div>
      <div class="acts"><button class="ghost" data-x="close">Hold back</button><button data-x="roll">Roll the die</button></div>
      ${tre ? `<p class="mut" style="text-align:center">${tre.kind === 'annex' ? `Or win it over without a fight: <button class="link" data-x="treaty">Treaty for ${tre.cost} influence</button>` : `Or <button class="link" data-x="treaty">offer a truce for ${tre.cost} influence</button>`}</p>` : ''}`,
      x => {
        if (x === 'close') return closeSheet();
        if (x === 'treaty') return treatySheet(tre);
        if (x === 'roll') roll(from, to, o);
      });
  }
  function roll(from, to, o) {
    const card = $('#sheetCard'); card.querySelector('.acts').innerHTML = ''; const p = card.querySelector('p.mut'); if (p) p.remove();
    const bar = card.querySelector('.oddsbar'), mark = document.createElement('div'); mark.className = 'mark'; bar.appendChild(mark);
    const die = document.createElement('div'); die.className = 'die roll'; card.appendChild(die);
    sfx('roll');
    const r = R.rnd(S), final = Math.min(100, Math.floor(r * 100) + 1); let n = 0;
    const iv = setInterval(() => { const v = 1 + Math.floor(Math.random() * 100); die.textContent = v; mark.style.left = v + '%'; if (++n > 14) { clearInterval(iv); land(); } }, 70);
    function land() {
      die.classList.remove('roll'); die.textContent = final; mark.style.left = (final - 0.5) + '%';
      const rec = R.march(S, S.me, from, to, r);
      const v = document.createElement('div'); v.className = 'verdict ' + (rec.won ? 'w' : 'l');
      v.textContent = rec.won ? `${final} is under ${o.pct}: victory` : `${final} is over ${o.pct}: thrown back`;
      const line = document.createElement('p'); line.className = 'mut'; line.style.textAlign = 'center';
      const vo = window.VOICES && VOICES[C.id] && VOICES[C.id].msg; line.textContent = vo ? (rec.won ? vo.win : vo.loss) : '';
      const go = document.createElement('div'); go.className = 'acts'; go.innerHTML = '<button>Carry on</button>';
      card.append(v, line, go); sfx(rec.won ? 'win' : 'lose');
      go.querySelector('button').onclick = () => { closeSheet(); mode = null; sel = rec.won ? to : from; busy = true; showAction(rec).then(() => { busy = false; after(); }); };
    }
  }
  function treatySheet(t) {
    const g = S.reg[t.to], o = t.kind === 'truce' ? H(t.house) : null, res = S.houses[S.me].res;
    const dip = window.VOICES && VOICES[C.id] && VOICES[C.id].dip;
    sheet(`
      <span class="kick">${t.kind === 'annex' ? 'Treaty' : 'Truce'}</span>
      <h2>${t.kind === 'annex' ? `Win over ${esc(C.regions[t.to].n)}` : `A truce with the ${esc(o.n)}`}</h2>
      <p>${t.kind === 'annex' ? `${esc(C.regions[t.to].n)} joins you peacefully, with its ${g.t} guard${g.t === 1 ? '' : 's'} and its ${R.RNAME[C.regions[t.to].t]}.` : `Neither of you may march on the other until the end of turn ${S.turn + 5}.`}</p>
      ${o && dip ? `<p class="mut">“${esc(dip.offer)}”</p>` : `<p class="mut">${esc(C.regions[t.to].fact)}</p>`}
      <div class="oddsbar" style="background:#1d2a36"><i style="width:${Math.min(100, res.inf / t.cost * 100)}%;background:linear-gradient(90deg,#4d6f94,#9fc3e8)"></i><span>${IC.inf} ${t.cost} influence (you have ${res.inf})</span></div>
      <div class="acts"><button class="ghost" data-x="close">Not now</button><button data-x="sign" ${t.ok ? '' : 'disabled'}>Sign</button></div>`,
      x => {
        if (x === 'close') return closeSheet();
        const rec = R.treaty(S, S.me, t.to); closeSheet(); if (!rec) return;
        sfx('win'); mode = null; sel = t.kind === 'annex' ? t.to : sel; busy = true; showAction(rec).then(() => { busy = false; after(); });
      });
  }
  function eventCard() {
    const deck = (window.VOICES && VOICES[C.id] && VOICES[C.id].ev) || [];
    const left = deck.map((c, i) => i).filter(i => !S.evUsed.includes(i)); if (!left.length) { S.evNext = 99; return; }
    const i = left[Math.floor(R.rnd(S) * left.length)], card = deck[i]; S.evUsed.push(i);
    const fx = R.applyEvent(S, C, card), pic = window.EVART && EVART[C.id] && EVART[C.id][i];
    save(); render(); bumpRes(); PhoneBoard.sync(S, C);
    sheet(`${pic ? `<div class="art"><img src="${ROOT + pic}" alt=""></div>` : ''}<span class="kick">A moment in history</span><h2>${esc(card.n)}</h2><p>${esc(card.t)}</p><p class="mut" style="text-align:center">${esc(fx)}</p><div class="acts"><button data-x="close">Carry on</button></div>`, () => closeSheet());
  }

  // ---------- the adviser's tip: one useful thing to do this turn ----------
  function tip() {
    const t = advise();
    const list = C.council[t.role], who = list[(S.turn + (t.role === 'war' ? 0 : 1)) % list.length];
    $('#tipImg').src = portrait(who[0]); $('#tipWho').textContent = `${who[1]}, ${who[2]}`; $('#tipText').textContent = t.text;
    tipShown = t; $('#tip').classList.remove('hide'); $('#tip').dataset.r = t.r ?? '';
  }
  function hideTip(h) { $('#tip').classList.toggle('hide', h); }
  function advise() {
    const me = S.me, mine = R.owned(S, me), res = S.houses[me].res, rn = i => C.regions[i].n;
    if (S.ap <= 0) return { role: 'gold', text: 'That is all for this turn. Tap End turn and the rivals will move.' };
    if (S.turn === 1 && S.ap === 3) return { role: 'ideas', text: `Each turn you play up to 3 cards. Tap a card, then a glowing region. Your goal: rule ${S.goal} of the ${C.regions.length} regions.` };
    // danger: a rival army bigger than your border
    for (const r of mine) for (const j of S.adj[r]) {
      const o = S.reg[j].o; if (o < 0 || o === me || R.inTruce(S, me, o)) continue;
      if (S.reg[j].t - 1 > R.defence(S, r) + 1) {
        if (res.inf >= R.truceCost()) return { role: 'ideas', r: j, text: `The ${H(o).n} have ${S.reg[j].t} figures in ${rn(j)}, beside ${rn(r)}. A truce costs ${R.truceCost()} influence and keeps them off you for 5 turns.` };
        if (res.grain >= 2) return { role: 'war', r, text: `The ${H(o).n} mass ${S.reg[j].t} figures in ${rn(j)}. Recruit in ${rn(r)} before they march.` };
      }
    }
    let best = null;
    for (const f of mine) for (const t of R.marchTargets(S, me, f)) { if (t.kind !== 'attack') continue; const o = R.odds(S, f, t.to); if (!best || o.p > best.o.p) best = { f, t: t.to, o }; }
    if (best && best.o.p >= 0.65) return { role: 'war', r: best.t, text: `${rn(best.t)} has ${S.reg[best.t].t} defending. March from ${rn(best.f)}: ${best.o.pct}% to win.` };
    const ann = R.treatyTargets(S, me).filter(x => x.kind === 'annex' && x.ok).sort((a, b) => a.cost - b.cost)[0];
    if (ann) return { role: 'ideas', r: ann.to, text: `${rn(ann.to)} would join you for ${ann.cost} influence, with no blood spilled. Play Treaty.` };
    const bl = mine.filter(r => R.canBuild(S, me, r)).sort((a, b) => S.reg[a].lv - S.reg[b].lv)[0];
    if (bl !== undefined) return { role: 'gold', r: bl, text: `Build in ${rn(bl)} for ${R.buildCost(S.reg[bl].lv)} gold: it will yield ${S.reg[bl].lv + 1} ${R.RNAME[C.regions[bl].t]} a turn, and its walls get stronger.` };
    if (best && best.o.p >= 0.45 && res.grain >= 2) return { role: 'war', r: best.f, text: `Recruit in ${rn(best.f)} first: with 2 more figures your odds on ${rn(best.t)} rise from ${best.o.pct}%.` };
    if (S.turn >= S.maxTurn - 4) return { role: 'war', text: `${S.maxTurn - S.turn + 1} turns left. If no one rules ${S.goal} by the end, the house with the most regions wins.` };
    const lines = (window.VOICES && VOICES[C.id] && [...(VOICES[C.id].tips || []), ...(VOICES[C.id].adv || [])]) || [];
    return { role: 'gold', text: lines.length ? lines[S.turn % lines.length] : 'Gather your strength. Grain raises armies; gold raises walls; influence wins friends.' };
  }
  $('#tip').onclick = () => { const r = $('#tip').dataset.r; if (r !== '' && !busy) { sel = +r; render(); } };

  // ---------- drawing the interface ----------
  function render() {
    if (!S) return;
    const me = S.me, res = S.houses[me].res, inc = R.income(S, me, C), have = R.count(S, me);
    $('#turnNo').textContent = S.turn; document.querySelector('.turn .of').textContent = '/' + S.maxTurn;
    $('#goalHave').textContent = have; document.querySelector('.goal .of').textContent = ` of ${S.goal}`;
    $('#crowns').innerHTML = Array.from({ length: S.goal }, (_, i) => `<i class="${i < have ? 'on' : ''}"></i>`).join('');
    $('#res').innerHTML = R.RES.map(k => `<div data-k="${k}">${IC[k]}<b>${res[k]}</b><small>+${inc[k]}</small></div>`).join('');
    // cards
    $('#cards').innerHTML = CARDS.map(cd => {
      const off = !!cardReason(cd.id), on = mode && mode.card === cd.id;
      const cost = cd.id === 'build' ? `${IC.gold}${sel >= 0 && S.reg[sel].o === me && R.buildCost(S.reg[sel].lv) ? R.buildCost(S.reg[sel].lv) : '2+'}` : cd.id === 'recruit' ? `${IC.grain}2` : cd.id === 'march' ? 'free' : `${IC.inf}${sel >= 0 && S.reg[sel].o < 0 ? R.annexCost(S, sel) : '2+'}`;
      const art = ART['card-' + cd.id];
      return `<button class="card ${off ? 'off' : ''} ${on ? 'on' : ''}" data-card="${cd.id}" style="--cc:${cd.col};${art ? `--art:url('${ROOT}${art}')` : ''}" aria-label="${cd.n}">${art ? '' : EM[cd.id]}<span class="nm">${cd.n}</span><span class="cost">${cost}</span></button>`;
    }).join('');
    $('#pips').innerHTML = Array.from({ length: R.AP }, (_, i) => `<i class="${i < S.ap ? '' : 'used'}"></i>`).join('');
    $('#btnEnd').classList.toggle('pulse', S.ap === 0); $('#btnEnd').disabled = busy;
    regionBar(); updateChips();
    let tg = null, kind = null;
    if (mode) { tg = mode.targets.map(x => typeof x === 'number' ? x : x.to); kind = mode.kind === 'march-to' ? 'attack' : 'ok'; }
    PhoneBoard.highlight(sel, tg, kind);
  }
  function regionBar() {
    const el = $('#regionBar'); el.classList.remove('hint');
    const hints = { build: 'Tap a glowing region to build there.', recruit: 'Tap a glowing region to raise 2 figures.', 'march-from': 'Tap the region your army marches from.', 'march-to': 'Tap where to march. Red means battle; the odds show on each.', treaty: 'Tap a glowing neighbour to offer a treaty.' };
    if (mode) { el.classList.add('hint'); el.innerHTML = `<div class="txt">${hints[mode.kind]} <button class="link" id="cancelMode">Cancel</button></div>`; $('#cancelMode').onclick = cancelMode; return; }
    if (sel < 0) { el.classList.add('hint'); el.innerHTML = `<div class="txt">${S.ap ? 'Tap a card, then a glowing region. Or tap a region to see it.' : 'No actions left. Tap End turn.'}</div>`; return; }
    const g = S.reg[sel], rg = C.regions[sel], o = g.o >= 0 ? H(g.o) : null, cap = o && S.houses[g.o].cap === sel;
    const truce = o && g.o !== S.me && R.inTruce(S, S.me, g.o) ? ` · truce to turn ${S.truce[[S.me, g.o].sort((a, b) => a - b).join('-')]}` : '';
    el.innerHTML = `<i class="crest" style="--c:${o ? o.col : '#6b5a44'}"></i><div class="txt"><b>${esc(rg.n)}</b> ${cap ? '★ ' : ''}${o ? (g.o === S.me ? 'yours' : esc(o.n)) : 'unclaimed'}${truce}<br>${g.t} figure${g.t === 1 ? '' : 's'} · level ${g.lv} · yields ${g.lv} ${R.RNAME[rg.t]}<i>${esc(rg.fact)}</i></div>`;
  }
  function makeChips() {
    const L = $('#chips'); L.innerHTML = ''; chips = C.regions.map((r, i) => { const d = document.createElement('div'); d.className = 'chip'; d.onclick = () => tapRegion(i); L.appendChild(d); return d; });
  }
  function updateChips() {
    const odds = mode && mode.kind === 'march-to' ? mode.targets : null, tg = mode ? mode.targets.map(x => typeof x === 'number' ? x : x.to) : [];
    chips.forEach((d, i) => {
      const g = S.reg[i], o = g.o >= 0 ? H(g.o) : null, t = odds && odds.find(x => x.to === i), cap = o && S.houses[g.o].cap === i;
      d.className = 'chip' + (i === sel ? ' sel' : '') + (tg.includes(i) ? ' tgt ' + (t && t.kind === 'attack' ? 'atk' : 'ok') : mode && i !== sel ? ' quiet' : '');
      const tr = o && g.o !== S.me && R.inTruce(S, S.me, g.o);
      d.innerHTML = `<span class="shield" style="--c:${o ? o.col : '#5d5446'}">${cap ? '★' : ''}${IC[C.regions[i].t]}${g.t}</span><span class="nm">${esc(C.regions[i].n)}${tr ? ' <span class="truce">truce</span>' : ''}</span>${t && t.kind === 'attack' ? `<span class="odds">${R.odds(S, mode.from, i).pct}%</span>` : ''}`;
    });
  }
  function placeChips() { chips.forEach((d, i) => { const p = PhoneBoard.project(i); d.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -100%)`; d.style.display = p.vis ? '' : 'none'; }); }
  function bumpRes() { document.querySelectorAll('#res div').forEach(d => { d.classList.remove('bump'); void d.offsetWidth; d.classList.add('bump'); }); }
  function toast(text, col, ms = 3200) { const t = document.createElement('div'); t.className = 'toast'; t.style.setProperty('--c', col || '#c9a65b'); t.style.animationDuration = ms + 'ms'; t.textContent = text; $('#toasts').appendChild(t); setTimeout(() => t.remove(), ms); while ($('#toasts').children.length > 3) $('#toasts').firstChild.remove(); }
  function banner(text, col) { const b = $('#banner'); if (!text) { b.hidden = true; return; } b.hidden = false; b.textContent = text; b.style.setProperty('--c', col); b.style.color = col; }
  let sheetFn = null;
  function sheet(html, fn) { $('#sheetCard').innerHTML = html; $('#sheet').hidden = false; sheetFn = fn; }
  function closeSheet() { $('#sheet').hidden = true; sheetFn = null; render(); }
  $('#sheet').addEventListener('click', e => { if (e.target === $('#sheet') && !$('#sheetCard .die')) { closeSheet(); return; } const b = e.target.closest('[data-x]'); if (b && sheetFn) { sfx('tap'); sheetFn(b.dataset.x); } });
  $('#cards').addEventListener('click', e => { const b = e.target.closest('[data-card]'); if (b) cardTap(b.dataset.card); });
  $('#btnEnd').onclick = () => { sfx('tap'); endTurn(); };
  $('#btnSound').onclick = () => setSound(!soundOn);
  $('#btnMenu').onclick = () => {
    if (busy) return;
    sheet(`<span class="kick">Vassalia pocket edition</span><h2>Paused</h2><div class="menu"><button data-x="close">Back to the game</button><button class="ghost" data-x="how">How to play</button><button class="ghost" data-x="restart">Start this campaign again</button><button class="ghost" data-x="title">Choose another house</button></div>`,
      x => { if (x === 'close') closeSheet(); if (x === 'how') howTo(); if (x === 'restart') { closeSheet(); newGame(C.id, S.me); } if (x === 'title') { closeSheet(); if (music) music.pause(); showTitle(); } });
  };
  function howTo() {
    const svgOf = s => s.replace('class="em"', '');
    sheet(`<span class="kick">How to play</span><h2>Rule ${C ? C.goal : 7} of 12 in 20 turns</h2>
      <div class="how">
        <div>${svgOf(EM.build)}<span><b>Build</b> raises a region you rule: more yield, stronger walls. Costs gold.</span></div>
        <div>${svgOf(EM.recruit)}<span><b>Recruit</b> adds 2 figures to a region. Costs 2 grain.</span></div>
        <div>${svgOf(EM.march)}<span><b>March</b> moves an army next door. Into someone else’s land it is a battle: you see the odds, then roll once.</span></div>
        <div>${svgOf(EM.treaty)}<span><b>Treaty</b> wins unclaimed land over for influence, or buys a 5-turn truce with a rival.</span></div>
      </div>
      <p class="mut">Three cards a turn. Your regions pay gold, grain or influence every turn. An adviser suggests a move at the bottom of the board; tap it to see where. One finger moves the map, two fingers zoom and turn it.</p>
      <div class="acts"><button data-x="close">Got it</button></div>`, () => closeSheet());
  }

  // ---------- the end ----------
  function finish() {
    try { localStorage.removeItem(SAVE); } catch (e) {}
    const won = S.phase === 'won', end = window.VOICES && VOICES[C.id] && VOICES[C.id].end;
    const el = $('#end'); el.hidden = false; if (music) music.pause(); sfx(won ? 'win' : 'lose');
    const have = R.count(S, S.me), lead = S.houses.map((h, i) => [i, R.count(S, i)]).filter(([i]) => i !== S.me).sort((a, b) => b[1] - a[1])[0];
    const why = won ? (S.byClock ? `Turn ${S.maxTurn} ended with you ruling the most regions.` : `You ruled ${have} regions by turn ${S.turn}.`) : have === 0 ? 'Your last region fell.' : lead[1] >= S.goal ? `The ${H(lead[0]).n} ruled ${lead[1]} regions first.` : `Turn ${S.maxTurn} ended with the ${H(lead[0]).n} ruling more.`;
    el.innerHTML = `<div class="pic"><img src="${ROOT}${won ? C.victory : C.defeat}" alt=""></div><div class="body">
      <h2>${won ? `${esc(C.name)} is yours` : 'The rivers chose another'}</h2><p>${esc(why)}</p>${end ? `<p class="mut">${esc(won ? end.win : end.loss)}</p>` : ''}
      <div class="stats"><div><b>${have}</b><small>regions</small></div><div><b>${S.stats.won}</b><small>battles won</small></div><div><b>${S.stats.treaties}</b><small>treaties</small></div></div>
      <div class="row"><button class="big" id="again">Play again</button></div><div class="row"><button class="ghost" id="toTitle">Choose another house</button></div></div>`;
    $('#again').onclick = () => newGame(C.id, S.me); $('#toTitle').onclick = () => showTitle();
  }

  // ---------- boot: remember the game across reloads (and across a republish of the preview) ----------
  function boot(d) {
    try { soundOn = localStorage.getItem('vassalia.pocket.sound') !== '0'; } catch (e) {}
    $('#btnSound').innerHTML = soundOn ? IC.sound : IC.mute; $('#btnMenu').innerHTML = IC.menu;
    if (d && d.save && d.save.S) lastSave = d.save;
    showTitle();
    if (window.claude && claude.hot && claude.hot.snapshot) claude.hot.snapshot(() => ({ save: lastSave }));
  }
  const hot = window.claude && window.claude.hot;
  if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data || {});
  // first touch anywhere starts the music (browsers need a gesture)
  window.addEventListener('pointerdown', () => { if (S && S.phase === 'play') startMusic(); }, { once: false, passive: true });
  window.PhonePlay = { get S() { return S; }, get dbg() { return { busy, mode, sel }; }, tapRegion, cardTap, endTurn }; // for the browser tests
})();
