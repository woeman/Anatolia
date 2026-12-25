// ---------- Easy Vassalia: the show around the race ----------
// Everything the last rounds and the rivals' turns put on screen in an easy game, drawn over the board so it works the
// same on the 3D world and the flat atlas, and never blocks a click:
//   * the race strip: once the rivals have moved, one line says what changed and each house's arms slide to its new score
//   * the crown: a short scene when it is raised, a pillar of light over the land that holds it, and a flare when it
//     changes hands
//   * the last round: a title card that says how far ahead or behind you are
//   * a clash of swords over a rival's attack on your land or on the crown
// The rules themselves are in js/easy-rules.js; with reduced motion the same news shows as still cards.
const EASY_FX = (() => {
  const layer = document.createElement('div'); layer.id = 'crownLayer'; layer.setAttribute('aria-hidden', 'true');
  const race = document.createElement('div'); race.id = 'race'; race.hidden = true; race.setAttribute('role', 'status');
  const scene = document.createElement('div'); scene.id = 'cine'; scene.hidden = true; scene.setAttribute('role', 'status');
  $('#mapwrap').appendChild(layer); document.body.append(race, scene);
  const CROWN = `<svg viewBox="0 0 120 92" aria-hidden="true">
    <path d="M20 62C16 44 34 40 60 60C86 40 104 44 100 62Z" fill="#6a1020"/>
    <path d="M14 66L6 24L32 44L46 12L60 40L74 12L88 44L114 24L106 66Z" fill="url(#cwG)" stroke="#6b430d" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M18 60L12 33L33 50L46 22L60 48" fill="none" stroke="#fff7d6" stroke-width="1.6" stroke-opacity=".75" stroke-linejoin="round"/>
    <g fill="url(#cwG)" stroke="#6b430d" stroke-width="1.8"><circle cx="6" cy="21" r="5"/><circle cx="46" cy="9" r="6"/><circle cx="74" cy="9" r="6"/><circle cx="114" cy="21" r="5"/></g>
    <path d="M13 64Q60 78 107 64V80Q60 94 13 80Z" fill="url(#cwB)" stroke="#6b430d" stroke-width="2.4" stroke-linejoin="round"/>
    <g stroke="#6b430d" stroke-width="1.6"><ellipse cx="60" cy="79.5" rx="8" ry="6" fill="url(#cwR)"/><ellipse cx="34" cy="76.5" rx="5.5" ry="4.5" fill="url(#cwS)"/><ellipse cx="86" cy="76.5" rx="5.5" ry="4.5" fill="url(#cwS)"/><path d="M60 46l6 8-6 9-6-9z" fill="url(#cwR)"/></g></svg>`;
  // the crown's colours, kept in one drawing that is never hidden: a gradient inside a hidden copy would blank all the others
  layer.innerHTML = `<svg class="cwdefs" width="0" height="0"><defs>
    <linearGradient id="cwG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset=".45" stop-color="#f0c75e"/><stop offset="1" stop-color="#a8701c"/></linearGradient>
    <linearGradient id="cwB" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9a6417"/><stop offset=".3" stop-color="#ffe9a3"/><stop offset=".55" stop-color="#d9a13a"/><stop offset=".8" stop-color="#ffe9a3"/><stop offset="1" stop-color="#8d5a13"/></linearGradient>
    <radialGradient id="cwR" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffb3a6"/><stop offset=".4" stop-color="#d3202c"/><stop offset="1" stop-color="#5c0712"/></radialGradient>
    <radialGradient id="cwS" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#cfeaff"/><stop offset=".4" stop-color="#2f78c8"/><stop offset="1" stop-color="#0b2a5c"/></radialGradient></defs></svg>`;
  const SWORDS = `<svg viewBox="0 0 100 100" aria-hidden="true"><g class="sw a"><path d="M50 4l5 9v52H45V13z" fill="#eef3f7" stroke="#2b3640" stroke-width="2"/><path d="M50 8v56" stroke="#9fb0bd" stroke-width="2"/><path d="M34 65h32v6H34z" fill="#d9a13a" stroke="#5b3a0a" stroke-width="2"/><path d="M46 71h8v17h-8z" fill="#5a2a18" stroke="#2b1408" stroke-width="2"/><circle cx="50" cy="91" r="5" fill="#d9a13a" stroke="#5b3a0a" stroke-width="2"/></g></svg>`;
  const pts = n => `${n} point${n === 1 ? '' : 's'}`;
  const on = () => !!(S && S.easy);
  const wait = ms => new Promise(r => setTimeout(r, ms));

  // where a territory is on the screen (inside #mapwrap), on either board
  function at(p) {
    if (!S || !P[p]) return null;
    if (V3.on) return V3.project ? V3.project(p, 1) : null;
    const c = $('#map').getBoundingClientRect(), w = $('#mapwrap').getBoundingClientRect();
    return [c.left - w.left + (P[p].lx + 0.5) * Cpx, c.top - w.top + (P[p].ly + 0.5) * Cpx];
  }

  // ---------- the crown on the board ----------
  let mark = null, holder = -1, game = null, raf = 0, hold = false;
  function tick() {
    raf = 0;
    const c = on() && !S.over && S.crown;
    if (!c || !P[c.p]) { if (mark) { mark.remove(); mark = null; } holder = -1; game = null; return; }
    if (!mark) { mark = document.createElement('div'); mark.className = 'crownmark'; mark.innerHTML = `<i class="beam"></i><i class="halo"></i>${CROWN}<b></b>`; layer.appendChild(mark); }
    const own = S.pv[c.p].o, id = S.eid || S;
    if (game !== id) { game = id; holder = own; }
    else if (own !== holder) { const was = holder; holder = own; taken(c, was, own); }
    const t = `+${c.v}`, b = mark.lastChild; if (b.textContent !== t) b.textContent = t;
    mark.style.setProperty('--c', own >= 0 ? S.f[own].col : '#c9a65b');
    const q = at(c.p); mark.hidden = hold || !q;
    if (q) mark.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px)`;
    raf = requestAnimationFrame(tick);
  }
  // started by every new turn; it stops by itself when there is no crown to show
  function watch() { if (!raf) raf = requestAnimationFrame(tick); }
  function taken(c, was, own) {
    flare(c.p, S.f[own].col, 34); V3.ring && V3.on && V3.ring(c.p, '#ffd76a', 3, 1.6);
    const mine = own === S.hi; SFX.play(mine ? 'crown' : 'lose');
    herald(mine ? 'You hold the crown' : `${theName(own)} ${isPeople(S.f[own].name) ? 'take' : 'takes'} the crown`, mine ? `Keep ${P[c.p].n} to the end for +${c.v}` : `${P[c.p].n} is worth ${pts(c.v)} at the end`, '#e6b94a', mine ? 'crownhd' : 'crownhd bad');
  }
  // sparks thrown up from a territory
  function flare(p, col, n = 22) {
    const q = at(p); if (!q || reduce) return;
    const d = document.createElement('div'); d.className = 'flare'; d.style.transform = `translate(${q[0]}px,${q[1]}px)`;
    d.innerHTML = Array.from({ length: n }, (_, i) => { const a = Math.random() * 6.283, r = 50 + Math.random() * 120; return `<i style="--x:${(Math.cos(a) * r).toFixed(0)}px;--y:${(Math.sin(a) * r * 0.7 - 50).toFixed(0)}px;--d:${(Math.random() * 0.15).toFixed(2)}s;background:${i % 3 ? '#ffd76a' : col}"></i>`; }).join('');
    layer.appendChild(d); setTimeout(() => d.remove(), 1500);
  }
  // crossed swords over a rival's attack that matters to you: on your land, or for the crown
  function clash(p, won) {
    const q = at(p); if (!q) return;
    const d = document.createElement('div'); d.className = 'clash ' + (won ? 'won' : 'held'); d.style.transform = `translate(${q[0]}px,${q[1]}px)`;
    d.innerHTML = `<i class="shock"></i><span class="l">${SWORDS}</span><span class="r">${SWORDS}</span><b>${won ? 'Taken' : 'Held'}</b>`;
    layer.appendChild(d); setTimeout(() => d.remove(), 1400); flare(p, '#ff7a4a', 16);
  }

  // ---------- full-screen scenes ----------
  // Resolves when the scene is over. Clicks go through it to the game, so an impatient player can simply play on.
  let run = 0;
  async function show(html, cls, ms) {
    const id = ++run; scene.className = cls + (reduce ? ' still' : ''); scene.innerHTML = html; scene.hidden = false;
    document.body.classList.add('cine'); await wait(reduce ? Math.min(ms, 2600) : ms);
    return id === run;
  }
  function close(id = run) { if (id !== run) return; run++; scene.hidden = true; scene.innerHTML = ''; hold = false; document.body.classList.remove('cine'); }
  const versus = (a, b) => { const side = i => `<span class="cside" style="--c:${S.f[i].col}">${crest(S.f[i], 58)}<b>${scoreOf(i).total}</b><em>${i === S.hi ? 'You' : esc(S.f[i].name)}</em></span>`; return `<div class="cvs">${side(a)}<i>against</i>${side(b)}</div>`; };
  async function crownScene(c) {
    hold = true; watch(); SFX.play('crown'); MUSIC.combat(); centreOn(c.p);
    const mine = c.to === S.hi, n = P[c.p].n, foe = mine ? c.lead : S.hi >= 0 && S.f[S.hi].alive ? S.hi : c.lead;
    const line = mine ? `Hold ${n} to the end for ${pts(c.v)}.${c.rally ? ` Your people rally: +${c.rally} of every good.` : ''}` : `Whoever holds ${n} at the end gets ${pts(c.v)}. Storm it.`;
    const g = S, ok = await show(`<i class="bars"></i><i class="rays"></i><div class="cbody"><div class="ccrown">${CROWN}</div><h2>${mine ? 'The crown is yours to defend' : `${esc(theName(c.to))} ${isPeople(S.f[c.to].name) ? 'raise' : 'raises'} the crown`}</h2><p>${esc(line)}</p>${versus(c.to, foe)}</div>`, 'crown', 3900);
    if (!ok) return; if (S !== g) return close();
    // the crown flies down to the land that holds it
    const q = at(c.p), el = scene.querySelector('.ccrown');
    if (q && !reduce) { const r = el.getBoundingClientRect(), w = $('#mapwrap').getBoundingClientRect(); scene.classList.add('fly'); el.style.transform = `translate(${w.left + q[0] - r.left - r.width / 2}px,${w.top + q[1] - 70 - r.top - r.height / 2}px) scale(.3)`; const id = run; await wait(620); if (id !== run) return; }
    close(); if (S === g && on()) { flare(c.p, S.f[c.to].col, 40); if (V3.on && V3.ring) V3.ring(c.p, '#ffd76a', 3.5, 1.8); }
  }
  async function lastScene() {
    const me = S.hi, rk = ranking().filter(x => S.f[x.i].alive), mine = rk.find(x => x.i === me); if (!mine || rk.length < 2) return;
    const first = rk[0].i === me, foe = first ? rk[1] : rk[0], gap = Math.abs(foe.s.total - mine.s.total);
    SFX.play('last'); MUSIC.combat();
    const h = !gap ? `Level with ${theName(foe.i, 1)}` : first ? `You lead by ${pts(gap)}` : `You are ${pts(gap)} behind`;
    const c = S.crown, own = c && S.pv[c.p].o === me;
    const line = c ? own ? `Guard ${P[c.p].n}: the crown is worth ${c.v} of your points.` : `${P[c.p].n} still holds the crown: ${pts(c.v)}.` : 'Every point counts now.';
    if (await show(`<i class="bars"></i><i class="rays"></i><div class="cbody"><span class="kicker">The last round</span><h2>${esc(h)}</h2><p>${esc(line)}</p>${versus(me, foe.i)}</div>`, 'last', 3000)) close();
  }

  // ---------- the race strip ----------
  // before the rivals move, remember the board; when your turn comes round again, say what changed
  let snap = null;
  const totals = () => S.f.map((f, i) => f.alive ? scoreOf(i).total : 0);
  function remember() { snap = { g: S.eid, sc: totals(), pv: S.pv.map(v => [v.o, v.mk]), lead: leader(), top: S.log[0], crown: S.crown ? S.pv[S.crown.p].o : -1 }; }
  const list = a => a.length < 3 ? a.join(' and ') : `${a.slice(0, 2).join(', ')} and ${a.length - 2} more`;
  const verb = (i, one, many) => isPeople(S.f[i].name) ? many : one;
  // one line, most important news first: land you lost, raids you held off, then what the rivals built; and where that leaves you
  function summary(b) {
    const me = S.hi, lost = [], held = [], settled = [], built = [], moved = [];
    S.pv.forEach((v, p) => { const [o, mk] = b.pv[p];
      if (o === me && v.o !== me) lost.push(p); else if (o === -1 && v.o >= 0 && v.o !== me) settled.push(p); else if (o >= 0 && o !== v.o && v.o !== me) moved.push(p);
      if (v.mk && !mk && v.o !== me) built.push(p); });
    for (const l of S.log) { if (l === b.top) break; const m = /attacked §p(\d+)§ from §p\d+§ but §f(\d+)§ held/.exec(l.s); if (m && +m[2] === me && !held.includes(+m[1])) held.push(+m[1]); }
    let what;
    if (lost.length) { const by = S.pv[lost[0]].o; what = `${by >= 0 ? theName(by) : 'Rivals'} took ${list(lost.map(p => P[p].n))} from you`; }
    else if (held.length) what = `Your guards held ${list(held.map(p => P[p].n))}`;
    else if (moved.length && S.pv[moved[0]].o >= 0) what = `${theName(S.pv[moved[0]].o)} took ${P[moved[0]].n} from ${S.f[b.pv[moved[0]][0]].name}`;
    else { const w = []; if (settled.length) w.push(`settled ${settled.length} ${settled.length > 1 ? MAPD.units : MAPD.unit}`); if (built.length) w.push(`built ${built.length} market${built.length > 1 ? 's' : ''}`); what = w.length ? `Rivals ${w.join(' and ')}` : 'Rivals saved their goods'; }
    const rk = ranking().filter(x => S.f[x.i].alive), L = rk[0].i, mine = scoreOf(me).total, gap = Math.abs(rk[0].s.total - (L === me ? rk[1] ? rk[1].s.total : 0 : mine));
    const race = L === me ? gap ? `You lead by ${gap}` : 'You lead on a tie-break'
      : `${theName(L)} ${b.lead !== L ? verb(L, 'takes', 'take') + ' the lead' : verb(L, 'leads', 'lead')}${gap ? `, ${gap} ahead of you` : ' on a tie-break'}`;
    return { what, race, kind: lost.length || (L !== me && b.lead === me) ? 'bad' : held.length || (L === me && b.lead !== me) ? 'good' : '' };
  }
  // arms along the track by score, pushed apart so none covers another: returns a position from 0 to 1 for each house
  function places(sc, ids, lo, hi) {
    const gapMin = 0.135, o = ids.slice().sort((a, b) => sc[a] - sc[b] || b - a), x = o.map(i => (sc[i] - lo) / Math.max(1, hi - lo));
    for (let k = 1; k < x.length; k++) x[k] = Math.max(x[k], x[k - 1] + gapMin);
    const over = x[x.length - 1] - 1; if (over > 0) for (let k = x.length - 1; k >= 0; k--) x[k] = Math.min(x[k], 1 - (x.length - 1 - k) * gapMin);
    return Object.fromEntries(o.map((i, k) => [i, x[k]]));
  }
  let raceT = 0;
  function raceStrip() {
    const b = snap; snap = null; if (!b || !on() || S.over || b.g !== S.eid || S.hi < 0) return;
    const now = totals(), ids = S.f.map((f, i) => i).filter(i => S.f[i].alive); if (ids.length < 2) return;
    const all = ids.flatMap(i => [b.sc[i], now[i]]), lo = Math.min(...all), hi = Math.max(...all, lo + 8);
    const from = places(b.sc, ids, lo, hi), to = places(now, ids, lo, hi), t = summary(b), L = leader(), cr = S.crown ? S.pv[S.crown.p].o : -1;
    race.className = t.kind; race.innerHTML = `<p><b>${esc(t.what)}.</b> <span>${esc(t.race)}.</span></p><div class="rtrack"><i class="line"></i>${ids.map(i => { const d = now[i] - b.sc[i]; return `<span class="runner${i === S.hi ? ' me' : ''}${i === L ? ' first' : ''}" style="--c:${S.f[i].col};left:${(from[i] * 100).toFixed(1)}%" data-to="${(to[i] * 100).toFixed(1)}" title="${esc(S.f[i].name)}: ${now[i]}">${i === cr ? `<u>${CROWN}</u>` : ''}${crest(S.f[i], 32)}<b>${now[i]}</b>${d ? `<em class="${d > 0 ? 'up' : 'dn'}">${d > 0 ? '+' : '−'}${Math.abs(d)}</em>` : ''}</span>`; }).join('')}</div>`;
    race.hidden = false; document.body.classList.add('racing'); void race.offsetWidth;
    race.querySelectorAll('.runner').forEach(e => { e.style.left = e.dataset.to + '%'; });
    race.classList.add('go'); clearTimeout(raceT); raceT = setTimeout(hideRace, 6500);
  }
  function hideRace() { clearTimeout(raceT); race.hidden = true; race.classList.remove('go'); document.body.classList.remove('racing'); }
  race.addEventListener('click', hideRace);

  // your turn has begun: the big scene first if there is one, then the strip
  let playing = null;
  function turn(crown) {
    watch();
    const last = !crown && S.round === S.maxRounds, g = S;
    playing = (async () => { if (crown) await crownScene(crown); else if (last) await lastScene(); if (S === g && !S.over && on() && S.turn === S.hi && !EASY.watching) raceStrip(); })().catch(e => { console.error(e); close(); });
    return playing;
  }
  function clear() { snap = null; hideRace(); if (!scene.hidden) close(); }
  return { turn, watch, remember, hideRace, clear, clash, done: () => playing || Promise.resolve(), CROWN, summary, get snap() { return snap; } };
})();
