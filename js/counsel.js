// ---------- the strategy panel: what to aim for, the best move now, the rest of the turn, and what to watch ----------
// Always on screen in a full game, and rewritten after every move. The advice itself is js/coach.js, the same moves that
// tools/council-sim.js plays in its test games; this file only shows it. "Why?" lets the right counsellor explain the move
// (js/council-mind.js), and what you then do nudges what they think of you. Opinions are the only thing kept on the game.
// Easy games keep their own Hint and race strip; the "how to win" tour gives the same advice, so the panel waits while it is up.
const COUNSEL = (() => {
  const star = t => esc(t).replace(/\*([^*]+)\*/g, '<b>$1</b>'), cap1 = s => s[0].toUpperCase() + s.slice(1);
  const on = () => !!(S && S.hi >= 0 && !S.over && !TITLE_PREVIEW && !ONLINE && CFG.counsel && !easyOn() && S.f[S.hi].alive);
  const fold = () => V3.on ? 'counselOpen' : 'counselFlat'; // the flat atlas cannot slide out from under the panel, so there it starts folded
  let now = null, last = '', pend = null, news = null; // the move on show
  // the button on screen that plays a move (also used by the tour, js/guide.js)
  function target(m) {
    const trade = m.tr && m.tr.length, act = { claim: trade ? 'tclaim' : 'claim', army: trade ? 'trecruit' : 'recruit', market: trade ? 'tmarket' : 'market' }[m.kind];
    return act ? `#card [data-act="${act}"][data-p="${m.p}"]` : m.kind === 'attack' ? `#card [data-act="attack"][data-from="${m.from}"][data-to="${m.p}"]`
      : m.kind === 'march' ? `#card [data-act="move"][data-from="${m.from}"][data-to="${m.p}"][data-k="${m.k > 1 ? 99 : 1}"]`
      : m.kind === 'tech' ? `#research [data-act="tech"][data-id="${m.id}"]` : m.kind === 'accept' ? `#diplo [data-act="oyes"][data-id="${m.id}"]`
      : m.kind === 'end' ? '#endBtn' : `#diplo [data-act="${m.kind}"][data-j="${m.j}"]`;
  }
  // bring that button into view: the province's card, or the right page of the drawer
  function open(m) {
    if (m.kind === 'tech') { rtab = TECH.find(x => x.id === m.id).t; if (sideTab !== 'research') openTab('research'); renderResearch(); }
    else if (m.kind === 'pnap' || m.kind === 'ptrade' || m.kind === 'accept') { if (sideTab !== 'diplo') openTab('diplo'); }
    else if (m.p >= 0) { if (sideTab) { sideTab = null; renderTabs(); } if (S.sel !== m.p) pickTerr(m.p); centreOn(m.p); }
    const b = $(target(m)); if (b) b.scrollIntoView({ block: 'nearest' });
  }
  function mark() {
    $$('.cs-best').forEach(b => b.classList.remove('cs-best'));
    if (now && now.kind !== 'end' && !$('#counsel').hidden) { const b = $(target(now)); if (b && !b.disabled) b.classList.add('cs-best'); }
  }
  function panel() {
    let el = $('#counsel'); if (el) return el;
    el = document.createElement('section'); el.id = 'counsel'; el.className = 'counsel'; el.hidden = true; el.setAttribute('aria-label', 'Strategy advice');
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-cs]'); if (!b) return;
      if (b.dataset.cs === 'fold') { CFG[fold()] = !CFG[fold()]; cfgSave(); SFX.play('click'); sync(); const f = $('#counsel [data-cs=fold]'); if (f) f.focus(); }
      else if (b.dataset.cs === 'why') { CFG.counselWhy = !CFG.counselWhy; cfgSave(); SFX.play('click'); sync(); }
      else if (now && myTurn()) { if (now.kind === 'end') endTurn(); else { open(now); mark(); } }
    });
    document.body.appendChild(el); return el;
  }
  // "Settle A, settle B and raise 2 armies in C": the moves after the first, with repeats gathered up
  function thenLine(steps) {
    const l = []; for (const m of steps) { const o = l.find(x => x.t === m.t); if (o) o.n++; else l.push({ t: m.t, n: 1 }); }
    const w = l.filter(x => x.t !== 'End your turn').map(x => { const t = x.n > 1 ? x.t.replace(/^(Raise|March) an army/, `$1 ${x.n} armies`) : x.t; return t[0].toLowerCase() + t.slice(1); });
    if (!w.length) return ''; const shown = w.slice(0, 3), more = w.length > 3;
    return cap1(shown.join(', ')) + (more ? ', and more.' : steps[steps.length - 1].kind === 'attack' ? '. The dice decide what follows.' : ', then end your turn.');
  }
  // was the advice on show taken? Judged once you have acted on the board or ended the turn, and never for looking around
  function weigh(me, turn, plan) {
    const n = pend; pend = null;
    if (n && n.S === S && n.me === me && n.m.kind !== 'end') {
      const yours = turn && S.round === n.round, hit = MIND.done(n);
      // still open: you have done nothing yet, or you did something else first and it is still in the plan
      if (!hit && yours && (MIND.sig(me) === n.sig || plan.some(m => MIND.same(m, n.m)))) { pend = n; return; }
      const l = MIND.judge(me, n.m, hit); if (l.length) { news = { S, me, round: S.round, l, hit }; save(); renderCouncilStrip(); if (sideTab === 'realm') renderTreasury(); }
    }
    if (turn && plan[0]) pend = MIND.note(me, plan[0]);
  }
  const NEWS = (e, hit) => { const n = MIND.nameOf(e.x); return e.own ? (hit ? `${n} is glad you listened.` : `${n} is hurt that you went another way.`) : e.d > 0 ? `${n} is glad you ignored that.` : `${n} did not like that move.`; };
  const face = (x, seat) => medal(x, seat, 40), arrow = d => `<i class="cs-d ${d > 0 ? 'up' : 'down'}" aria-hidden="true">${d > 0 ? '▲' : '▼'}</i>`;
  const signed = v => v > 0 ? '+' + v : v < 0 ? '−' + -v : '0';
  // the drop-down under the move: one counsellor, one line in their own way, the sums, and who would grumble
  function whyBox(me, m) {
    const w = MIND.why(me, m), nm = MIND.nameOf(w.x), open = !!CFG.counselWhy;
    return `<div class="cs-btns"><button data-cs="go">${m.kind === 'end' ? 'End turn' : 'Show me'}</button><button class="cs-ask ghost" data-cs="why" aria-expanded="${open}" title="${esc(w.x.name)} explains why">${face(w.x, w.seat)}<span>Why?</span><i class="cs-car" aria-hidden="true"></i></button></div>
      ${open ? `<div class="cs-why"><p><b>${esc(nm)}:</b> <span class="cs-say">“${esc(w.line)}”</span></p><p>${esc(w.reckon)}</p>
      ${w.against.map(a => `<p class="cs-ag">${arrow(-1)}<span><b>${esc(MIND.nameOf(a.x))}</b> disagrees: “${esc(a.line)}”</span></p>`).join('')}
      <p class="cs-op">Opinion of you: <b>${MIND.word(w.v)}</b> (${signed(w.v)})${m.kind === 'end' || !w.room ? '' : '. Follow this and it rises.'}</p></div>` : ''}`;
  }
  // the small number on each portrait in the council strip, and the line in the House page
  const badge = (fi, seat) => { const v = tracked(fi) ? MIND.mood(fi, seat) : 0; return v ? `<i class="cm-op ${v > 0 ? 'up' : 'down'}">${signed(v)}</i>` : ''; };
  const tracked = fi => !!S && !ONLINE && !easyOn() && CFG.counsel && fi === S.hi;
  const opinion = (fi, seat, x) => tracked(fi) ? `<span class="small cs-row">Opinion of you: <b>${MIND.word(MIND.mood(fi, seat))}</b> (${signed(MIND.mood(fi, seat))}). Dislikes ${MIND.dislikes(x)}.</span>` : '';
  const tip = (fi, seat) => tracked(fi) ? ` · ${MIND.word(MIND.mood(fi, seat))}` : '';
  function sync() {
    const el = panel(); moment();
    if (!on()) { if (!S || S.hi >= 0) pend = null; el.hidden = true; now = null; last = ''; mark(); return; }
    const me = S.hi, turn = myTurn(), g = COACH.stage(me), wt = COACH.watch(me), plan = turn ? COACH.turnPlan(me) : [];
    weigh(me, turn, plan); now = turn ? plan[0] : null;
    const nw = news && news.S === S && news.me === me && news.round === S.round ? news : null;
    const [t, why] = now ? COACH.say(me, now) : ['', ''], then = turn ? thenLine(plan.slice(1)) : '';
    // the rival reading stands in when nothing presses, while there is still land to race for
    const rr = !wt.length && g.k < 2 && COACH.readRivals(me), eye = wt[0] || (rr ? rr.plan : '');
    const waitT = S.crisis && S.crisis.fi === me ? 'Answer the moment in history first.' : 'Your rivals are moving.';
    const html = !CFG[fold()] ? `<button class="cs-pill" data-cs="fold" aria-expanded="false" title="Open the strategy panel">${uic('scholar', 18)}<span><em>${COACH.STAGES[g.k]}</em>${turn ? star(t).replace(/<\/?b>/g, '') : esc(g.t)}</span></button>`
      : `<div class="cs-top"><ol class="cs-stages" aria-label="Stage of the game">${COACH.STAGES.map((n, i) => `<li${i === g.k ? ' class="on" aria-current="step"' : i < g.k ? ' class="past"' : ''}>${n}</li>`).join('')}</ol><button class="ghost icon x" data-cs="fold" aria-expanded="true" aria-label="Fold the strategy panel away" title="Fold away">${uic('close', 16)}</button></div>
      <div class="cs-aim"><h3>${esc(g.t)}</h3><p>${esc(g.d)}</p></div>
      <div class="cs-move" aria-live="polite">${turn ? `<span class="cs-l">Best move now</span><p class="cs-t">${star(t)}</p><p class="cs-w">${esc(why)}</p>${whyBox(me, now)}` : `<p class="cs-w">${waitT}</p>`}</div>
      ${nw ? `<p class="cs-news" role="status">${nw.l.map(e => `<span>${arrow(e.d)}${esc(NEWS(e, nw.hit))}</span>`).join('')}</p>` : ''}
      ${then ? `<p class="cs-n"><span class="cs-l">Then</span>${esc(then)}</p>` : ''}
      ${eye ? `<p class="cs-n${wt.length ? ' cs-eye' : ''}"><span class="cs-l">${wt.length ? 'Watch' : 'Rivals'}</span>${star(eye)}</p>` : ''}`;
    if (html !== last || el.hidden) { const f = el.contains(document.activeElement) && document.activeElement.dataset.cs; el.innerHTML = last = html; if (f) { const b = el.querySelector(`[data-cs="${f}"]`); if (b) b.focus(); } }
    el.classList.toggle('folded', !CFG[fold()]); el.classList.toggle('asking', !!CFG.counselWhy && turn && !!CFG[fold()]); el.hidden = false; fit(el); mark();
  }
  // never over the chronicle below it (which steps aside on a short screen while a counsellor explains): first the wording of the aim gives way, then the less urgent line at the foot, then the panel scrolls
  function fit(el) {
    el.classList.remove('tight', 'tighter'); el.style.maxHeight = ''; if (!CFG[fold()]) return;
    // the word of the round covers the chronicle for a while, so keep clear of whichever stands taller
    const l = el.classList.contains('asking') && innerHeight < 860 ? [] : [$('#events'), $('#advise')].filter(x => x && !x.hidden).map(x => x.getBoundingClientRect()).filter(x => x.height), e = l.sort((a, b) => a.top - b.top)[0], r = el.getBoundingClientRect();
    if (e && e.left < r.right) el.style.maxHeight = Math.max(170, e.top - r.top - 36) + 'px' /* clear of the crest on top of the chronicle */;
    if (el.scrollHeight > el.clientHeight + 1) el.classList.add('tight');
    if (el.scrollHeight > el.clientHeight + 1) el.classList.add('tighter');
  }
  addEventListener('resize', () => { const el = $('#counsel'); if (el && !el.hidden) fit(el); });
  // a moment in history: which answer is worth most in goods, land and calm (test games show these rarely decide a game)
  function whyAnswer(o, all) {
    const fx = o.fx, harm = x => x.un || x.wreck || x.a < 0, low = RES.reduce((a, r) => S.f[S.hi].res[r] < S.f[S.hi].res[a] ? r : a, 'F');
    return fx.mk ? 'a market is a point and pays all game' : !harm(fx) && !(fx.odds && harm(fx.odds[2])) && all.some(x => x !== o && (harm(x.fx) || (x.fx.odds && harm(x.fx.odds[2])))) ? 'your land stays calm and your armies whole'
      : fx.a > 0 ? 'armies are worth more than they cost here' : fx[low] > 0 ? `you are shortest of ${RN[low]}` : fx.rp ? 'research pays you back for the rest of the game' : 'it gives the most for what it costs';
  }
  function moment() {
    const el = $('#crisis'); if (!on() || !el || el.hidden || !crisisPending(S.hi) || el.querySelector('.cs-tag')) return;
    const m = COACH.moment(S.hi), b = m && el.querySelector(`.copt[data-k="${m.k}"]`); if (!b) return;
    b.insertAdjacentHTML('beforeend', `<span class="cs-tag">Best value: ${esc(whyAnswer(m.c.o[m.k], m.c.o))}</span>`);
  }
  // the setup screen: mark the council that tested best for this house, where one stood out
  function setup() {
    const C = CFG.counsel && COACH.council(opt.map, opt.fid); if (!C || C.win - C.any < 4) return;
    for (const [sel, x, k] of [['#oT', C.treas, 'k'], ['#oM', C.marsh, 'id'], ['#oC', C.ch, 'k']]) {
      const b = x && $(`${sel} [data-id="${x[k]}"]`); if (b) b.insertAdjacentHTML('afterbegin', `<span class="cs-seat" title="${esc(COACH.SEATWHY[x.id] || '')}">Tested best for this house</span>`);
    }
  }
  // the whole strategy on one page, for Help
  const early = () => { const n = S && DIFF[S.diff].start; return n > 2 && n < S.maxRounds && !S.friends ? `, and computer rivals do not attack before round ${n}` : ''; };
  const help = () => `<details class="hmore" open><summary>Strategy, stage by stage</summary><div>
    <p><b>Opening.</b> Settle something every turn. Early land pays you for the whole game${early()}.</p>
    <p><b>Land race.</b> Take land a rival could reach before quiet land behind you. Key ${esc(MAPD.units)} come first: 4 points each and double pay.</p>
    <p><b>Borders.</b> When the free land is gone, march spare armies to the border before paying for new ones, then build markets. Attack when you are likely to win.</p>
    <p><b>Last rounds.</b> Stores score nothing, so spend them. Every rival still moves after your last turn, so finish with armies on your borders.</p>
    <p><b>All game.</b> Accept pacts, except from a neighbour you are about to beat.${R('events') ? ' Hold 10 goods or fewer, because raiders halve anything bigger.' : ''}</p>
    <p><b>Your council.</b> Press "Why?" under the best move and a counsellor explains it. Take their advice and they think better of you; ignore it and they think worse. Each also has a kind of move they dislike, so you cannot please everyone. Their opinions change what they say, not the rules.</p></div></details>`;
  return { sync, mark, setup, target, open, help, badge, opinion, tip };
})();
