// guide.js: the hands-on tutorial for new players, led by an animated 3D philosopher who differs per country.
// It runs over the player's first three turns on the real board: it spotlights one thing at a time, points at it,
// and waits until the player has done it. It can be replayed from Help or the main menu.
// The models come from Will's AGORA game (Meshy-made, rigged and animated). tools/guide-compress.mjs shrinks each
// one to a 768 px texture, meshopt geometry and just the five clips used here, then gzips it into assets/guides/. At load, calmClips() turns those into calm teaching moves.
// The tour floats over the board and never blocks it: every step only points at a part of the screen.
// It is presentation only; nothing here touches the rules. If WebGL or the model is unavailable, the guide's
// painted portrait (or a drawn crest) stands in, so the tour always works.
const GUIDE = (() => {
  // one guide per campaign. `line`: their greeting. `end`: the clip for the farewell.
  const WHO = {
    tur: { id: 'heraclitus', name: 'Heraclitus', of: 'of Ephesus', dates: 'about 535–475 BC', line: 'No one steps in the same river twice, and no two campaigns here are alike. Let me show you how to rule Anatolia.' },
    irq: { id: 'avicenna', name: 'Avicenna', of: 'Ibn Sina', dates: '980–1037', line: 'I wrote a great Canon of Medicine. For you, a much shorter canon: how to rule between the two rivers.' },
    chn: { id: 'confucius', name: 'Confucius', of: 'Master Kong', dates: '551–479 BC', line: 'Real knowledge is knowing the extent of your ignorance. So let us fix that, one step at a time.' },
    jpn: { id: 'zhuangzi', name: 'Zhuangzi', of: 'the Daoist sage', dates: 'about 369–286 BC', line: 'I once dreamt I was a butterfly. Now I dream I am your guide to the islands. Let me show you around.' },
    pak: { id: 'buddha', name: 'The Buddha', of: 'teacher of Gandhara', dates: 'about the 400s BC', line: 'My teaching travelled through Gandhara and Taxila. Walk the middle way with me for a minute, and I will show you how to rule here.', end: 'bow' },
    gbr: { id: 'hobbes', name: 'Thomas Hobbes', of: 'of Malmesbury', dates: '1588–1679', line: 'Without a strong ruler, life is nasty, brutish and short. Let me make sure yours is neither.' },
    irl: { id: 'berkeley', name: 'George Berkeley', of: 'of Kilkenny', dates: '1685–1753', line: 'To be is to be perceived. So let me make sure you can see everything you need.' },
    usa: { id: 'locke', name: 'John Locke', of: 'of Somerset', dates: '1632–1704', line: 'My words on life, liberty and property crossed the Atlantic. Here is how to win yours.' },
  };
  // every model file is named once here, so the single-file build embeds each exactly once
  const FILES = { heraclitus: 'assets/guides/heraclitus.glb.gz', avicenna: 'assets/guides/avicenna.glb.gz', confucius: 'assets/guides/confucius.glb.gz', zhuangzi: 'assets/guides/zhuangzi.glb.gz', buddha: 'assets/guides/buddha.glb.gz', hobbes: 'assets/guides/hobbes.glb.gz', berkeley: 'assets/guides/berkeley.glb.gz', locke: 'assets/guides/locke.glb.gz' };
  const SEEN_KEY = 'vassalia.guideSeen';
  const st = { open: false, i: 0, steps: [], who: null, map: null, three: null, loaded: null, failed: null, tgt: -1, own0: 0, arm0: null, ch: null, cr: null, endR: 0, hb: 0, fired: false, shown: new Set(), dp: -1, mode: 'learn', fid: null, follow: false, win: null };

  // ---------- the tutorial: three of your own turns, one small thing at a time ----------
  // Turn 1 settles new land, turn 2 reads the dice and raises an army, turn 3 shows the rest of the screen.
  // A step with `wait` holds until the player has done it on the real board (Skip moves on without it).
  // A step with `when` is shown only if that is true (you can afford it, there is land to settle, the panel exists).
  // `at` is what to spotlight: a selector, a list of selectors (their joint box), or { p: territory }.
  // Everything else on screen is dimmed and a pulsing arrow points at it. Nothing here changes the rules.
  const mine = () => S.hi;
  const owned = () => ownList(mine()).length;
  const armies = () => ownList(mine()).reduce((a, p) => a + S.pv[p].a, 0);
  // the 3D board marks land with coloured ribbons, the flat atlas with stripes, so the words follow the board in use
  const on3d = () => typeof V3 !== 'undefined' && V3.on;
  const mkSettle = () => on3d() ? 'glowing <b class="g-green">green</b>' : 'marked with <b>white stripes</b>';
  const mkAttack = () => on3d() ? 'glows <b class="g-red">red</b>' : 'gets <b class="g-red">red stripes</b>';
  const claimable = () => { const out = []; for (let p = 0; p < NP; p++) if (S.pv[p].o === -1 && adjOwned(mine(), p)) out.push(p); return out; };
  // the best empty land to point at: next to the capital if possible, on a common dice number
  function bestClaim() {
    const c = claimable(), cap = S.f[mine()].cap; if (!c.length) return -1;
    return c.map(p => [p, pips(S.pv[p].num) + (P[cap].adj.includes(p) ? 3 : 0) + (isKey(p) ? 2 : 0)]).sort((a, b) => b[1] - a[1])[0][0];
  }
  const goodsWord = p => `${esc(P[p].pr)} (${RN[P[p].res]})`;
  const price = c => { const p = RES.filter(r => c[r] > 0).map(r => `${c[r]} ${RN[r]}`); return p.length > 1 ? p.slice(0, -1).join(', ') + ' and ' + p[p.length - 1] : p[0] || 'nothing'; };
  const tn = () => st.tgt >= 0 ? esc(P[st.tgt].n) : '';
  // what settling actually did to your score, read from the board before and after (land, key land, a whole region)
  function gained() {
    const a = scoreOf(mine()), b = st.sc0 || a, d = a.total - b.total, why = [];
    if (a.prov > b.prov) why.push(`${a.prov - b.prov} for the land`);
    if (a.key > b.key) why.push(`${(a.key - b.key) * 3} because it is key land`);
    if (a.cap > b.cap) why.push(`${(a.cap - b.cap) * 2} for a capital`);
    if (a.regions.length > b.regions.length) why.push(`${(a.regions.length - b.regions.length) * 3} for holding a whole region`);
    const n = d === 1 ? '1 point' : `${d} points`;
    return d <= 0 ? 'and it now counts towards your score.' : `and your score went up by ${n}${why.length > 1 ? ': ' + why.slice(0, -1).join(', ') + ' and ' + why[why.length - 1] : ''}.`;
  }
  // the buttons on the left that are switched on in this game, in the words on them
  const railWords = () => { const on = TABS.filter(([k]) => tabOn(k) && k !== 'help').map(t => t[1]); return on.length > 1 ? on.slice(0, -1).join(', ') + ' and ' + on[on.length - 1] : on[0] || 'your House'; };
  // land you conquer may pay nothing for a few turns while it settles, unless unrest is switched off
  const settleWords = () => { const n = unrestTurns(mine()); return n ? `Land you conquer pays nothing for ${n} turn${n === 1 ? '' : 's'} while it settles down.` : 'Land you conquer pays you from the very next roll.'; };
  function steps() {
    const f = S.f[mine()], capP = f.cap, cap = esc(P[capP].n), u = esc(MAPD.unit), us = esc(MAPD.units), w = st.who, N = S.maxRounds;
    const canClaim = () => myTurn() && claimable().length > 0 && has(mine(), claimCost(mine()));
    const canArmy = () => myTurn() && has(mine(), recruitCost(mine()));
    const pickCap = () => { centreOn(capP); if (S.sel !== capP) pickTerr(capP); };
    const aimClaim = () => { st.tgt = bestClaim(); st.own0 = owned(); st.sc0 = scoreOf(mine()); if (S.sel >= 0) pickTerr(S.sel); if (st.tgt >= 0) centreOn(st.tgt); };
    // if the player skipped the tap, open the card for them so the button to press is there
    const openTgt = () => { if (st.tgt < 0 || S.pv[st.tgt].o !== -1) st.tgt = bestClaim(); if (st.tgt >= 0 && S.sel !== st.tgt) { pickTerr(st.tgt); centreOn(st.tgt); } };
    const endStep = (txt) => ({ a: 'point', at: '#endBtn', end: true, go: () => { st.endR = S.round; if (S.sel >= 0) pickTerr(S.sel); }, wait: () => S.round > st.endR && myTurn(), t: txt, busyT: 'Your rivals are taking their turns now. Watch the map: their colours spread as they settle and fight.' });
    return [
      // ----- turn 1: your land, your goods, settling -----
      { ch: 1, a: 'bow', t: `Hello, I'm ${esc(w.name)}. I'll teach you Vassalia over your first three turns, one small step at a time.`, sub: 'Press Next to begin. You can skip me whenever you like.' },
      { ch: 1, a: 'point', at: { p: capP }, go: () => { if (S.sel >= 0) pickTerr(S.sel); centreOn(capP); }, t: `This is your home city, <b>${cap}</b>. The little crown on it means it is your <b>capital</b>.`, sub: `Every piece of land on this map is called a ${u}.` },
      { ch: 1, a: 'talk', at: '#hud .score', t: `This star is your <b>score</b>. Whoever has the highest score when round ${N} ends wins the game.`, sub: `You gain score mostly by holding more ${us}.` },
      { ch: 1, a: 'point', at: ['#hud [data-r="F"]', '#hud [data-r="G"]'], t: 'These are your <b>goods</b>: Food, Materials and Gold. You spend them to grow.', sub: 'The small green number is what you will get at the start of your next turn.' },
      { ch: 1, a: 'point', at: () => ({ p: st.tgt }), when: canClaim, go: aimClaim, wait: () => S.sel >= 0 && S.pv[S.sel].o === -1 && adjOwned(mine(), S.sel), done: () => { st.tgt = S.sel; },
        t: () => `Let's grow. Tap <b>${tn()}</b>, the empty ${u} ${mkSettle()} next to your land.`, sub: `That mark means you can settle it: claim it peacefully as your own.` },
      { ch: 1, a: 'point', at: '#card [data-act="claim"]', when: canClaim, go: openTgt, wait: () => owned() > st.own0,
        t: () => `This card tells you about ${tn()}. Press <b>Settle</b> to make it yours.`, sub: `Settling costs ${price(claimCost(mine()))}.` },
      { ch: 1, a: 'cheer', at: () => ({ p: st.tgt }), when: () => st.tgt >= 0 && S.pv[st.tgt].o === mine(), t: () => `Well done! <b>${tn()}</b> is yours, ${gained()}`, sub: () => `It produces ${goodsWord(st.tgt)}, and it pays you when the dice roll ${S.pv[st.tgt].num}. More on dice next turn.` },
      { ch: 1, a: 'talk', when: () => !canClaim() && st.tgt < 0, t: `Normally you would settle new land now, but you can't this turn.`, sub: `Settling costs ${price(claimCost(mine()))}, and you need an empty ${u} next to your land.` },
      endStep(`That's all for your first turn. Press <b>End turn</b> to let your rivals move.`),
      // ----- turn 2: dice, income, armies -----
      { ch: 2, a: 'point', at: '#dice', t: () => `Every turn starts with a roll of two dice. This one rolled <b>${(S.roll || []).reduce((a, b) => a + b, 0) || '?'}</b>.`, sub: `The roll pays out to every house, not just the one rolling.` },
      // empty land shows its dice number in a pale disc; your own land shows its armies instead
      { ch: 2, a: 'talk', at: () => ({ p: st.dp }), go: () => { let b = bestClaim(); if (b < 0) { const e = [...Array(NP).keys()].filter(q => S.pv[q].o === -1).sort((x, y) => pips(S.pv[y].num) - pips(S.pv[x].num)); b = e.length ? e[0] : capP; } st.dp = b; if (S.sel >= 0) pickTerr(S.sel); centreOn(st.dp); },
        t: () => `The number on each empty ${u} is its <b>dice number</b>${S.pv[st.dp].o === -1 ? `. ${esc(P[st.dp].n)}'s is ${S.pv[st.dp].num}` : ''}. When the roll matches, whoever owns that ${u} gets its goods.`,
        sub: `6 and 8 come up most often, 2 and 12 hardly ever, so land showing 6 or 8 pays best. Tap any ${u} to see its number.` },
      { ch: 2, a: 'point', at: ['#hud [data-r="F"]', '#hud [data-r="G"]'], t: 'Your capital also pays you 1 Food, 1 Materials and 1 Gold at the start of every turn.', sub: 'Spend your goods. Goods left sitting in your store win you nothing.' },
      { ch: 2, a: 'talk', at: { p: capP }, t: `Now, <b>armies</b>. Armies guard your ${us} and let you take land from rivals.`, sub: () => `The number on a shield shows how many armies stand there. ${cap} has ${S.pv[capP].a}.` },
      { ch: 2, a: 'point', at: { p: capP }, when: canArmy, go: () => { if (S.sel >= 0) pickTerr(S.sel); centreOn(capP); st.arm0 = armies(); }, wait: () => S.sel >= 0 && S.pv[S.sel].o === mine(), t: `Tap your capital, <b>${cap}</b>.` },
      { ch: 2, a: 'point', at: '#card [data-act="recruit"]', when: canArmy, go: () => { if (S.sel < 0 || S.pv[S.sel].o !== mine()) pickCap(); st.arm0 = armies(); }, wait: () => armies() > st.arm0,
        t: 'Press <b>Raise army</b> to add one army here.', sub: () => `It costs ${price(recruitCost(mine()))}.` },
      { ch: 2, a: 'cheer', at: () => ({ p: S.sel >= 0 && S.pv[S.sel].o === mine() ? S.sel : capP }), when: () => st.arm0 != null && armies() > st.arm0, t: 'Your army is ready. More armies make your land harder to take.' },
      { ch: 2, a: 'talk', when: () => !canArmy() && !(st.arm0 != null && armies() > st.arm0), t: () => `Raising an army costs ${price(recruitCost(mine()))}, and you can't afford one yet.`, sub: 'Once you can, tap one of your own ' + us + ' and press Raise army.' },
      endStep('Press <b>End turn</b> again.'),
      // ----- turn 3: fighting, settling alone, the rest of the screen -----
      { ch: 3, a: 'talk', t: () => `Rival land you can attack ${mkAttack()} once you tap one of your ${us} next to it. Its card then shows Attack buttons.`, sub: 'A battle is a dice duel. The lower roll loses an army, and the defender wins a tie.' },
      { ch: 3, a: 'talk', t: `One army always stays home. So to attack from a ${u}, it needs at least 2 armies.`, sub: settleWords },
      { ch: 3, a: 'point', at: () => ({ p: st.tgt }), when: canClaim, go: aimClaim, wait: () => owned() > st.own0,
        t: () => `Your turn to try alone: settle another ${on3d() ? 'green' : 'striped'} ${u}. <b>${tn()}</b> is a good one.`, sub: 'Tap it, then press Settle in its card.' },
      { ch: 3, a: 'point', at: '#councilStrip', when: () => { const c = $('#councilStrip'); return !!c && !c.hidden && c.getClientRects().length > 0; }, t: 'These three advisers are your <b>council</b>. Each one bends a rule in your favour.', sub: 'Tap a portrait to read what they do.' },
      { ch: 3, a: 'point', at: '.rail', t: () => `These buttons open more of the game: ${railWords()}.`, sub: 'You can ignore them for your first game.' },
      { ch: 3, a: 'point', at: '#stabs [data-tab="help"]', when: () => !!$('#stabs [data-tab="help"]'), t: '<b>Help</b> has every rule. You can replay this tutorial from there, or from the main menu.' },
      { ch: 3, a: w.end || 'cheer', t: `You're ready! Settle new land, raise armies to protect it, and keep your score climbing until round ${N}.`, sub: 'Want more? I can stay a few turns and show you how to win, move by move.', more: 'Show me how to win' },
    ];
  }

  // ---------- "how to win": the optional second half of the tour ----------
  // Part 1 runs over the campaign setup screen: it seats the strongest council found for your house and says why.
  // Part 2 runs on the board: each turn it reads the rivals' strengths and shows the best move, one at a time, with the
  // reason. The moves and the words come from js/coach.js, the council from js/winning-councils.js (both tested in
  // thousands of bot games by tools/council-sim.js). Each step's main button plays the move for you.
  const COACH_TURNS = 4; // how many of your turns before it asks whether to carry on
  const star = t => esc(t).replace(/\*([^*]+)\*/g, '<b>$1</b>');
  // the lie of the land for a house before the game starts: its nearest key land, and the rivals it will probably face
  function outlook() {
    const keep = S, rng = RNG, hi = FACTIONS.find(f => f.id === opt.fid) || FACTIONS[0]; let riv = [];
    try { newGame({ ...opt, fid: hi.id }); riv = S.f.slice(1).map(f => ({ name: f.name, cap: f.cap })); } catch (e) { } finally { S = keep; RNG = rng; }
    const cap = PI(hi.cap), d = bfs(cap), key = KEYC.filter(k => k !== cap).sort((a, b) => d[a] - d[b])[0];
    riv.sort((a, b) => d[a.cap] - d[b.cap]);
    return { hi, cap, key, kd: key === undefined ? 99 : d[key], near: riv[0], nd: riv[0] ? d[riv[0].cap] : 99, n: riv.length };
  }
  const stepsAway = n => n === 1 ? 'right next door' : `${n} steps away`;
  function councilSteps() {
    const o = outlook(), C = COACH.council(opt.map, opt.fid), u = esc(MAPD.unit), us = esc(MAPD.units), h = esc(COACH.the(o.hi.name));
    const seat = (k, sel, word, act) => ({ a: 'point', at: `${sel} [aria-pressed="true"]`, scroll: true, go: () => { act(); renderSetup(); const b = $(`${sel} [aria-pressed="true"]`); if (b) b.scrollIntoView({ block: 'center' }); },
      t: `${word}: <b>${esc(C[k].name)}</b>. ${esc(C[k].tx)}`, sub: esc(COACH.SEATWHY[C[k].id] || '') });
    return [
      { a: 'bow', at: '#houseShow', go: () => { const b = $('#houseShow'); if (b) b.scrollIntoView({ block: 'center' }); }, t: `Here is how to win as <b>${h}</b>. First your council, then your opening moves.`,
        sub: `${o.key === undefined ? '' : `${esc(P[o.key].n)}, the nearest key ${u}, is ${stepsAway(o.kd)} from ${esc(o.hi.cap)} and worth 4 points. `}${o.near ? `Your likely nearest rival, ${esc(COACH.the(o.near.name))}, start${isPeople(o.near.name) ? '' : 's'} ${stepsAway(o.nd)}${o.nd <= 3 ? ', so expect an early fight' : o.nd >= 6 ? ', so you have room to grow first' : ''}.` : ''}` },
      seat('treas', '#oT', 'Treasurer', () => { opt.treas = C.treas.k; }),
      seat('marsh', '#oM', 'Marshal', () => { opt.marsh = C.marsh.id; }),
      seat('ch', '#oC', 'Chancellor', () => { opt.chan = C.ch.k; }),
      { a: w_end(), at: '#setup [data-act="begin"]', press: '#setup [data-act="begin"]', nextTxt: 'Begin campaign', go: () => { const b = $('#setup [data-act="begin"]'); if (b) b.scrollIntoView({ block: 'center' }); },
        t: C.win - C.any >= 4 ? `This council won <b>${C.win}%</b> of ${C.games} test games for ${h}. Councils picked at random won ${C.any}%.` : `This council won <b>${C.win}%</b> of ${C.games} test games for ${h}. Other councils came close, so here your moves matter more.`,
        sub: 'Those games followed the same moves I am about to show you, against Normal rivals. Begin, and I will explain each one.' },
    ];
  }
  const w_end = () => st.who && st.who.end || 'cheer';
  // the board part: one step at a time, made fresh from the board as it stands
  function winStep() {
    const w = st.win, me = mine(), us = esc(MAPD.units);
    if (w.round !== S.round) { w.round = S.round; w.turns++; w.read = false; w.moves = 0; w.stop = false; }
    if (!w.hello) {
      w.hello = true; const C = COACH.council(S.map, S.f[me].fid), have = C && S.f[me].treas === C.treas.id && S.f[me].marsh === C.marsh.id && S.f[me].ch === C.ch.id;
      return { a: 'bow', t: `Now let's win this. Each turn I will read your rivals, then show you the best move I can find and why.`,
        sub: !C ? '' : have ? `Your council suits ${esc(COACH.the(S.f[me].name))} well, so the rest is in the moves.` : `For your next game as ${esc(COACH.the(S.f[me].name))}, the council that tested best is ${esc(C.treas.sh)}, ${esc(C.marsh.name)} and ${esc(C.ch.sh)}.` };
    }
    if (w.turns > COACH_TURNS && !w.stay) return { a: w_end(), last: true, more: 'Keep advising me', nextTxt: "I'll take it from here", t: 'You have the pattern: read your rivals, take land before they can, guard what matters, then build.', sub: 'I can keep advising you every turn, or you can press Hint whenever you want my next move.' };
    if (!w.read) {
      w.read = true; const rr = COACH.readRivals(me);
      // the full comparison on the first turn and every third one after, or when the main rival changes
      if (rr && (w.turns % 3 === 1 || w.rival !== rr.j)) { w.rival = rr.j; return { a: 'talk', at: '#stabs [data-tab="stand"]', t: star(rr.t), sub: esc(rr.plan) + ' Standings shows every house like this.' }; }
    }
    const m = w.stop ? { kind: 'end' } : COACH.pick(me), [t, why] = COACH.say(me, m);
    if (m.kind === 'end') return { a: 'point', at: '#endBtn', press: '#endBtn', nextTxt: 'End turn', end: true, go: () => { st.endR = S.round; closePanels(); }, wait: () => S.round > st.endR && myTurn(), t: 'End your turn.', sub: w.stop ? 'I will look again next turn.' : esc(why), busyT: 'Your rivals are moving. Watch where their colours spread, because it changes what we do next.' };
    w.moves++;
    const trade = m.tr && m.tr.length, act = { claim: trade ? 'tclaim' : 'claim', army: trade ? 'trecruit' : 'recruit', market: trade ? 'tmarket' : 'market' }[m.kind];
    const at = act ? `#card [data-act="${act}"]` : m.kind === 'attack' ? `#card [data-act="attack"][data-from="${m.from}"][data-to="${m.p}"]` : m.kind === 'tech' ? `#research [data-act="tech"][data-id="${m.id}"]` : `#diplo [data-act="${m.kind}"][data-j="${m.j}"]`;
    return { a: 'point', at, press: at, nextTxt: 'Do it', skipTxt: 'Skip', move: true, t: star(t), sub: esc(why), wait: () => st.win.acted,
      go: () => {
        st.win.acted = false;
        if (m.kind === 'tech') { rtab = TECH.find(x => x.id === m.id).t; if (sideTab !== 'research') openTab('research'); renderResearch(); }
        else if (m.kind === 'pnap' || m.kind === 'ptrade') { if (sideTab !== 'diplo') openTab('diplo'); }
        else { closePanels(); if (S.sel !== m.p) pickTerr(m.p); centreOn(m.p); }
        const b = $(at); if (b) b.scrollIntoView({ block: 'nearest' });
      } };
  }
  function closePanels() { if (sideTab) { sideTab = null; renderTabs(); } }
  // the player (or the "Do it" button) made a move: the next step is worked out from the new board
  const MOVES_ = /^(claim|tclaim|recruit|trecruit|market|tmarket|attack|tech|pnap|ptrade)$/;
  document.addEventListener('click', e => {
    if (!st.open) return; const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
    if (st.mode === 'win' && MOVES_.test(b.dataset.act)) setTimeout(() => { if (st.win) st.win.acted = true; }, 0);
    if (st.mode === 'council' && b.dataset.act === 'begin') st.follow = true;
  }, true);

  // ---------- the panel, the spotlight and the arrow ----------
  function el() {
    let g = $('#guide');
    if (g) return g;
    g = document.createElement('section'); g.id = 'guide'; g.className = 'guide'; g.hidden = true;
    g.setAttribute('role', 'dialog'); g.setAttribute('aria-label', 'Tutorial');
    g.innerHTML = `<div class="gfig"><div class="gback" aria-hidden="true"></div><canvas aria-hidden="true"></canvas><div class="gport" hidden></div><div class="gload" hidden>…</div></div>
      <div class="gbody"><div class="ghead"><span class="kicker"></span><b class="gname"></b><small class="mut gdates"></small><button class="ghost x" data-g="close" aria-label="Close the tutorial" title="Close (Esc)">${typeof uic === 'function' ? uic('close', 18) : '×'}</button></div>
      <p class="gtext" aria-live="polite"></p><p class="gsub"></p><p class="gdo" hidden>${typeof uic === 'function' ? uic('chev', 14) : '›'} Do it on the board to carry on.</p>
      <div class="gnav"><span class="gdots" aria-hidden="true"></span><label class="chk small"><input type="checkbox" id="guideOff"> Don't show again</label><button class="ghost" data-g="more" hidden></button><button class="ghost" data-g="back">Back</button><button data-g="next">Next</button></div></div>`;
    document.body.appendChild(g);
    const ring = document.createElement('div'); ring.id = 'guideRing'; ring.className = 'guide-ring'; ring.hidden = true; document.body.appendChild(ring);
    const arrow = document.createElement('div'); arrow.id = 'guideArrow'; arrow.className = 'guide-arrow'; arrow.hidden = true; arrow.setAttribute('aria-hidden', 'true');
    arrow.innerHTML = '<svg viewBox="0 0 48 64" width="48" height="64"><path d="M24 62 L4 36 H16 V2 H32 V36 H44 Z" fill="#f4dc9a" stroke="#5a3d10" stroke-width="3" stroke-linejoin="round"/></svg>';
    document.body.appendChild(arrow);
    g.addEventListener('click', e => {
      const b = e.target.closest('[data-g]'); if (!b) return;
      const k = b.dataset.g;
      if (k === 'next') press();
      else if (k === 'more') more();
      else if (k === 'back') { let j = st.i - 1; while (j > 0 && !usable(j)) j--; show(Math.max(0, j)); }
      else if (k === 'close') close();
    });
    g.querySelector('#guideOff').addEventListener('change', e => { CFG.guide = !e.target.checked; cfgSave(); });
    addEventListener('resize', () => st.open && ring_());
    document.addEventListener('keydown', e => {
      if (!st.open || e.target.closest('input,select,textarea')) return;
      if (e.key === 'Escape' && !document.querySelector('.modal:not([hidden])')) { close(); e.stopImmediatePropagation(); }
    }, true);
    return g;
  }
  const val = v => typeof v === 'function' ? v() : v;
  const usable = j => { const s = st.steps[j]; if (!s) return false; try { return !s.when || s.when(); } catch (e) { return false; } };
  // the main button: plays the step's move when it has one ("Do it", "End turn", "Begin campaign"), otherwise moves on
  function press() {
    const s = st.steps[st.i], b = s && s.press && $(s.press);
    if (!s || !s.press) return next();
    if (st.fired || (st.mode === 'win' && st.win.acted && s.move)) return; // already played: the next step is on its way
    if (b && !b.disabled) return b.click(); // the wait below notices the move; Begin starts the campaign, which closes this part
    if (st.mode === 'win') { if (s.end) return; st.win.stop = true; } next();
  }
  // the second button: carry on into "how to win", keep the advice coming, or skip the rest of this turn's moves
  function more() {
    const s = st.steps[st.i]; if (!s) return;
    if (s.move) { st.win.stop = true; return next(); }
    if (st.mode === 'win') { s.last = false; st.win.stay = true; return next(); }
    startWin();
  }
  function next() {
    if (st.mode === 'win') { const s = st.steps[st.i]; if (s && s.last) return close(); st.steps.push(winStep()); return show(st.steps.length - 1); }
    const s = st.steps[st.i]; if (s && s.done && s.wait && s.wait()) s.done();
    let j = st.i + 1; while (j < st.steps.length && !usable(j)) j++;
    j < st.steps.length ? show(j) : close();
  }
  // where on screen a step's target is: a box for panels and buttons, a circle around a territory's town
  function targetRect(s) {
    const at = val(s && s.at); if (!at) return null;
    if (typeof at === 'object' && !Array.isArray(at)) {
      if (at.p == null || at.p < 0) return null;
      const pr = V3.on ? V3.project(at.p) : proj2d(at.p), wr = $('#mapwrap').getBoundingClientRect();
      if (!pr) return null; const x = wr.left + pr[0], y = wr.top + pr[1], R = innerWidth < 600 ? 34 : 44;
      if (x < wr.left || x > wr.right || y < wr.top || y > wr.bottom) return null;
      return { left: x - R, top: y - R, width: R * 2, height: R * 2, round: true };
    }
    let box = null;
    for (const sel of [].concat(at)) {
      const t = $(sel); if (!t || t.hidden || !t.getClientRects().length) continue; // fixed panels have no offsetParent
      const r = t.getBoundingClientRect(); if (!r.width) continue;
      box = box ? { left: Math.min(box.left, r.left), top: Math.min(box.top, r.top), right: Math.max(box.right, r.right), bottom: Math.max(box.bottom, r.bottom) } : { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
    }
    return box ? { left: box.left, top: box.top, width: box.right - box.left, height: box.bottom - box.top } : null;
  }
  const blocked = () => !!document.querySelector((st.open && st.mode === 'council' ? '.modal:not([hidden]):not(#setup)' : '.modal:not([hidden])') + ', #title:not([hidden]), #quiz:not([hidden])');
  function ring_() {
    const ring = $('#guideRing'), arrow = $('#guideArrow'), g = el(), s = st.steps[st.i];
    const away = blocked() || rivalsTurn(s);
    g.classList.toggle('gaway', blocked());
    const r = away ? null : targetRect(s);
    if (!r) { ring.hidden = true; arrow.hidden = true; document.body.classList.remove('gspot'); placeCard(null); return; }
    const pad = r.round ? 0 : 6; ring.hidden = false; arrow.hidden = false; document.body.classList.add('gspot');
    ring.classList.toggle('round', !!r.round);
    Object.assign(ring.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
    // the arrow sits above the target pointing down, or below it pointing up when there is no room above
    const cx = r.left + r.width / 2, up = r.top - pad - 72 < 8;
    arrow.classList.toggle('up', up);
    Object.assign(arrow.style, { left: Math.max(4, Math.min(innerWidth - 52, cx - 24)) + 'px', top: (up ? r.top + r.height + pad + 6 : r.top - pad - 70) + 'px' });
    placeCard(r);
  }
  // on a phone the card goes to whichever half of the screen the target is not in
  function placeCard(r) {
    const g = el();
    // over the setup screen the card stands on whichever side leaves its target clear
    if (st.mode === 'council') g.classList.toggle('gright', !!r && r.left + r.width / 2 < innerWidth / 2); else g.classList.remove('gright');
    if (innerWidth > 860) { g.classList.remove('gtop'); return; }
    g.classList.toggle('gtop', !!r && r.top + r.height / 2 > innerHeight * 0.45);
  }
  function show(i) {
    st.i = i; const s = st.steps[i], g = el();
    if (st.mode === 'win') st.endR = S.round; // this step belongs to this round; a later round means the turn has passed
    if (s.ch && s.ch !== st.ch) { st.ch = s.ch; st.cr = S.round; }
    if (s.go) try { s.go(); } catch (e) { console.warn(e); }
    st.fired = false;
    g.querySelector('.gtext').innerHTML = val(s.t);
    const sub = val(s.sub) || ''; g.querySelector('.gsub').innerHTML = sub; g.querySelector('.gsub').hidden = !sub;
    g.querySelector('.gdo').hidden = !s.wait;
    g.querySelector('.kicker').textContent = st.mode === 'learn' ? `Tutorial · turn ${s.ch || 1} of 3` : `How to win · ${st.mode === 'council' ? 'your council' : `round ${S.round} of ${S.maxRounds}`}`;
    const mb = g.querySelector('[data-g="more"]'), mt = s.more || (s.move ? s.skipTxt : ''); mb.hidden = !mt; mb.textContent = mt;
    // count the steps shown so far; the total depends on what the player can afford, so it is left out
    st.shown.add(i);
    g.querySelector('.gdots').innerHTML = st.mode === 'win' ? '' : `<span class="gstep">Step ${[...st.shown].indexOf(i) + 1}${st.mode === 'council' ? ` of ${st.steps.length}` : ''}</span>`;
    const first = st.steps.findIndex(x => x.ch === s.ch);
    const bk = g.querySelector('[data-g="back"]'); bk.disabled = i === 0 || (i === first && st.mode === 'learn') || !!s.wait; bk.hidden = !!s.wait || st.mode === 'win';
    const nb = g.querySelector('[data-g="next"]'), last = !st.steps.slice(i + 1).some((_, k) => usable(i + 1 + k));
    nb.textContent = s.nextTxt || (s.wait ? 'Skip this step' : last && st.mode === 'learn' ? 'Let\'s play' : 'Next');
    nb.classList.toggle('ghost', !!s.wait && !s.press);
    g.querySelector('.gdo').hidden = !s.wait || !!s.press;
    // the card can open a moment after a click, so place the ring now and again after it settles
    ring_(); setTimeout(ring_, 260);
    play(s.a);
  }
  // the heartbeat: keeps the spotlight on a moving board, notices when the player has done the step,
  // and if they end their turn early, jumps to the next turn's lesson
  // after End turn, until your next turn has fully begun (rivals moving, then your own dice roll)
  const rivalsTurn = s => !!(s && S && st.mode !== 'council' && (s.end ? !myTurn() || S.round > st.endR : st.mode === 'win' && !myTurn()));
  function tick() {
    if (!st.open || !S) return;
    if (S.over) return close();
    const s = st.steps[st.i]; if (!s) return;
    if (st.mode === 'council') {
      if ($('#setup').hidden) return close(); // Begin was pressed (begin() carries on with part 2) or the player went back
      if (opt.fid !== st.fid || opt.map !== st.map) return startCouncil(); // they picked another house: advise on that one
      return ring_();
    }
    ring_();
    const g = el(), t = g.querySelector('.gtext');
    if (st.mode === 'win' && !s.end && S.round > st.endR && myTurn() && !blocked()) return next(); // they ended the turn themselves
    const busyT = s.busyT || (st.mode === 'win' ? 'Your rivals are moving. I will look again on your next turn.' : '');
    if (busyT && rivalsTurn(s)) { if (!g.classList.contains('gbusy')) { g.classList.add('gbusy'); t.innerHTML = busyT; g.querySelector('.gdo').hidden = true; } }
    else if (g.classList.contains('gbusy')) { g.classList.remove('gbusy'); t.innerHTML = val(s.t); g.querySelector('.gdo').hidden = !s.wait || !!s.press; }
    if (st.mode === 'learn' && !s.end && st.cr != null && S.round > st.cr && myTurn()) {
      const j = st.steps.findIndex((x, k) => k > st.i && x.ch > s.ch && usable(k));
      if (j >= 0) return show(j); return close();
    }
    if (s.wait && !st.fired && !blocked()) {
      let ok = false; try { ok = s.wait(); } catch (e) { }
      if (ok) { st.fired = true; if (s.done) s.done(); play('nod'); SFX && SFX.play && SFX.play('click'); setTimeout(() => { if (st.open && st.steps[st.i] === s) next(); }, st.mode === 'win' ? 450 : 650); }
    }
  }

  // ---------- open and close ----------
  function seen() { try { return JSON.parse(localStorage.getItem(SEEN_KEY) || '{}') || {}; } catch (e) { return {}; } }
  const hasSeen = () => Object.keys(seen()).length > 0;
  function start(mode) {
    if (!S || !MAPD || !WHO[MAPD.id] || S.hi < 0) return false;
    st.mode = mode || 'learn'; st.map = MAPD.id; st.fid = mode === 'council' ? opt.fid : null; st.win = mode === 'win' ? { turns: 0, round: 0 } : null;
    st.who = WHO[MAPD.id]; st.tgt = -1; st.own0 = owned(); st.arm0 = null; st.ch = null; st.cr = S.round; st.endR = S.round;
    st.steps = mode === 'council' ? councilSteps() : mode === 'win' ? [winStep()] : steps(); st.shown = new Set(); const g = el();
    document.body.classList.toggle('gsetup', mode === 'council'); // lifts the guide above the setup screen
    g.querySelector('.gnav .chk').hidden = st.mode !== 'learn';
    // a faint ornament turns slowly behind each tutor: a girih star for Turkey and Iraq, a lotus for China, Japan and Pakistan, a rose for Britain, Ireland and America
    g.dataset.motif = { tur: 'star', irq: 'star', chn: 'lotus', jpn: 'lotus', pak: 'lotus', gbr: 'rose', irl: 'rose', usa: 'rose' }[MAPD.id] || 'star';
    g.querySelector('.gname').textContent = st.who.name + ' ';
    g.querySelector('.gdates').textContent = `${st.who.of} · ${st.who.dates}`;
    g.querySelector('#guideOff').checked = !CFG.guide;
    g.hidden = false; st.open = true; document.body.classList.add('guiding');
    const sv = seen(); if (st.mode === 'learn') sv[MAPD.id] = 1; try { localStorage.setItem(SEEN_KEY, JSON.stringify(sv)); } catch (e) { }
    if (typeof renderHelp === 'function') try { renderHelp(); } catch (e) { }
    figure(MAPD.id);
    show(0);
    clearInterval(st.hb); st.hb = setInterval(tick, 200);
    setTimeout(() => { const b = g.querySelector('[data-g="next"]'); if (b) b.focus({ preventScroll: true }); }, 40);
    return true;
  }
  // start as soon as it is your turn and nothing else (an opening historical moment, the intro) is on screen
  // the scholar's questions wait while the tutorial runs, so a new player has one thing to read at a time
  let pend = false, pendMode;
  function begin(mode) {
    pend = true; pendMode = mode; // the latest request wins if two are waiting
    if (typeof quiz !== 'undefined' && quiz && typeof closeQuiz === 'function') closeQuiz();
    const go = () => { if (!pend) return; if (typeof busy !== 'undefined' && busy || blocked() || !myTurn()) return setTimeout(go, 500); pend = false; start(pendMode); };
    setTimeout(go, 500);
  }
  // a player's very first campaign opens the tutorial by itself, unless they turned it off
  function auto() {
    if (st.follow) { st.follow = false; return begin('win'); } // they came from the "how to win" council steps
    if (!(CFG.guide && MAPD && !hasSeen() && !ONLINE)) return;
    begin();
  }
  // "how to win" on its own: over the setup screen, or on the campaign in play
  function startCouncil() { if (!COACH.council(opt.map, opt.fid)) return false; if (!MAPD || MAPD.id !== opt.map) preview(); return start('council'); }
  function startWin() { close(); return start('win'); }
  function close() {
    const g = $('#guide'); if (g) { g.hidden = true; g.classList.remove('gbusy', 'gaway', 'gtop'); }
    const ring = $('#guideRing'); if (ring) ring.hidden = true; const ar = $('#guideArrow'); if (ar) ar.hidden = true;
    clearInterval(st.hb); st.hb = 0; pend = false;
    st.open = false; document.body.classList.remove('guiding', 'gspot', 'gsetup'); if (st.three) st.three.stop();
  }
  // ---------- the 3D figure ----------
  function portrait() {
    const g = el(), box = g.querySelector('.gport'), a = typeof portraitFor === 'function' ? portraitFor(st.who.name, 'card') : null;
    box.innerHTML = a ? artImg(a, { cls: 'face', eager: true }) : `<span class="gmono">${esc(st.who.name.replace(/^The /, '')[0])}</span>`;
    box.hidden = false; g.querySelector('canvas').hidden = true;
  }
  function figure(mid) {
    const g = el(), cv = g.querySelector('canvas'), w = WHO[mid];
    g.querySelector('.gport').hidden = true; cv.hidden = false;
    if (!window.THREE || !THREE.GLTFLoader || !window.MeshoptDecoder || typeof DecompressionStream === 'undefined') { st.failed = 'no loader'; return portrait(); }
    if (!st.three) { try { st.three = viewer(cv); } catch (e) { st.failed = 'webgl'; return portrait(); } }
    st.three.run();
    if (st.loaded === w.id) return;
    // a different country's guide: hide the old figure until the new one is ready
    const ld = g.querySelector('.gload'); ld.hidden = false; cv.style.visibility = 'hidden'; st.loaded = null; st.want = w.id;
    st.three.load(FILES[w.id]).then(() => { if (st.want !== w.id) return; st.loaded = w.id; st.failed = null; ld.hidden = true; cv.style.visibility = ''; if (st.open) play(st.steps[st.i].a); })
      .catch(e => { if (st.want !== w.id) return; console.warn('Guide model could not load; showing the portrait.', e); st.failed = String(e && e.message || e); ld.hidden = true; cv.style.visibility = ''; portrait(); });
  }
  function play(a) { if (st.three && st.loaded) st.three.act(a); }

  // ---------- calm teaching moves ----------
  // Every guide shares Meshy's library clips. Its "Idle" (action 0) is a lookout's alert stance: the hips and head
  // swing round about 110 degrees to look behind, which read as a fighter between lines. So at load time, from the
  // model's own clips (no new files, no Meshy credits):
  //   idle  a still teacher's stance from the first frame of the open-handed talk, breathing, with a slow small glance
  //   nod   two gentle nods, played when the player has done what was asked
  //   cheer keeps the raised hand, but most of its body twist is taken out
  // Turns are given in screen terms (x nods forward, y turns, z tilts) and converted into each bone's own frame.
  const CALM_BODY = /^(Hips|Spine\d*|neck|Neck|Head)$/;
  function calmClips(T, root, clips) {
    const by = n => clips.find(c => c.name === n), base = by('talk') || by('point');
    if (!base) return clips;
    const PB = T.PropertyBinding, parse = t => PB.parseTrackName(t.name);
    // the rest stance: every track's first value, and each bone's parent rotation in that stance
    const mx = new T.AnimationMixer(root), ac = mx.clipAction(base); ac.play(); mx.setTime(0);
    const ry = root.rotation.y; root.rotation.y = 0; root.updateMatrixWorld(true);
    const rest = base.tracks.map(t => { const p = parse(t), v = t.createInterpolant().evaluate(t.times[0]).slice(), o = root.getObjectByName(p.nodeName);
      return { name: t.name, node: p.nodeName, prop: p.propertyName, v, par: o && o.parent ? o.parent.getWorldQuaternion(new T.Quaternion()) : new T.Quaternion() }; });
    ac.stop(); mx.uncacheRoot(root); root.rotation.y = ry; root.updateMatrixWorld(true);
    const q = new T.Quaternion(), r = new T.Quaternion(), e = new T.Euler(), pi = new T.Quaternion();
    // a clip from the rest stance, with small screen-space turns per bone over time
    function make(name, dur, n, turn) {
      const times = Float32Array.from({ length: n }, (_, i) => dur * i / (n - 1)), tracks = [];
      for (const b of rest) {
        if (b.prop !== 'quaternion' || !turn(b.node, 0)) { tracks.push(b.prop === 'quaternion' ? new T.QuaternionKeyframeTrack(b.name, [0, dur], [...b.v, ...b.v]) : new T.VectorKeyframeTrack(b.name, [0, dur], [...b.v, ...b.v])); continue; }
        const vals = new Float32Array(n * 4); pi.copy(b.par).invert();
        for (let i = 0; i < n; i++) {
          const [x, y, z] = turn(b.node, times[i]); r.setFromEuler(e.set(x, y, z, 'YXZ'));
          q.copy(pi).multiply(r).multiply(b.par).multiply(new T.Quaternion().fromArray(b.v)).normalize(); q.toArray(vals, i * 4);
        }
        tracks.push(new T.QuaternionKeyframeTrack(b.name, times, vals));
      }
      return new T.AnimationClip(name, dur, tracks);
    }
    const W = Math.PI * 2, s = Math.sin;
    const idle = make('idle', 6, 61, (b, t) => {
      if (b === 'Spine' || b === 'Spine01') return [0.012 * s(W * t / 3), 0, 0];
      if (b === 'Head') return [0.02 * s(W * t / 3 + 0.6), 0.07 * s(W * t / 6), 0.025 * s(W * t / 6 + 1.1)];
      if (b === 'Hips') return [0, 0.015 * s(W * t / 6 + 0.4), 0.01 * s(W * t / 6)];
      return null;
    });
    const nod = make('nod', 1.3, 27, (b, t) => {
      const k = Math.pow(s(Math.PI * t / 0.65), 2);
      if (b === 'Head') return [0.16 * k, 0, 0];
      if (b === 'neck' || b === 'Neck') return [0.09 * k, 0, 0];
      if (b === 'Spine') return [0.03 * k, 0, 0];
      return null;
    });
    // the cheer's body: three tenths of its own movement, the rest held at the rest stance
    const ch = by('cheer');
    if (ch) for (const t of ch.tracks) {
      const p = parse(t); if (p.propertyName !== 'quaternion' || !CALM_BODY.test(p.nodeName)) continue;
      const b = rest.find(x => x.name === t.name); if (!b) continue;
      const r0 = new T.Quaternion().fromArray(b.v);
      for (let i = 0; i < t.values.length; i += 4) { q.fromArray(t.values, i); r.copy(r0).slerp(q, 0.3); r.toArray(t.values, i); }
    }
    return [...clips.filter(c => c.name !== 'idle' && c.name !== 'nod'), idle, nod];
  }

  // one small renderer of its own, drawn only while the tour is open
  function viewer(cv) {
    const T = THREE, W = 200, H = 280;
    const rd = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'low-power' });
    rd.setPixelRatio(Math.min(2, devicePixelRatio || 1)); rd.setSize(W, H, false); rd.outputEncoding = T.sRGBEncoding;
    const sc = new T.Scene(), cam = new T.PerspectiveCamera(26, W / H, 0.05, 50);
    sc.add(new T.HemisphereLight(0xfff4e0, 0x3a3020, 1.05));
    const key = new T.DirectionalLight(0xffe7c4, 1.25); key.position.set(1.6, 2.6, 2.4); sc.add(key);
    const rim = new T.DirectionalLight(0x9fc8ff, 0.7); rim.position.set(-2, 1.8, -1.6); sc.add(rim);
    const loader = new T.GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
    const clock = new T.Clock();
    let root = null, mixer = null, acts = {}, cur = null, raf = 0, back = 0, seq = 0;
    async function load(url) {
      const my = ++seq;
      const r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status);
      // a web server may already have unzipped it (Content-Encoding: gzip), so only unzip what still starts with gzip's magic bytes
      let buf = await r.arrayBuffer(); const u8 = new Uint8Array(buf, 0, 2);
      if (u8[0] === 0x1f && u8[1] === 0x8b) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      const gl = await new Promise((ok, no) => loader.parse(buf, '', ok, no));
      if (my !== seq) return; // a newer guide was asked for meanwhile
      if (root) { sc.remove(root); root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); }
      root = gl.scene;
      root.traverse(o => { if (o.isMesh) { o.frustumCulled = false; const m = o.material; if (m) { m.metalness = 0; m.roughness = 0.78; m.side = T.FrontSide; } } });
      // stand the figure on the floor and frame it whole, a little turned towards the speech bubble
      // a skinned figure is drawn where its bones are, so measure the bones (the mesh box is in the armature's units)
      const bones = () => { root.updateMatrixWorld(true); const b = new T.Box3(), v = new T.Vector3(); root.traverse(o => { if (o.isBone) b.expandByPoint(o.getWorldPosition(v)); }); return b; };
      let bb = bones(); const h = (bb.max.y - bb.min.y) * 1.1;
      if (h > 0.01 && (h < 1.2 || h > 2.4)) { root.scale.multiplyScalar(1.7 / h); bb = bones(); }
      const hip = root.getObjectByName('Hips'), c = hip ? hip.getWorldPosition(new T.Vector3()) : bb.getCenter(new T.Vector3());
      root.position.x -= c.x; root.position.z -= c.z; root.position.y -= Math.min(0, bb.min.y);
      const clips = calmClips(T, root, gl.animations);
      root.rotation.y = 0.35; sc.add(root);
      cam.position.set(0, 1.0, 4.5); cam.lookAt(0, 0.84, 0);
      mixer = new T.AnimationMixer(root); acts = {};
      for (const clip of clips) acts[clip.name] = mixer.clipAction(clip);
      mixer.addEventListener('finished', () => fade('idle'));
      cur = null; fade('idle');
    }
    // a nod is short and is let finish, so the next move waits for it
    let nodEnd = 0, after = 0;
    function fade(name) {
      const n = acts[name] ? name : 'idle', a = acts[n]; if (!a) return;
      clearTimeout(after); const wait = nodEnd - performance.now();
      if (n !== 'nod' && wait > 0) { after = setTimeout(() => fade(name), wait); return; }
      if (n === 'nod') nodEnd = performance.now() + a.getClip().duration * 1000 / (reduce ? 0.6 : 1);
      const once = n === 'bow' || n === 'cheer' || n === 'point' || n === 'nod';
      a.reset(); a.setLoop(once ? T.LoopOnce : T.LoopRepeat, once ? 1 : Infinity); a.clampWhenFinished = once;
      if (cur && cur !== a) { a.crossFadeFrom(cur, 0.35, false); }
      a.play(); cur = a;
      clearTimeout(back); if (n === 'talk') back = setTimeout(() => fade('idle'), 4200);
    }
    function frame() {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, clock.getDelta());
      if (mixer) mixer.update(reduce ? dt * 0.6 : dt);
      rd.render(sc, cam);
    }
    return {
      load, act: n => fade(n),
      run() { if (!raf) { clock.getDelta(); frame(); } },
      stop() { cancelAnimationFrame(raf); raf = 0; clearTimeout(back); clearTimeout(after); nodEnd = 0; },
      draw: () => rd.render(sc, cam),
      info: () => ({ lost: rd.getContext().isContextLost(), raf: !!raf, loaded: !!root, clips: Object.keys(acts), calls: rd.info.render.calls, tris: rd.info.render.triangles }),
    };
  }

  return { start, begin, auto, close, council: startCouncil, win: () => begin('win'), drop: () => { st.follow = false; }, active: () => st.open || pend, seen: hasSeen, WHO, FILES, _draw: () => st.three && st.three.draw(), _act: n => play(n), state: () => ({ mode: st.mode, open: st.open, step: st.i, at: st.open && st.steps[st.i] && st.steps[st.i].at ? (r => r ? 'shown' : 'missing')(targetRect(st.steps[st.i])) : null, wait: !!(st.open && st.steps[st.i] && st.steps[st.i].wait), text: st.open && st.steps[st.i] ? val(st.steps[st.i].t) : '', steps: st.steps.length, guide: st.who && st.who.id, loaded: st.loaded, failed: st.failed, view: st.three ? st.three.info() : null }) };
})();
