// ui.js: the full-screen strategy interface. Built on the original UI code: every action still goes through
// act() and the rules in engine.js, with the same checks. What is new is the layout (map edge to edge,
// a top resource bar, a command rail and drawer, a contextual inspector, a turn control, minimap and labels),
// the menu and campaign art, feedback for game events, and settings.

// ---------- UI state ----------
const cv = $('#map'), ctx = cv.getContext('2d');
const bc = document.createElement('canvas');
let bx, img, OTH, CO, ED, SC_;
// The game was called Anatolia 81 before it became Vassalia; its Turkey campaign now goes by Turkey 81, like the others (China 34, Japan 47)
if (MAPS.tur && MAPS.tur.title === 'Anatolia 81') MAPS.tur.title = 'Turkey 81';
const SAVE = 'anatolia81.v1'; // the original save slot: saves move freely between the original and this build
let rtab = 'pro', breakArm = -1, swapF = { to: -1, gn: 1, gr: 'F', wn: 1, wr: 'G' }, Sc = 4, Cpx = 4, zoom = 1, showNames = false, showNums = false, fast = false, busy = false, hoverP = -1, botFlash = -1, flash = null, trGive = 'F', trGet = 'M', toastT = 0;
const ZL = [1, 1.5, 2, 3];
// a first game is short (12 rounds) on a small map (Iraq), with only the core rules: settle, build, fight
const FIRST_MAP = MAPS.irq ? 'irq' : 'tur';
// Gemini's landscape covers, one per map, hung on the setup screen as framed paintings so their softer style reads as a gallery piece
const COVERS = { tur: 'assets/covers/tur.webp', irq: 'assets/covers/irq.webp', chn: 'assets/covers/chn.webp', jpn: 'assets/covers/jpn.webp', usa: 'assets/covers/usa.webp', gbr: 'assets/covers/gbr.webp', irl: 'assets/covers/irl.webp', pak: 'assets/covers/pak.webp' };
const COVER_ALT = {
  tur: 'An oil landscape of Anatolia: a hill town above a river with a stone bridge, olive groves and a shepherd with sheep under golden clouds.',
  irq: 'An oil landscape of ancient Mesopotamia: a stepped ziggurat and mud-brick city on a wide river, with palms, reed boats and fields.',
  chn: 'An oil landscape of China: a river town with a pagoda and arched bridges below misty peaks, rice terraces and a sampan.',
  jpn: 'An oil landscape of Japan: a castle on a wooded hill above a village, rice terraces and a footbridge, with travellers on a mountain path.',
  usa: 'An oil landscape of early America: a frontier village with a white church by a river in autumn, a wagon on a dirt road and farm fields.',
  gbr: 'An oil landscape of Britain: a village with a church spire and stone bridge in green hills, haystacks and a shepherd with sheep.',
  irl: 'An oil landscape of Ireland: a round tower above a village and stone bridge in green valleys, with stone walls and cattle.',
  pak: 'An oil landscape of the Indus: a red-walled Mughal fort with domes on a river, fields and camels on the road, mountains beyond.'
};
const opt = { map: FIRST_MAP, fid: FIRST_MAP + '0', treas: 'smith', marsh: 'alex', chan: 'locke', rounds: 12, diff: 'normal', rules: { unrest: true, research: true, diplo: true, events: true, cunning: true, crises: true } };
// the learning path: each finished campaign switches on one more rule, in this order. Players from before the path
// existed (they have a map or rules saved) start at the end of it, with every rule as they left it.
const LADDER = [['events', 'Events on a 7', 'a roll of 7 brings a random event, good or bad'], ['unrest', 'Unrest and revolts', 'newly taken land stays restless for a few turns and can revolt'], ['research', 'Research trees', 'Innovation and Influence buy lasting upgrades'], ['diplo', 'Diplomacy', 'pacts and trade deals with your rivals'], ['crises', 'Historical moments', 'real events from the map’s history ask you to choose, story cards turn up on a 7, and rival houses draw on a wider council']];
const LKEY = 'vassalia.level';
let level = LADDER.length;
try {
  const v = localStorage.getItem(LKEY);
  if (v !== null) level = Math.max(0, Math.min(LADDER.length, parseInt(v, 10) || 0));
  else { level = localStorage.getItem('anatolia81.map') || localStorage.getItem('anatolia81.rules') || localStorage.getItem(SAVE) ? LADDER.length : 0; localStorage.setItem(LKEY, String(level)); }
} catch (e) { }
LADDER.forEach(([k], i) => { opt.rules[k] = i < level; });
try { const r = JSON.parse(localStorage.getItem('anatolia81.rules') || 'null'); if (r) for (const k of RULES) if (typeof r[k] === 'boolean') opt.rules[k] = r[k]; } catch (e) { }
try { const m = localStorage.getItem('anatolia81.map'); if (m && MAPS[m]) { opt.map = m; opt.fid = m + '0'; } } catch (e) { }
// a finished campaign moves you one step along the path: the next rule is switched on for your next game
function stepLadder() {
  if (ONLINE || level >= LADDER.length) return null;
  const [k, name, what] = LADDER[level]; level++;
  opt.rules[k] = true;
  try { localStorage.setItem(LKEY, String(level)); localStorage.setItem('anatolia81.rules', JSON.stringify(opt.rules)); } catch (e) { }
  return { name, what };
}
try { fast = localStorage.getItem('anatolia81.fast') === '1'; } catch (e) { }
applyMotion();
// the original card art, recoloured to the new palette (jade, Aegean night, burgundy)
Object.assign(SEATART.treas, { c: '#d9b86a', bg: ['#0f3b2e', '#07201a'] });
Object.assign(SEATART.ch, { c: '#9fc3e6', bg: ['#1b3050', '#0b1626'] });
Object.assign(SEATART.marsh, { c: '#e7a07a', bg: ['#5a1c1c', '#1c0808'] });

// static per-cell edge info, rebuilt for each map (unchanged)
function buildStatic() {
  bc.width = W; bc.height = H; bx = bc.getContext('2d'); img = bx.createImageData(W, H);
  OTH = new Int16Array(W * H); CO = new Uint8Array(W * H); ED = new Uint8Array(W * H); SC_ = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y * W + x, v = G[k];
    const n4 = [x + 1 < W ? G[k + 1] : 0, y + 1 < H ? G[k + W] : 0, x > 0 ? G[k - 1] : 0, y > 0 ? G[k - W] : 0];
    if (v > 0) {
      if (n4[0] > 0 && n4[0] !== v) OTH[k] = n4[0]; else if (n4[1] > 0 && n4[1] !== v) OTH[k] = n4[1];
      if (n4.some(n => n <= 0)) CO[k] = 1;
      if (n4.some(n => n !== v)) ED[k] = 1;
    } else if (v === 0 && n4.some(n => n > 0)) SC_[k] = 1;
  }
  const tints = ['#d8c69a', '#cdb98a', '#e0c28c', '#e7d097', '#bcc38e', '#cbb7a0', '#e6bb88', '#c6c08f', '#dcb994', '#d3c9a6', '#c2b58c', '#e3c9a0', '#bfb99a', '#d9bd80', '#c8c39f'];
  RC = {}; Object.keys(REG).forEach((k, i) => RC[k] = hex(tints[i % tints.length]));
}
function setMap(id) {
  loadMap(id); buildStatic();
  $('#brand').textContent = MAPD.title; document.title = 'Vassalia · ' + MAPD.title;
  find.innerHTML = `<option value="">Find a ${MAPD.unit}…</option>` + P.map((p, i) => [p.n, i]).sort((a, b) => a[0].localeCompare(b[0])).map(([n, i]) => `<option value="${i}">${esc(n)}</option>`).join('');
  find.setAttribute('aria-label', `Find a ${MAPD.unit}`);
  cv.setAttribute('aria-label', `Flat atlas of ${MAPD.name}'s ${NP} ${MAPD.units}. Use Find to choose one.`);
  const th = themeOf(id); document.documentElement.style.setProperty('--camp', th.accent); document.documentElement.dataset.campaign = id; applyMotifs(id);
  renderHelp(); LBL.build(); MINI.reset();
}
// guide.js loads after this file, so ask it only once it exists
const tutSeen = () => typeof GUIDE !== 'undefined' && GUIDE.seen();
function renderHelp() {
  $('#helpHero').innerHTML = pageHero('How to play', '40% 55%', 'help');
  const u = esc(MAPD.unit), us = esc(MAPD.units), Us = us[0].toUpperCase() + us.slice(1), keys = KEYC.map(k => esc(P[k].n));
  const rounds = S && S.maxRounds ? S.maxRounds : opt.rounds;
  const ic = (k, s = 20) => icon(k, s);
  const base = { claim: { F: 2, M: 1 }, army: { F: 1, M: 1, G: 1 }, market: { M: 2, G: 2 } };
  const seen = tutSeen();
  const sec = (title, body) => `<section class="hsec"><h3 class="orn">${title}</h3>${body}</section>`;
  const more = (title, body) => `<details class="hmore"><summary>${title}</summary><div>${body}</div></details>`;
  $('#helpBody').innerHTML = `
  <div class="htut">
    <p><b>New to Vassalia?</b> The tutorial teaches you on the real map over your first three turns. It shows you exactly what to tap, one step at a time.</p>
    <button data-act="tutor" id="tutorBtn">${seen ? 'Replay the tutorial' : 'Play the tutorial'}</button>
  </div>
  ${sec('The goal', `<p class="hlead">You lead one house in ${esc(MAPD.name)}. Grow out from your capital, take more ${us} than your rivals, and have the <b>highest score</b> when round ${rounds} ends.</p>
    <p class="mut small">You also win at once if you hold every capital on the map, once each one has settled.</p>`)}
  ${sec('Your turn, in four steps', `<ol class="hsteps">
    <li><b>The dice roll.</b> It happens by itself. Every ${u} showing the rolled number pays its owner.</li>
    <li><b>You collect.</b> Your capital also pays you 1 Food, 1 Materials and 1 Gold.</li>
    <li><b>You spend.</b> Tap a ${u} on the map. Its card has buttons: Settle, Raise army, Build market, Attack, Move.</li>
    <li><b>You end your turn.</b> Press End turn (or E). Your rivals move, then it's you again.</li></ol>`)}
  ${sec('Your goods', `<ul class="hgoods">
    <li>${ic('F')}<span><b>Food</b> to settle land and feed armies.</span></li>
    <li>${ic('M')}<span><b>Materials</b> for land, armies and markets.</span></li>
    <li>${ic('G')}<span><b>Gold</b> for armies and markets.</span></li>
    ${R('research') ? `<li>${ic('IN')}<span><b>Innovation</b> and ${ic('IF', 18)} <b>Influence</b> pay for research. They build up by themselves.</span></li>` : ''}
    <li>${ic('SC')}<span><b>Score</b> decides who wins.</span></li></ul>
    <p class="mut small">Goods left sitting in your store win you nothing, so spend them.</p>`)}
  ${sec('What you can do', `<table class="hcosts"><tbody>
    <tr><th>Settle</th><td>Claim an empty ${u} next to your land. It is marked with a <b class="g-green">green</b> ribbon on the 3D board, or white stripes on the flat map.</td><td class="c">${cost(base.claim)}</td></tr>
    <tr><th>Raise army</th><td>Add an army to one of your ${us}.</td><td class="c">${cost(base.army)}</td></tr>
    <tr><th>Build market</th><td>That ${u} pays one extra good every time its number rolls.</td><td class="c">${cost(base.market)}</td></tr>
    <tr><th>Attack</th><td>Take a rival's ${u} next to yours. Tap your own ${u} first: land you can attack then shows <b class="g-red">red</b>.</td><td class="c mut">free</td></tr>
    <tr><th>Move</th><td>March armies between your own ${us}.</td><td class="c mut">free</td></tr>
    </tbody></table><p class="mut small">Your council can make some of these cheaper. The card always shows your real price.</p>`)}
  ${sec('The dice', `<ul class="hlist">
    <li>Every ${u} has a <b>dice number</b> from 2 to 12.</li>
    <li><b>6 and 8</b> roll most often. <b>2 and 12</b> hardly ever. Land on 6 or 8 pays best.</li>
    <li>Key ${us} (${keys.join(', ')}) pay double.</li>
    ${R('events') ? `<li>A <b>7</b> pays nobody. It brings an event instead, good or bad.</li>` : '<li>A 7 pays nobody.</li>'}</ul>`)}
  ${sec('Fighting', `<ul class="hlist">
    <li>Armies attack a rival's ${u} next to one of yours.</li>
    <li><b>One army always stays home</b>, so you need at least 2 armies in a ${u} to attack from it.</li>
    <li>A battle is a dice duel. The lower roll loses an army. The defender wins a tie.</li>
    <li>${esc(MAPD.hl[0].toUpperCase() + MAPD.hl.slice(1))} give defenders +1.${SEA.length ? ' Dotted lines across the sea count as borders.' : ''}</li>
    ${R('unrest') ? `<li>Land you conquer pays nothing for 3 turns. With only 1 army in it, it may revolt on a 7.</li>` : ''}</ul>`)}
  ${sec('Scoring', `<ul class="hlist">
    <li>+1 for each ${u} and each market.</li>
    <li>+2 for each capital, +3 for each key ${u}.</li>
    <li>+3 for owning a whole region (${Object.values(REG).map(esc).join(', ')}).</li>
    ${R('research') ? '<li>+1 for each research step, +3 for each finished tree.</li>' : ''}</ul>`)}
  ${sec('Tips for your first game', `<ul class="hlist">
    <li>Settle as much empty land as you can early on, while it's free.</li>
    <li>Pick land showing 6 or 8 when you have the choice.</li>
    <li>Keep at least 2 armies in your capital.</li>
    <li>Build markets on your best-paying land.</li></ul>`)}
  ${sec('Extra rules', `<p class="mut small">You can switch each of these off when you start a new campaign.</p>
    ${R('research') ? more('Research', `<p>Each turn you earn Innovation (from markets and key ${us}) and Influence (from settled land and capitals). Spend them in the Research panel on the Progress and Ideas trees. Banking unlocks loans, and Insurance protects you from disasters and raiders.</p>`) : ''}
    ${R('diplo') ? more('Diplomacy', `<p>Offer other houses a non-aggression pact (nobody attacks either way) or a trade pact (Gold each turn and the 2-for-1 bank rate). Pacts last ${PACT_LEN} rounds. Breaking one makes every house distrust you for a while. You can also swap goods with other houses.</p>`) : ''}
    ${R('cunning') ? more('Cunning rivals', '<p>Computer houses remember who attacked them. If one house pulls far ahead, the others gang up on it. A rival may break a pact, but you will see it massing troops on your border a turn before. On Relaxed they never gang up on you or betray you.</p>') : ''}
    ${R('events') ? more('Events on a 7', `<p>A 7 brings an event: ${esc(EV.dis[0].replace(/ (in|strikes|floods|batters)$/, '')).toLowerCase()}, raiders who take half from anyone holding more than 10 goods, a good harvest, or a trade boom.</p>`) : ''}
    ${R('events') && R('crises') ? more('Historical moments', `<p>Now and then a 7 brings a moment from the history of ${esc(MAPD.name)} instead, such as a plague, a flood or an army at the gates. The house that rolled chooses how to answer, and every answer has a price.</p>`) : ''}
    ${R('unrest') ? more('Unrest and revolts', `<p>Conquered ${us} are unsettled for 3 turns: they pay nothing, and if only 1 army holds one when a 7 is rolled, it may revolt and go free. ${Us} you settle peacefully are loyal from the start. Your Chancellor can change these rules.</p>`) : ''}`)}`;
  $('#helpTail').innerHTML = sec('Controls', `<ul class="hlist">
    <li><b>Map:</b> drag to move, scroll or pinch to zoom, right-drag to turn. Tap or click a ${u} to see its card.</li>
    <li><b>Keys:</b> E ends your turn, Escape closes a panel, 1 to 7 open the side panels, P shows political colours.</li>
    <li>Your game saves itself in this browser.</li></ul>`);
}
const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t | 0, a[1] + (b[1] - a[1]) * t | 0, a[2] + (b[2] - a[2]) * t | 0];
// the flat atlas palette: ink, parchment and Aegean blue
const BLK = [32, 25, 16], WHT = [255, 250, 236];
const SEAC = [33, 70, 101], SEA2 = [44, 88, 122], SHL = [66, 122, 136], FOR = [126, 120, 106], FOR2 = [116, 110, 97];
let RC = {};
const HATCH = [WHT, [214, 69, 47], [79, 179, 217]];

// easy games (js/easy.js) mark S.easy: core rules, gentle rivals, few words, and a Watch mode
const easyOn = () => !!(S && S.easy);
function myTurn() { return S && !S.over && !busy && S.turn === S.hi && !crisisPending(S.hi); }
function hatchMap() {
  const h = new Int8Array(NP).fill(-1);
  if (!myTurn()) return h;
  for (let p = 0; p < NP; p++) if (S.pv[p].o === -1 && adjOwned(S.hi, p)) h[p] = 0;
  const s = S.sel;
  if (s >= 0 && S.pv[s].o === S.hi) for (const q of P[s].adj) { const o = S.pv[q].o; if (o >= 0 && o !== S.hi && !relOf(S.hi, o)) h[q] = 1; else if (o === S.hi) h[q] = 2; }
  return h;
}
function paint() {
  if (!S) return;
  if (V3.on) { try { return V3.sync(); } catch (e) { console.error(e); set3d(false); toast('The 3D board hit a problem, so the flat atlas is showing.'); } }
  const d = img.data, now = Date.now(), blink = reduce ? true : ((now / 380 | 0) % 2 === 0);
  const fl = flash && now < flash.until ? flash.t : -1;
  const kc = showKnow ? KCOL.map(hex) : null;
  const fc = S.pv.map((v, i) => kc ? kc[schBox(i)] : v.o >= 0 ? hex(S.f[v.o].col) : RC[P[i].r]);
  const hm = hatchMap(), sel = S.sel;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y * W + x, v = G[k]; let c;
    if (v === 0) c = SC_[k] ? SHL : (y % 5 === 2 && (x + (y / 5 | 0) * 7) % 11 < 3) ? SEA2 : SEAC;
    else if (v < 0) c = (x * 7 + y * 13) % 11 === 0 ? FOR2 : FOR;
    else {
      const p = v - 1, pv = S.pv[p]; c = fc[p];
      if (pv.o < 0 && (x * 5 + y * 3) % 9 === 0) c = mix(c, BLK, 0.07);
      if (hm[p] >= 0 && (x + y) % 4 === 0) c = mix(c, HATCH[hm[p]], hm[p] === 0 ? 0.5 : 0.6);
      if (fl > 0 && pv.num === fl && pv.o >= 0 && blink) c = mix(c, WHT, 0.55);
      if (p === botFlash && blink) c = mix(c, WHT, 0.45);
      if (p === quizP) c = blink ? [199, 125, 255] : mix(c, [199, 125, 255], 0.5);
      if (pv.un > 0 && !kc && (x + y) % 2 === 0) c = mix(c, BLK, 0.28);
      if (p === sel && blink && (x + y) % 2 === 0) c = mix(c, WHT, 0.3);
      const o = OTH[k];
      if (o) c = mix(c, BLK, pv.o >= 0 && S.pv[o - 1].o === pv.o ? 0.2 : 0.52);
      else if (CO[k]) c = mix(c, BLK, 0.3);
      if (ED[k] && (p === sel || p === hoverP)) c = p === sel ? [255, 215, 115] : mix(c, WHT, 0.6);
    }
    const j = k * 4; d[j] = c[0]; d[j + 1] = c[1]; d[j + 2] = c[2]; d[j + 3] = 255;
  }
  bx.putImageData(img, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(bc, 0, 0, W * Sc, H * Sc);
  drawMarkers();
  LBL.content(); LBL.place(proj2d, zoom * 1.25); MINI.view();
}
const DG = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111'];
function digits(x, y, s, u, col) { ctx.fillStyle = col; let cx = x; for (const ch of s) { const g = DG[+ch]; for (let i = 0; i < 15; i++) if (g[i] === '1') ctx.fillRect(cx + (i % 3) * u, y + (i / 3 | 0) * u, u, u); cx += 4 * u; } }
function sprite(x, y, rows, u, col) { ctx.fillStyle = col; rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '1') ctx.fillRect(x + i * u, y + j * u, u, u); }); }
function token(cx, cy, n, u) {
  const s = String(n), w = s.length * 4 * u + u, h = 7 * u, x = Math.round(cx - w / 2), y = Math.round(cy - h / 2);
  ctx.fillStyle = '#5a4523'; ctx.fillRect(x - u, y, w + 2 * u, h); ctx.fillRect(x, y - u, w, h + 2 * u);
  ctx.fillStyle = '#f5e7c8'; ctx.fillRect(x, y + u, w, h - 2 * u); ctx.fillRect(x + u, y, w - 2 * u, h);
  digits(x + u, y + u, s, u, n === 6 || n === 8 ? '#8f1f1f' : '#2a2418');
  return [x, y, w, h];
}
function drawMarkers() {
  const u = Math.max(2, Math.round(Sc * 0.55)), b = Math.max(1, Math.round(u / 2)), ub = Math.max(1, Math.round(u * 0.8));
  if (SEA.length) {
    ctx.save(); ctx.strokeStyle = 'rgba(245,231,200,.8)'; ctx.lineWidth = Math.max(1, u * 0.6); ctx.setLineDash([u * 1.2, u * 1.2]);
    for (const [a, c] of SEA) { ctx.beginPath(); ctx.moveTo((P[a].lx + 0.5) * Sc, (P[a].ly + 0.5) * Sc); ctx.lineTo((P[c].lx + 0.5) * Sc, (P[c].ly + 0.5) * Sc); ctx.stroke(); }
    ctx.restore();
  }
  for (let i = 0; i < NP; i++) {
    const v = S.pv[i], cx = (P[i].lx + 0.5) * Sc, cy = (P[i].ly + 0.5) * Sc;
    if (v.o < 0) { token(cx, cy, v.num, u); continue; }
    const f = S.f[v.o], s = String(v.a), w = s.length * 4 * u + u, h = 7 * u, x = Math.round(cx - w / 2), y = Math.round(cy - h / 2);
    ctx.fillStyle = '#20190f'; ctx.fillRect(x - b * 2, y - b * 2, w + b * 4, h + b * 4);
    ctx.fillStyle = f.col; ctx.fillRect(x - b, y - b, w + b * 2, h + b * 2);
    ctx.fillStyle = f.dk; ctx.fillRect(x, y, w, h);
    digits(x + u, y + u, s, u, '#ffffff');
    if (isCap(i)) { const cw = 5 * ub, chh = 3 * ub, xx = Math.round(cx - cw / 2), yy = y - b * 2 - chh - ub; ctx.fillStyle = '#20190f'; ctx.fillRect(xx - ub, yy - ub, cw + 2 * ub, chh + 2 * ub); sprite(xx, yy, ['1.1.1', '11111', '11111'], ub, '#e9c46a'); }
    if (v.un > 0) { const xx = x - b * 2 - 5 * ub, yy = y - ub; ctx.fillStyle = '#20190f'; ctx.fillRect(xx - ub, yy - ub, 6 * ub, 7 * ub); sprite(xx, yy, ['..1..', '.11..', '.111.', '11111', '11111'], ub, '#ff7a2e'); sprite(xx, yy + 3 * ub, ['.111.', '..1..'], ub, '#ffd35c'); }
    if (v.mk) { const xx = x + w + b * 2 + ub, yy = y; ctx.fillStyle = '#20190f'; ctx.fillRect(xx - ub, yy - ub, 6 * ub, 5 * ub); sprite(xx, yy, ['.11.', '1111', '1..1'], ub, '#e9c46a'); }
    if (showNums) token(cx, y + h + b * 2 + 4 * u, v.num, Math.max(1, u - 1));
  }
}
// 2D: canvas position of a territory, relative to the map frame (for labels)
function proj2d(i) {
  const r = cv.getBoundingClientRect(), wr = $('#mapwrap').getBoundingClientRect();
  const x = r.left - wr.left + (P[i].lx + 0.5) / W * r.width, y = r.top - wr.top + (P[i].ly + 0.5) / H * r.height + r.height / H * 2.2;
  return x < -50 || y < -50 || x > wr.width + 50 || y > wr.height + 50 ? null : [x, y, 0];
}
function resize() {
  if (V3.on) { V3.resize(); return; }
  // fill the space the frame leaves free (inside .mapscroll's padding), at any scale: the canvas is drawn at the next whole
  // number of device pixels per cell and the browser shrinks it a little, still pixelated (rounding the scale down
  // instead left a tall map such as the UK's at half the screen)
  const ms = $('.mapscroll'), cs = getComputedStyle(ms), dpr = devicePixelRatio || 1;
  const aw = ms.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), ah = ms.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  Cpx = Math.max(1 / dpr, Math.min(aw / W, ah / H) * zoom);
  Sc = Math.max(1, Math.ceil(Cpx * dpr - 0.05));
  cv.width = W * Sc; cv.height = H * Sc; cv.style.width = (W * Cpx) + 'px'; cv.style.height = (H * Cpx) + 'px';
  $('#zLbl').textContent = ZL[ZL.indexOf(zoom)] + '×';
  paint();
}
function cellAt(e) {
  const r = cv.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * W), y = Math.floor((e.clientY - r.top) / r.height * H);
  if (x < 0 || y < 0 || x >= W || y >= H) return -1; const v = G[y * W + x]; return v > 0 ? v - 1 : -1;
}

// ---------- icons (vector, shared by the HUD, panels and costs) ----------
const RICON = {
  F: '<path d="M12 21V9" stroke="#8a6418" stroke-width="1.6"/><g fill="#e9c46a" stroke="#8a6418" stroke-width=".8"><ellipse cx="9.4" cy="8" rx="1.7" ry="3" transform="rotate(-25 9.4 8)"/><ellipse cx="14.6" cy="8" rx="1.7" ry="3" transform="rotate(25 14.6 8)"/><ellipse cx="9.4" cy="12.6" rx="1.7" ry="3" transform="rotate(-25 9.4 12.6)"/><ellipse cx="14.6" cy="12.6" rx="1.7" ry="3" transform="rotate(25 14.6 12.6)"/><ellipse cx="12" cy="4.6" rx="1.6" ry="2.8"/></g><path d="M7 21c2-2 8-2 10 0" stroke="#8a6418" stroke-width="1.4" fill="none"/>',
  M: '<g stroke="#4f4a42" stroke-width=".9"><rect x="3" y="13" width="9" height="6.5" rx="1" fill="#b9b2a6"/><rect x="12.5" y="13" width="9" height="6.5" rx="1" fill="#a39b8e"/><rect x="7.5" y="6" width="9.5" height="7" rx="1" fill="#d2ccc0"/></g>',
  G: '<circle cx="12" cy="12" r="8.6" fill="#e1b24a" stroke="#8a6418" stroke-width="1.2"/><circle cx="12" cy="12" r="6" fill="none" stroke="#a97c22" stroke-width="1"/><path d="M12 8.4l1.1 2.3 2.5.3-1.8 1.7.5 2.5-2.3-1.2-2.3 1.2.5-2.5-1.8-1.7 2.5-.3z" fill="#fff0bd"/>',
  IN: '<circle cx="12" cy="12" r="8" fill="none" stroke="#7fb0d8" stroke-width="1.4"/><ellipse cx="12" cy="12" rx="8" ry="3.2" fill="none" stroke="#7fb0d8" stroke-width="1.1" transform="rotate(-30 12 12)"/><ellipse cx="12" cy="12" rx="8" ry="3.2" fill="none" stroke="#7fb0d8" stroke-width="1.1" transform="rotate(30 12 12)"/><circle cx="12" cy="12" r="1.8" fill="#cfe3f2"/>',
  IF: '<path d="M6 19c-3-5-2-11 2-14M18 19c3-5 2-11-2-14" fill="none" stroke="#c78fd1" stroke-width="1.5"/><g fill="#c78fd1"><ellipse cx="5.2" cy="13" rx="1.2" ry="2.2" transform="rotate(-20 5.2 13)"/><ellipse cx="6.2" cy="8.6" rx="1.2" ry="2.2" transform="rotate(20 6.2 8.6)"/><ellipse cx="18.8" cy="13" rx="1.2" ry="2.2" transform="rotate(20 18.8 13)"/><ellipse cx="17.8" cy="8.6" rx="1.2" ry="2.2" transform="rotate(-20 17.8 8.6)"/></g><path d="M12 7.5l1.2 2.5 2.7.4-2 1.9.5 2.7-2.4-1.3-2.4 1.3.5-2.7-2-1.9 2.7-.4z" fill="#ecd6f0"/>',
  SC: '<path d="M12 3l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.3l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" fill="#e1b24a" stroke="#8a6418" stroke-width="1"/>',
};
function icon(k, s = 18) { const a = RES.includes(k) ? resourceArt(k) : null; if (a && !ART_FAILED.has(a.src)) return `<img class="ic" src="${a.src}" width="${s}" height="${s}" alt="" data-art="${a.status}" data-art-key="${a.key}" onerror="artFail(this)">`; return `<svg class="ic" viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true">${RICON[k] || ''}</svg>`; }
// line icons for the command rail and controls
const UIC = {
  realm: '<path d="M5 20V9l7-5 7 5v11M9 20v-6h6v6M3 20h18"/>', research: '<circle cx="12" cy="12" r="8"/><ellipse cx="12" cy="12" rx="8" ry="3.2" transform="rotate(-30 12 12)"/><ellipse cx="12" cy="12" rx="8" ry="3.2" transform="rotate(30 12 12)"/>',
  diplo: '<path d="M4 12l4-4 4 3 4-3 4 4-6 6-2-2-2 2z"/><path d="M8 8L5 5M16 8l3-3"/>', stand: '<path d="M5 20V11M12 20V5M19 20v-6M3 20h18"/>', scholar: '<path d="M3 9l9-4 9 4-9 4z"/><path d="M7 11v5c3 2 7 2 10 0v-5"/>',
  online: '<circle cx="8" cy="9" r="3"/><circle cx="16" cy="9" r="3"/><path d="M3 19c0-3 2.5-5 5-5s5 2 5 5M11 19c0-3 2.5-5 5-5s5 2 5 5"/>', help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.6 2.6 0 015 1c0 2-2.5 2-2.5 4M12 17.5v.5"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', rl: '<path d="M7 7a7 7 0 11-2 5"/><path d="M7 3v4H3"/>', rr: '<path d="M17 7a7 7 0 102 5"/><path d="M17 3v4h4"/>', home: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4"/><circle cx="12" cy="12" r="4"/>',
  layers: '<path d="M12 4l9 5-9 5-9-5z"/><path d="M3 14l9 5 9-5"/>', cube: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12L4 7.5M12 12v9"/>', tag: '<path d="M4 4h7l9 9-7 7-9-9z"/><circle cx="8.5" cy="8.5" r="1.4"/>', dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1"/><circle cx="15" cy="15" r="1"/><circle cx="15" cy="9" r="1"/><circle cx="9" cy="15" r="1"/>',
  music: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>', musicoff: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/><path d="M3 3l18 18"/>',
  eye: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  key: '<circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v3M21 12v2"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', chev: '<path d="M9 6l6 6-6 6"/>', search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>', sound: '<path d="M4 10h4l5-4v12l-5-4H4z"/><path d="M16 9c1.5 1.5 1.5 4.5 0 6M18.5 7c2.8 2.8 2.8 7.2 0 10"/>',
};
const uic = (k, s = 20) => `<svg class="uic" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${UIC[k] || ''}</svg>`;
const cost = c => RES.filter(r => c[r]).map(r => `<span class="cost">${icon(r, 15)}${c[r]}<span class="sr"> ${RN[r]}</span></span>`).join('');
const who = i => S.f[i].pname ? ` (${esc(S.f[i].pname)})` : i === S.hi ? ' (you)' : S.f[i].human && S.f[i].uid ? ` (${esc(NAMES[S.f[i].uid] || 'player')})` : '';
// a house named for a people takes "the" (the Ottomans); one named for a place or clan doesn't (Wessex, Oda)
const isPeople = n => /^\S+s( of .+)?$/.test(n);
const theName = (i, lower) => { const n = S.f[i].name; return isPeople(n) ? (lower ? 'the ' : 'The ') + n : n; };
const fn = i => !S.f[i] ? '' : `<span class="fn"><i style="background:${S.f[i].col};color:${S.f[i].col}"></i>${esc(S.f[i].name)}${who(i)}</span>`;
const pl = p => `<button class="pl" data-act="sel" data-p="${p}">${esc(P[p].n)}</button>`;
const md = s => esc(s).replace(/§f(\d+)§/g, (_, i) => fn(+i)).replace(/§p(\d+)§/g, (_, p) => P[+p] ? pl(+p) : '');
const plain = s => s.replace(/§f(\d+)§/g, (_, i) => S.f[+i] ? S.f[+i].name : '').replace(/§p(\d+)§/g, (_, p) => P[+p] ? P[+p].n : '');
const pad = n => String(n).padStart(2, '0');
// easy games: when a bank trade would pay for a move, offer the trade and the move as one button ("Trade 3 Gold for
// 1 Food, then settle"), so the bank is found where it is needed
// easy games: what a move is worth before you make it ("+4 points" for a key city), counted from the board itself
const ptsIf = (p, kind) => { if (!easyOn()) return ''; const v = S.pv[p], o = v.o, mk = v.mk, before = scoreOf(S.hi).total;
  if (kind === 'claim') v.o = S.hi; else v.mk = 1; const n = scoreOf(S.hi).total - before; v.o = o; v.mk = mk;
  return n > 0 ? ` <span class="pts">+${n} point${n > 1 ? 's' : ''}</span>` : ''; };
const tradeBtn = (act, p, c, what) => { if (!easyOn() || typeof HINT === 'undefined') return ''; const tr = HINT.plan(S.hi, c); return tr && tr.length ? `<button class="ghost tradego" data-act="${act}" data-p="${p}">Trade ${esc(HINT.tradeWords(S.hi, tr))}, then ${what}</button>` : ''; };
const need = (fi, c) => { const m = RES.filter(r => S.f[fi].res[r] < (c[r] || 0)).map(r => `${c[r] - S.f[fi].res[r]} ${RN[r]}`); return m.length ? 'Need ' + m.join(', ') : ''; };
function pct(x) { return Math.round(x * 100) + '%'; }
// the chance to win a whole fight, as a coloured pill: green a good bet, amber a gamble, red a long shot
function oddsTag(pr) { return `<span class="odds ${pr >= 0.65 ? 'good' : pr >= 0.4 ? 'even' : 'long'}">${pct(pr)} to win</span>`; }
const ODDS_NOTE = '<p class="mut small oddsnote">The figure is your chance of winning the whole fight. <b class="good">Green</b> is a good bet, <b class="even">amber</b> a gamble, <b class="long">red</b> a long shot.</p>';
const waitWhy = () => S.over ? 'The campaign is over.' : busy ? 'Wait for the dice and the other houses.' : 'Wait for your turn.';
// a heraldic shield in a house's colours, with its emblem
const crest = (f, s = 34, mid = MAPD.id, o) => HERALD.crest(f, s, mid, o);

// what you will receive at the start of your next turn if nothing changes: the real tribute() run on a copy of the state
function tributePreview(fi) {
  if (!S || fi < 0 || !S.f[fi] || !S.f[fi].alive) return null;
  const keep = S; let g = null;
  try { S = JSON.parse(JSON.stringify(keep)); g = tribute(fi); } catch (e) { g = null; } finally { S = keep; }
  return g;
}
// average dice income per round: every house's roll pays every territory showing that number
function diceExpect(fi) {
  const e = { F: 0, M: 0, G: 0 }, f = S.f[fi], rolls = S.f.filter(x => x.alive).length;
  for (const p of ownList(fi)) { const v = S.pv[p]; if (v.un > 0 && !hasT(fi, 'bur')) continue; const n = (isKey(p) ? 2 : 1) + (v.mk ? (f.treas === 'ricardo' ? 2 : 1) + (f.ch === 'locke' ? 1 : 0) + (hasT(fi, 'rail') ? 1 : 0) : 0); e[P[p].res] += n * pips(v.num) / 36 * rolls; }
  return e;
}

// ---------- top bar ----------
let lastRes = null;
function renderHeader() {
  $('#round').innerHTML = `<span class="long">Round ${S.round} <em>of ${S.maxRounds}</em></span><span class="short">R${S.round}/${S.maxRounds}</span>`;
  const f = S.f[S.turn];
  $('#turn').innerHTML = `<i style="background:${f.col};color:${f.col}"></i><span>${S.over ? 'Campaign over' : S.turn === S.hi ? 'Your turn' : f.pname ? `${esc(f.pname)} is next` : f.human && f.uid ? `Waiting for ${esc(NAMES[f.uid] || 'a player')}` : esc(f.name) + ' are moving'}</span>`;
  setDice(S.roll);
  const eb = $('#endBtn'); eb.disabled = !myTurn(); $('#hintBtn').disabled = !myTurn(); $('#hintBtn').hidden = S.hi < 0 || !!ONLINE;
  eb.innerHTML = `<span>${S.over ? 'Campaign over' : myTurn() ? 'End turn' : S.turn === S.hi ? 'Rolling…' : 'Rivals moving'}</span>${uic('chev', 22)}`;
  eb.title = myTurn() ? 'End your turn (E)' : waitWhy();
  // easy games: the End turn button glows brighter when the Hint would say to end the turn (it counts trades with the bank)
  eb.classList.toggle('nudge', easyOn() && myTurn() && S.hi >= 0 && !EASY.watching && HINT.saysEnd(S.hi));
  const me = S.hi >= 0 ? S.f[S.hi] : null;
  $('#crestSlot').innerHTML = me ? crest(me, 30) : crest({ col: '#8b8475', dk: '#3b362e', name: '' }, 30);
  $('#houseName').textContent = me ? `${me.pname || me.name} · ${me.pname ? me.name : P[me.cap].n}` : friendsOn() ? 'Everyone watching' : 'Watching';
  renderHud();
}
function renderHud() {
  const el = $('#hud'); if (!S || S.hi < 0) { el.innerHTML = ''; lastRes = null; return; }
  const f = S.f[S.hi], sc = scoreOf(S.hi), tp = tributePreview(S.hi) || {}, de = diceExpect(S.hi), ri = R('research') ? researchIncome(S.hi) : null;
  const gain = (r, n) => { const t = n || 0; return t ? `<small class="${t > 0 ? 'up' : 'dn'}">${t > 0 ? '+' : ''}${t}</small>` : ''; };
  const net = r => (tp[r] || 0) - (r === 'G' ? (tp.debt || 0) + (tp.prem || 0) : 0);
  el.innerHTML = RES.map(r => `<span class="res" data-r="${r}" tabindex="0" title="${RN[r]}: ${f.res[r]}. Next turn's tribute: ${net(r) >= 0 ? '+' : ''}${net(r)}${r === 'G' && (tp.debt || tp.prem) ? ' after debts and insurance' : ''}. Dice pay about ${de[r].toFixed(1)} a round on average.">${icon(r, 22)}<span class="v"><b>${f.res[r]}</b>${gain(r, net(r))}</span><em>${RN[r]}</em></span>`).join('')
    + (ri ? `<span class="sep"></span><span class="res" title="Innovation: ${f.pin || 0}, +${ri.IN} a turn">${icon('IN', 20)}<span class="v"><b>${f.pin || 0}</b>${gain('IN', ri.IN)}</span><em>Innovation</em></span><span class="res" title="Influence: ${f.pif || 0}, +${ri.IF} a turn">${icon('IF', 20)}<span class="v"><b>${f.pif || 0}</b>${gain('IF', ri.IF)}</span><em>Influence</em></span>` : '')
    + `<span class="sep"></span><span class="res score" data-r="SC" title="Score">${icon('SC', 20)}<span class="v"><b>${sc.total}</b></span><em>Score</em></span>`;
  // count-up feedback when stores change
  const now = { ...f.res, IN: f.pin || 0, IF: f.pif || 0, SC: sc.total };
  if (lastRes && lastRes.hi === S.hi && lastRes.map === S.map) for (const k of ['F', 'M', 'G', 'SC']) {
    const dlt = now[k] - lastRes[k]; if (!dlt) continue;
    const s = el.querySelector(`[data-r="${k}"]`); if (!s) continue;
    s.classList.add(dlt > 0 ? 'gain' : 'loss'); if (!reduce) { const fl = document.createElement('i'); fl.className = 'float ' + (dlt > 0 ? 'up' : 'dn'); fl.textContent = (dlt > 0 ? '+' : '') + dlt; s.appendChild(fl); }
  }
  lastRes = { ...now, hi: S.hi, map: S.map };
}
// ---------- command rail and drawer ----------
const TABS = [['realm', 'House'], ['research', 'Research'], ['diplo', 'Diplomacy'], ['stand', 'Standings'], ['scholar', 'Scholar'], ['online', 'Online'], ['help', 'Help']];
let sideTab = null; try { const v = localStorage.getItem('anatolia81.drawer'); sideTab = v && v !== 'null' ? v : null; } catch (e) { }
const tabOn = k => k === 'realm' || k === 'research' || k === 'diplo' ? !!S && S.hi >= 0 && (k === 'realm' || R(k)) : k === 'scholar' ? scholarOn && !!S : k === 'online' ? !!ONLINE : true;
function renderTabs() {
  const on = TABS.filter(([k]) => tabOn(k)); if (sideTab && !on.some(([k]) => k === sideTab)) sideTab = null;
  const me = S ? S.hi : -1;
  const dot = k => me >= 0 && (k === 'diplo' ? (S.offers || []).some(o => o.to === me) : k === 'research' ? myTurn() && TECH.some(t => techOK(me, t) && ((t.t === 'pro' ? S.f[me].pin : S.f[me].pif) || 0) >= TCOST[t.tier]) : false);
  $('#stabs').innerHTML = on.map(([k, l], n) => `<button role="tab" data-tab="${k}" aria-selected="${k === sideTab}" aria-controls="drawer" title="${l} (${n + 1})"${dot(k) ? ' class="dot"' : ''}>${uic(k, 22)}<span>${l}</span></button>`).join('');
  document.querySelectorAll('#drawer .page').forEach(p => { p.hidden = p.dataset.page !== sideTab; });
  const dr = $('#drawer'); dr.hidden = !sideTab; dr.setAttribute('aria-label', sideTab ? (TABS.find(t => t[0] === sideTab) || [, ''])[1] : '');
  document.body.classList.toggle('drawer-open', !!sideTab);
  fitDock();
}
// ---------- bottom dock: keep the map controls clear of the council strip, an open drawer and the turn control ----------
// On a laptop (or at 125–150% zoom) the centred controls ran under those panels. Try the normal layout first; if it does not fit,
// hide the council strip (the House panel shows the same council), then the Find box; if there is still no room, lift the
// controls into a row above the turn control (the minimap, chronicle and map key move up with them).
function fitDock() {
  const mc = $('.mapctl'), tc = $('.turnctl'), cs = $('#councilStrip'), dr = $('#drawer'), bd = document.body;
  bd.classList.remove('dock-nostrip', 'dock-lift'); mc.classList.remove('nofind', 'tight'); mc.style.left = mc.style.transform = mc.style.bottom = ''; bd.style.removeProperty('--dockb');
  if (innerWidth <= 860) return; // the narrow layout places these itself
  const tr = tc.getBoundingClientRect(), right = tr.left - 10, base = (dr.hidden ? $('.rail').getBoundingClientRect().right : dr.getBoundingClientRect().right) + 12, mid = innerWidth / 2;
  const place = (l, r) => { const w = mc.offsetWidth; if (w > r - l) return false; if (mid - w / 2 < l || mid + w / 2 > r) { mc.style.left = Math.round(l + (r - l - w) / 2) + 'px'; mc.style.transform = 'none'; } return true; };
  for (const [noStrip, noFind] of [[false, false], [true, false], [true, true]]) {
    bd.classList.toggle('dock-nostrip', noStrip); mc.classList.toggle('nofind', noFind);
    if (place(!noStrip && !cs.hidden ? Math.max(base, cs.getBoundingClientRect().right + 10) : base, right)) return;
  }
  bd.classList.remove('dock-nostrip'); bd.classList.toggle('dock-nostrip', !cs.hidden && cs.getBoundingClientRect().right > right);
  const lift = innerHeight - tr.top + 10; mc.style.bottom = lift + 'px'; bd.classList.add('dock-lift');
  for (const [noFind, tight] of [[false, false], [true, false], [true, true]]) { mc.classList.toggle('nofind', noFind); mc.classList.toggle('tight', tight); if (place(base, innerWidth - 14)) break; }
  bd.style.setProperty('--dockb', (lift + mc.offsetHeight + 10) + 'px');
}
addEventListener('resize', () => fitDock());
function openTab(k) { sideTab = sideTab === k ? null : k; try { localStorage.setItem('anatolia81.drawer', String(sideTab)); } catch (err) { } renderTabs(); SFX.play('click'); if (sideTab) { const pg = document.querySelector(`#drawer .page[data-page="${sideTab}"]`); if (pg) pg.scrollTop = 0; } }
$('#stabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (!b) return; openTab(b.dataset.tab); });
const FACE = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
function setDice(d) { document.querySelectorAll('.die').forEach((el, i) => { const on = FACE[d[i]] || []; el.innerHTML = Array.from({ length: 9 }, (_, k) => `<span${on.includes(k) ? ' class="on"' : ''}></span>`).join(''); }); $('#dice').setAttribute('aria-label', d[0] ? `Dice: ${d[0]} and ${d[1]}, total ${d[0] + d[1]}` : 'Dice'); $('#diceTotal').textContent = d[0] ? d[0] + d[1] : ''; }

// ---------- council portraits (art where a commissioned portrait exists, the emblem medallion otherwise) ----------
function medal(x, seat, s = 52) {
  const a = portraitFor(x.name, 'avatar'), c = SEATART[seat].c;
  const fb = fallbackArt(`<span class="medal emb" style="--c:${c}">${emblemIcon(x.name, c)}</span>`, 'character', x.name);
  return a ? `<span class="medal" data-char="${charId(x.name)}">${artImg(a, { fallback: fb, alt: false, eager: true })}</span>` : fb;
}
const SEATN = { treas: 'Treasurer', marsh: 'Marshal', ch: 'Chancellor' };
function councilOf(fi) { const f = S.f[fi]; return [['treas', personOf(f, 'treas')], ['marsh', MARSH.find(m => m.id === f.marsh) || MARSH[0]], ['ch', personOf(f, 'ch')]]; }
function renderCouncilStrip() {
  const el = $('#councilStrip'); if (!S || S.hi < 0) { el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = councilOf(S.hi).map(([seat, x]) => `<button class="cm" data-act="opencouncil" title="${SEATN[seat]}: ${esc(x.name)} · ${esc(x.ab)}">${medal(x, seat)}<span><em>${SEATN[seat]}</em>${esc(x.sh || x.name)}</span></button>`).join('');
  fitDock();
}
function renderTreasury() {
  if (S.hi < 0) { $('#treasury').innerHTML = '<h2>Watching</h2><p class="mut">You are not playing a house in this game.</p>'; return; }
  const me = S.hi, f = S.f[me], sc = scoreOf(me), T = personOf(f, 'treas'), M = MARSH.find(m => m.id === f.marsh) || MARSH[0], C = personOf(f, 'ch');
  const scene = houseScene(f.fid, MAPD.id), fb = fallbackArt(`<span class="svgart">${houseArt(f, MAPD.id)}</span>`, 'house', f.name);
  const row = (seat, x, txt) => { const a = portraitOf(x.name); return `<div class="councilrow">${medal(x, seat, 56)}<div><span class="seat">${SEATN[seat]}</span><b>${esc(x.name)}</b><span class="ab">${esc(x.ab)}</span><span class="mut small">${txt}</span>${x.bio ? `<span class="bio">${esc(x.bio)}</span>` : ''}</div></div>`; };
  $('#treasury').innerHTML = `<div class="housebanner">${scene ? artImg(scene, { cls: 'scene', fallback: fb }) : fb}<div class="hb">${crest(f, 56)}<div><h2>${esc(f.name)}</h2><span class="mut">${esc(f.blurb || '')}</span></div></div></div>
  <p class="score">${icon('SC', 18)} Score <b>${sc.total}</b> <span class="mut">${sc.prov} ${sc.prov === 1 ? MAPD.unit : MAPD.units}${sc.mk ? ` · ${sc.mk} markets` : ''}${sc.key ? ` · ${sc.key} key ${sc.key > 1 ? MAPD.units : MAPD.unit}` : ''}${sc.cap ? ` · ${sc.cap} capital${sc.cap > 1 ? 's' : ''}` : ''}${sc.regions.length ? ` · ${sc.regions.map(r => REG[r]).join(', ')}` : ''}${sc.tech ? ` · ${sc.tech} researched` : ''}${sc.trees ? ` · ${sc.trees} tree${sc.trees > 1 ? 's' : ''} complete` : ''}</span></p>
  ${(f.loans || []).length || loanOK(me) ? `<div class="row"><span class="small">${(f.loans || []).length ? `Debt: ${f.loans.length} loan${f.loans.length > 1 ? 's' : ''}, ${f.loans.reduce((a, b) => a + b, 0)} Gold left to repay` : 'No debts'}${f.insured ? ' · insured this turn' : ''}</span>${loanOK(me) ? `<button class="ghost" data-act="loan" ${myTurn() ? '' : `disabled title="${waitWhy()}"`}>Borrow 5 Gold</button>` : ''}</div>` : f.insured ? '<p class="small mut">Insured this turn.</p>' : ''}
  <h3 class="orn">Your council</h3>
  <div class="council">${row('treas', T, esc(T.tx))}${row('marsh', M, esc(M.tx))}${row('ch', C, C.id === 'khaldun' ? `+1 to attack and defence while you hold ${khaldunCap()} or fewer ${MAPD.units} (you hold ${sc.prov}).` : esc(C.tx))}</div>
  ${hasT(me, 'sch') ? `<div class="swap"><span class="small mut">Schools: replace one member for 3 Gold, once a turn${f.swapped ? ' (done this turn)' : ''}.${!myTurn() ? ' ' + waitWhy() : f.res.G < 3 ? ' You need 3 Gold.' : ''}</span>${[['treas', 'Treasurer', TREAS, T], ['marsh', 'Marshal', MARSH, M], ['ch', 'Chancellor', PHIL, C]].map(([k, lbl, list, cur]) => `<label>${lbl}<select data-swap="${k}" ${myTurn() && !f.swapped && f.res.G >= 3 ? '' : 'disabled'}>${(K => list.filter(x => (!x.late || hasT(me, 'enl')) && (K(x) === K(cur) || !takenBy(me, k, K(x)))).map(x => `<option value="${K(x)}" ${K(x) === K(cur) ? 'selected' : ''}>${esc(x.name)}</option>`).join(''))(x => k === 'marsh' ? x.id : x.k)}</select></label>`).join('')}</div>` : ''}`;
}
// ---------- the inspector: one territory, its facts and what you can do there ----------
function renderCard() {
  const el = $('#card'), p = S.sel, me = S.hi, can = myTurn() && me >= 0;
  document.body.classList.toggle('sheet', p >= 0 && !!S && $('#setup').hidden);
  document.body.classList.toggle('inspecting', p >= 0);
  el.classList.toggle('idle', p < 0);
  if (p < 0) { el.innerHTML = ''; el.hidden = true; return; }
  el.hidden = false;
  const v = S.pv[p], st = P[p], tags = [];
  if (isCap(p)) tags.push(`Capital of ${esc(S.f[capOf(p)].name)}`);
  if (isKey(p)) tags.push(`Key ${MAPD.unit}: pays double, +3 score`);
  if (S.crown && S.crown.p === p) tags.push(`The crown: +${S.crown.v} points at the end`);
  if (st.h) tags.push('Mountains: +1 defence');
  if (v.mk) tags.push('Market');
  if (v.un > 0) tags.push(`Unsettled: ${v.un} more turn${v.un > 1 ? 's' : ''}`);
  const owner = v.o >= 0 ? S.f[v.o] : null;
  const chArt = owner ? houseScene(owner.fid, MAPD.id) : campaignArt(MAPD.id, 'title');
  let h = `<div class="ch${chArt ? ' painted' : ''}" style="--own:${owner ? owner.col : '#8b8475'}">${chArt ? `<span class="chpaint" aria-hidden="true">${artImg(chArt, { cls: 'scene', alt: false })}</span>` : ''}<span class="plate${(st.c || '').length > 2 ? ' wide' : ''}" title="${MAPD.id === 'tur' ? 'Licence plate code' : MAPD.id === 'chn' ? 'Licence plate character' : MAPD.id === 'usa' ? 'Postal code' : MAPD.id === 'jpn' ? 'Prefecture code' : 'Number'}">${esc(st.c || pad(p + 1))}</span><div><h2>${esc(st.n)}</h2><div class="mut">${st.a ? `<span lang="${{ jpn: 'ja', chn: 'zh', irl: 'ga', irq: 'ar', pak: 'ur' }[MAPD.id] || ''}">${esc(st.a)}</span> · ` : ''}${REG[st.r]}</div></div><button class="ghost x" data-act="desel" aria-label="Close the ${MAPD.unit} panel" title="Close (Esc)">${uic('close', 18)}</button></div>
  <dl class="facts"><dt>Produces</dt><dd>${icon(st.res, 18)} ${esc(st.pr)} <span class="mut">(${RN[st.res]})</span></dd>
  <dt>Dice</dt><dd><span class="tok${v.num === 6 || v.num === 8 ? ' hot' : ''}">${v.num}</span> <span class="mut">pays on ${pips(v.num)} of 36 rolls</span></dd>
  <dt>Held by</dt><dd>${v.o < 0 ? 'Nobody yet' : fn(v.o)}</dd>
  ${v.o >= 0 ? `<dt>Armies</dt><dd>${v.a}${v.o === me ? ` <span class="mut">(${ready(p)} ready to march)</span>` : ''}</dd>` : ''}</dl>
  ${tags.length ? `<p class="tags">${tags.map(t => `<span>${t}</span>`).join('')}</p>` : ''}
  ${v.un > 0 ? `<p class="mut small warn">Recently conquered, so it pays nothing yet.${v.o >= 0 && S.f[v.o].ch === 'confucius' ? ` ${esc(personOf(v.o, 'ch').sh)} keeps it from revolting.` : v.a > 1 ? ' Its garrison of ' + v.a + ' keeps it from revolting.' : ' With only 1 army here it may revolt on a 7.'}</p>` : ''}`;
  const acts = [], dis = (ok, why) => ok ? '' : `disabled title="${esc(why)}"`;
  if (me < 0) acts.push('<p class="mut">You are watching this game.</p>');
  else if (v.o < 0) {
    if (adjOwned(me, p)) { const c = claimCost(me), ok = can && has(me, c), why = !can ? waitWhy() : need(me, c), tb = can && !ok ? tradeBtn('tclaim', p, c, 'settle') : ''; acts.push(`<button data-act="claim" data-p="${p}" ${dis(ok, why)}>Settle ${cost(c)}${ptsIf(p, 'claim')}</button>${tb}${!ok && !tb ? `<p class="mut small why">${why}</p>` : ''}`); }
    else acts.push(`<p class="mut">Not next to your land yet.</p>`);
  } else if (v.o === me) {
    const rc = recruitCost(me), mc = marketCost(me), rOk = can && has(me, rc), mOk = can && has(me, mc);
    acts.push(`<div class="btns"><button data-act="recruit" data-p="${p}" ${dis(rOk, !can ? waitWhy() : need(me, rc))}>Raise army ${cost(rc)}</button>${v.mk ? '' : `<button data-act="market" data-p="${p}" ${dis(mOk, !can ? waitWhy() : need(me, mc))}>Build market ${cost(mc)}${ptsIf(p, 'market')}</button>`}</div>${can && !rOk ? tradeBtn('trecruit', p, rc, 'raise the army') : ''}${can && !v.mk && !mOk ? tradeBtn('tmarket', p, mc, 'build the market') : ''}${!can ? `<p class="mut small why">${waitWhy()}</p>` : !rOk || (!v.mk && !mOk) ? `<p class="mut small why">${[!rOk ? 'Army: ' + need(me, rc) : '', !v.mk && !mOk ? 'Market: ' + need(me, mc) : ''].filter(Boolean).join(' · ')}</p>` : ''}`);
    const en = enemyAdj(me, p).filter(q => !relOf(me, S.pv[q].o)), k = ready(p);
    if (en.length) acts.push(`<h3>Attack from here</h3>` + ODDS_NOTE + en.map(q => { const [ab, db] = bonuses(me, q), pr = winProb(k, S.pv[q].a, ab, db); return `<div class="row"><span>${pl(q)} <span class="mut">${esc(S.f[S.pv[q].o].name)}, ${S.pv[q].a}</span></span><button class="atk" data-act="attack" data-from="${p}" data-to="${q}" ${dis(can && k, !can ? waitWhy() : 'No army is ready here: one always stays home, and armies that marched this turn rest.')}>${k ? `${k} vs ${S.pv[q].a} · ${oddsTag(pr)}` : 'No one ready'}</button></div>`; }).join(''));
    const src = P[p].adj.filter(q => S.pv[q].o === me && ready(q) > 0);
    if (src.length) acts.push(`<h3>Move armies here</h3>` + src.map(q => `<div class="row"><span>${pl(q)} <span class="mut">${ready(q)} ready</span></span><span class="btns"><button class="ghost" data-act="move" data-from="${q}" data-to="${p}" data-k="1" ${dis(can, waitWhy())}>Move 1</button>${ready(q) > 1 ? `<button class="ghost" data-act="move" data-from="${q}" data-to="${p}" data-k="99" ${dis(can, waitWhy())}>All ${ready(q)}</button>` : ''}</span></div>`).join(''));
  } else {
    const src = P[p].adj.filter(q => S.pv[q].o === me);
    if (relOf(me, v.o)) acts.push(`<p class="mut">You have a ${RELN[relOf(me, v.o)].toLowerCase()} with ${esc(S.f[v.o].name)}, so you cannot attack it. Break the pact in Diplomacy first.</p>`);
    else if (!src.length) acts.push(`<p class="mut">None of your ${MAPD.units} border it.</p>`);
    else acts.push(`<h3>Attack it from</h3>` + ODDS_NOTE + src.map(q => { const k = ready(q), [ab, db] = bonuses(me, p), pr = winProb(k, v.a, ab, db); return `<div class="row"><span>${pl(q)} <span class="mut">${k} ready</span></span><button class="atk" data-act="attack" data-from="${q}" data-to="${p}" ${dis(can && k, !can ? waitWhy() : 'No army is ready there: one always stays home, and armies that marched this turn rest.')}>${k ? `${k} vs ${v.a} · ${oddsTag(pr)}` : 'No one ready'}</button></div>`; }).join('') + `<p class="mut small">Defenders win ties. One army always stays home.</p>`);
  }
  el.innerHTML = h + `<div class="acts">${acts.join('')}</div>`;
}
function renderTrade() {
  if (S.hi < 0) { $('#trade').innerHTML = ''; return; }
  const me = S.hi, f = S.f[me], r = tradeRate(me), ok = myTurn() && f.res[trGive] >= r && trGive !== trGet;
  const why = !myTurn() ? waitWhy() : f.res[trGive] < r ? `You need ${r} ${RN[trGive]} to trade.` : '';
  $('#trade').innerHTML = `<h3 class="orn">The bank <span class="mut">${r} for 1</span></h3>
  <div class="tr"><span class="lbl">Give ${r}</span>${RES.map(x => `<button class="chip" data-act="give" data-r="${x}" aria-pressed="${trGive === x}">${icon(x, 18)}${RN[x]}</button>`).join('')}</div>
  <div class="tr"><span class="lbl">Get 1</span>${RES.map(x => `<button class="chip" data-act="get" data-r="${x}" aria-pressed="${trGet === x}" ${x === trGive ? 'disabled' : ''}>${icon(x, 18)}${RN[x]}</button>`).join('')}</div>
  <button data-act="trade" ${ok ? '' : `disabled title="${esc(why)}"`}>Trade with the bank</button>${!ok && why ? `<p class="mut small why">${why}</p>` : ''}`;
}
function renderDiplo() {
  const el = $('#diplo'); if (!el) return;
  el.hidden = !R('diplo'); if (el.hidden) return;
  if (S.hi < 0 || !S.rel || !S.rel.length) { el.innerHTML = ''; return; }
  const me = S.hi, can = myTurn(), f = S.f[me];
  const inc = (S.offers || []).filter(o => o.to === me), out = (S.offers || []).filter(o => o.from === me);
  const goods = o => RES.filter(r => o[r]).map(r => `${o[r]} ${RN[r]}`).join(' and ');
  const others = S.f.map((x, j) => j).filter(j => j !== me && S.f[j].alive);
  const left = j => { const k = Math.min(me, j) + '-' + Math.max(me, j); return Math.max(0, pactLen(me, j) - (S.round - ((S.since || {})[k] || 0))); };
  const scene = j => houseThumb(j);
  el.innerHTML = `${pageHero(`Diplomacy${inc.length ? ` <span class="badge">${inc.length} offer${inc.length > 1 ? 's' : ''}</span>` : ''}`, '52% 38%', 'diplomacy')}
  ${distrusted(me) ? `<p class="small warn">You broke a pact. Houses refuse deals until round ${f.dis + 1}, and your unsettled land revolts more easily.</p>` : ''}
  ${inc.map(o => `<div class="row offer"><span class="small">${fn(o.from)} ${o.kind === 'swap' ? `offer ${goods(o.give)} for your ${goods(o.get)}` : `offer a ${o.kind === 'trade' ? 'trade pact' : 'non-aggression pact'}`}${o.kind !== 'swap' && VOICE.dip('offer') ? `<q class="envoy">${esc(VOICE.dip('offer'))}</q>` : ''}</span><span class="btns"><button data-act="oyes" data-id="${o.id}" ${can ? '' : `disabled title="${waitWhy()}"`}>Accept</button><button class="ghost" data-act="ono" data-id="${o.id}" ${can ? '' : `disabled title="${waitWhy()}"`}>Decline</button></span></div>`).join('')}
  ${out.length ? `<p class="small mut">Waiting for answers from ${out.map(o => esc(S.f[o.to].name)).join(', ')}.</p>` : ''}
  ${others.map(j => { const r = relOf(me, j), cool = cooling(me, j);
    const why = !can ? waitWhy() : cool ? 'It is too soon after a broken pact.' : distrusted(me) ? 'Nobody trusts you since you broke a pact.' : '';
    const btn = (act, label, ghost) => `<button class="${ghost ? 'ghost' : ''}" data-act="${act}" data-j="${j}" ${can && !cool && !distrusted(me) ? '' : `disabled title="${esc(why)}"`}>${label}</button>`;
    return `<div class="row dip">${scene(j)}<span class="dn">${fn(j)}<br><span class="small ${r ? 'pact' : 'mut'}">${RELN[r]}${r ? ` · lapses in ${left(j)} round${left(j) === 1 ? '' : 's'}` : ''}${distrusted(j) ? ' · broke a pact' : ''}${cool ? ' · too soon to deal' : ''}</span></span><span class="btns">${r === 0 ? btn('pnap', 'Non-aggression', 1) + btn('ptrade', 'Trade pact', 1) : r === 1 ? btn('ptrade', 'Trade pact', 1) + `<button class="ghost danger" data-act="pbreak" data-j="${j}" ${can ? '' : `disabled title="${waitWhy()}"`}>${breakArm === j ? 'Confirm break' : 'Break'}</button>` : `<button class="ghost danger" data-act="pbreak" data-j="${j}" ${can ? '' : `disabled title="${waitWhy()}"`}>${breakArm === j ? 'Confirm break' : 'Break'}</button>`}</span></div>`; }).join('')}
  <details class="swapbox"><summary>Swap goods with another house</summary>
    <div class="swapform"><label>With<select data-sw="to">${others.map(j => `<option value="${j}" ${swapF.to === j ? 'selected' : ''}>${esc(S.f[j].name)}</option>`).join('')}</select></label>
    <label>Give<span><select data-sw="gn">${[1, 2, 3, 4, 5, 6].map(n => `<option ${swapF.gn === n ? 'selected' : ''}>${n}</option>`).join('')}</select><select data-sw="gr">${RES.map(r => `<option value="${r}" ${swapF.gr === r ? 'selected' : ''}>${RN[r]}</option>`).join('')}</select></span></label>
    <label>Get<span><select data-sw="wn">${[1, 2, 3, 4, 5, 6].map(n => `<option ${swapF.wn === n ? 'selected' : ''}>${n}</option>`).join('')}</select><select data-sw="wr">${RES.map(r => `<option value="${r}" ${swapF.wr === r ? 'selected' : ''}>${RN[r]}</option>`).join('')}</select></span></label>
    <button data-act="pswap" ${can ? '' : `disabled title="${waitWhy()}"`}>Offer swap</button></div></details>
  <p class="small mut">Pacts stop both sides attacking and last ${PACT_LEN} rounds. Trade pacts also pay you Gold each turn and give you the 2-for-1 bank rate. Breaking one costs you trust.</p>`;
}
// a painted header for a drawer page. Each nation can have its own painting for the page (campaign slots research,
// diplomacy, standings, chronicle, help: see docs/art/UI-BANNER-PROMPTS.md); until one exists the page shows a strip of
// the campaign's title painting, each page a different part of it (the focus point picks which)
function pageHero(title, focus, slot) {
  const own = slot ? campaignArt(MAPD.id, slot) : null, a = own || campaignArt(MAPD.id, 'title');
  return a ? `<div class="pagehero${own ? ' own' : ''}">${artImg(own ? a : { ...a, focus }, { cls: 'scene', alt: false })}<h2>${title}</h2></div>` : `<h2>${title}</h2>`;
}
// a small square of a house's painting, beside its name in lists
const houseThumb = (j, sz = 30) => { const a = sceneFor(MAPD.id, S.f[j].fid); return `<span class="dthumb">${a ? artImg(a, { fallback: crest(S.f[j], sz), alt: false }) : crest(S.f[j], sz)}</span>`; };
function renderResearch() {
  const el = $('#research'); if (!el) return;
  el.hidden = !R('research'); if (el.hidden) return;
  if (S.hi < 0) { el.innerHTML = ''; return; }
  const me = S.hi, f = S.f[me], inc = researchIncome(me), can = myTurn();
  const pool = rtab === 'pro' ? (f.pin || 0) : (f.pif || 0), pname = rtab === 'pro' ? 'Innovation' : 'Influence';
  const nodes = TECH.filter(t => t.t === rtab);
  el.innerHTML = `${pageHero('Research', '18% 40%', 'research')}
  <div class="pools"><div>${icon('IN', 26)}<b>${f.pin || 0}</b><span>Innovation</span><span class="mut">+${inc.IN} a turn</span></div><div>${icon('IF', 26)}<b>${f.pif || 0}</b><span>Influence</span><span class="mut">+${inc.IF} a turn</span></div></div>
  <p class="small mut">Innovation comes from markets and key ${MAPD.units}; Influence from settled land and capitals.</p>
  <div class="tabs" role="tablist"><button class="chip" role="tab" data-act="rtab" data-t="pro" aria-pressed="${rtab === 'pro'}">Progress</button><button class="chip" role="tab" data-act="rtab" data-t="ide" aria-pressed="${rtab === 'ide'}">Ideas</button></div>
  ${[1, 2, 3].map(tier => `<div class="tier"><span class="seat">Tier ${tier} · ${TCOST[tier]} ${pname} each</span>${nodes.filter(t => t.tier === tier).map(t => {
    const done = hasT(me, t.id), open = techOK(me, t), req = t.req && TECH.find(x => x.id === t.req), short = TCOST[tier] - pool;
    const why = !can ? waitWhy() : short > 0 ? `Need ${short} more ${pname}.` : '';
    return `<div class="node${done ? ' done' : open ? '' : ' locked'}"><div><b>${t.n}</b><span class="small">${esc(t.tx)}</span>${open && !done && why ? `<span class="small mut why">${why}</span>` : ''}</div>${done ? '<span class="tick" aria-label="Researched">✓</span>' : open ? `<button data-act="tech" data-id="${t.id}" ${can && pool >= TCOST[tier] ? '' : `disabled title="${esc(why)}"`}>Research</button>` : `<span class="small mut">Needs ${req.n}</span>`}</div>`; }).join('')}</div>`).join('')}
  <p class="small mut">Each step researched scores 1, and finishing a whole tree scores 3 more.</p>`;
}
function renderRivals() {
  const rk = ranking();
  $('#rivals').innerHTML = `${pageHero('Standings', '86% 40%', 'standings')}<table class="stack"><thead><tr><th>House</th><th class="n">${MAPD.units[0].toUpperCase() + MAPD.units.slice(1, 4)}.</th><th class="n">Armies</th><th class="n">Goods</th><th class="n">Score</th></tr></thead><tbody>${rk.map(({ i, s }) => { const f = S.f[i]; const ar = ownList(i).reduce((a, p) => a + S.pv[p].a, 0); return `<tr class="${f.alive ? '' : 'dead'}"><td><div class="sthouse">${houseThumb(i, 24)}<div>${fn(i)}${S.hi >= 0 && i !== S.hi && relOf(S.hi, i) ? ` <span class="small pact">${relOf(S.hi, i) === 2 ? 'trade pact' : 'pact'}</span>` : ''}<br><span class="mut small">${esc(P[f.cap].n)} · ${esc(personOf(f, 'treas').sh)}, ${esc((MARSH.find(m => m.id === f.marsh) || MARSH[0]).name)}, ${esc(personOf(f, 'ch').sh)}</span></div></div></td><td class="n">${s.prov}</td><td class="n">${ar}</td><td class="n">${total(i)}</td><td class="n"><b>${s.total}</b></td></tr>`; }).join('')}</tbody></table><p class="small mut">Research steps: ${rk.map(({ i, s }) => `${esc(S.f[i].name)} ${s.tech}`).join(' · ')}</p>`;
  const ch = $('#chronHero'), chk = MAPD.id; if (ch.dataset.k !== chk) { ch.dataset.k = chk; ch.innerHTML = pageHero('Chronicle', '30% 62%', 'chronicle'); }
}
function renderLog() {
  $('#log').innerHTML = S.log.slice(0, 40).map(l => `<li class="${logKind(l.s)}"><span class="rd">R${l.r}</span><span>${md(l.s)}</span></li>`).join('');
  const ev = $('#events');
  ev.hidden = !CFG.chronicle || !S.log.length;
  if (!ev.hidden) ev.querySelector('ol').innerHTML = S.log.slice(0, 3).map(l => `<li class="${logKind(l.s)}"><span>${md(l.s)}</span></li>`).join('');
}
const logKind = s => /stormed|attacked|has fallen|wiped/.test(s) ? 'k-war' : /revolt|earthquake|raid|lose half|famine|broke/i.test(s) ? 'k-bad' : /signed|offered|traded|pact/.test(s) ? 'k-dip' : /researched|appointed|answered/.test(s) ? 'k-idea' : /settled|market|raised/.test(s) ? 'k-build' : 'k-roll';
let helpKey = '';
function renderAll() {
  if (!S) return; const hk = MAPD.id + RULES.map(R).join(''); if (hk !== helpKey) { helpKey = hk; renderHelp(); }
  renderOnlinePanel(); renderHeader(); renderTreasury(); renderCard(); renderTrade(); renderResearch(); renderDiplo(); renderScholar(); renderQuiz(); renderRivals(); renderLog(); renderTabs(); renderCouncilStrip(); renderCrisis();
  document.body.classList.toggle('easy', easyOn()); if (typeof FRIENDS !== 'undefined') FRIENDS.sync();
  feedback(); MINI.draw(); paint();
}
// ---------- notices: the dispatch line (toast) and the herald for big moments ----------
function toast(t, ms) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), ms || 4200); }
function herald(title, sub, col, kind = '', pic = null) {
  const box = $('#herald'); const d = document.createElement('div'); d.className = 'hd ' + kind; d.style.setProperty('--c', col || '#c9a65b'); d.setAttribute('role', 'status');
  d.innerHTML = (pic ? `<span class="hpic">${artImg(pic, { cls: 'scene', eager: true })}</span>` : '') + `<b>${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}`; if (pic) d.classList.add('pic');
  // the same news twice in a row (two quick attacks, say) shows once
  for (const o of box.children) if (!o.classList.contains('out') && o.innerHTML === d.innerHTML) return;
  d.addEventListener('click', () => d.remove()); box.prepend(d);
  while (box.children.length > 3) box.lastChild.remove();
  setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 500); }, reduce ? 3000 : 3800);
}
// big centred dice total for your own roll: it never blocks clicks, and is absent with reduced motion
function rollBanner(t, fi) {
  if (reduce) return; const el = $('#rollBanner'), f = S.f[fi];
  el.innerHTML = `<span class="rb-n" style="--c:${f.col}">${t}</span><span class="rb-t">${t === 7 ? 'Seven: nobody is paid, and the year turns' : `Every ${MAPD.unit} showing ${t} pays`}</span>`;
  el.hidden = false; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
  clearTimeout(el._t); el._t = setTimeout(() => { el.hidden = true; }, 1500);
}
// read new chronicle entries and give each event its sound and, when it matters to you, a herald
let logSeen = null;
function feedback() {
  if (!S || !S.log) return;
  const key = l => l ? l.r + '|' + l.s : '';
  if (logSeen === null || logSeen.map !== S.map) { logSeen = { map: S.map, top: key(S.log[0]) }; return; }
  const fresh = []; for (const l of S.log) { if (key(l) === logSeen.top) break; fresh.push(l); if (fresh.length > 30) break; }
  logSeen.top = key(S.log[0]);
  if (fresh.length > 30) return; // a loaded or remote state: don't replay history
  const me = S.hi, mine = s => new RegExp(`§f${me}§`).test(s), hasMe = s => me >= 0 && mine(s);
  for (const l of fresh.reverse()) {
    const s = l.s, ps = [...s.matchAll(/§p(\d+)§/g)].map(m => +m[1]), fs = [...s.matchAll(/§f(\d+)§/g)].map(m => +m[1]), col = fs.length && S.f[fs[0]] ? S.f[fs[0]].col : null;
    // a 7's event gets its painting, when one has been made for this campaign
    const evk = EV && [['dis', EV.dis && EV.dis[0]], ['ban', EV.ban], ['har', EV.har && EV.har[0]], ['tra', EV.tra && EV.tra[0]]].find(([, t]) => t && s.startsWith(t));
    if (evk) { const pic = eventArt(MAPD.id, evk[0]); if (pic) herald({ dis: 'Disaster', ban: 'Raiders', har: 'Harvest', tra: 'Trade boom' }[evk[0]], plain(s).replace(/\.$/, ''), '#c9a65b', evk[0] === 'dis' || evk[0] === 'ban' ? 'bad' : '', pic); }
    // a country event card gets Gemini's painting of it
    const cards = typeof VOICES !== 'undefined' && VOICES[MAPD.id] && VOICES[MAPD.id].ev, ci = cards ? cards.findIndex(c => s.startsWith(c.n + ':')) : -1;
    if (ci >= 0 && l.fi === me) { const c = cards[ci], bad = (c.fx.G || 0) < 0 || (c.fx.a || 0) < 0; herald(c.n, plain(s).slice(c.n.length + 2).replace(/\.$/, ''), '#c9a65b', bad ? 'bad' : '', (typeof EVART !== 'undefined' && EVART[MAPD.id] && EVART[MAPD.id][ci]) ? { src: EVART[MAPD.id][ci], alt: `Painting: ${c.n}`, status: 'ok', key: `ev-${MAPD.id}-${ci}` } : null); }
    if (/researched (.+)\.$/.test(s)) { if (l.fi === me) { SFX.play('research'); const nm = s.match(/researched (.+)\.$/)[1], t = TECH.find(x => x.n === nm); herald('Research complete', nm, '#7fb0d8', 'idea', t ? researchArt(t.id) : null); } }
    else if (/appointed (.+)\.$/.test(s)) { if (l.fi === me) { SFX.play('appoint'); herald('A new counsellor', s.match(/appointed (.+)\.$/)[1] + ' joins your council', '#c9a65b', 'idea'); } }
    else if (/ traded .* to /.test(s)) { if (hasMe(s)) SFX.play('trade'); }
    else if (/signed a (trade pact|non-aggression pact)/.test(s)) { if (hasMe(s)) { SFX.play('pact'); herald(s.includes('trade pact') ? 'Trade pact signed' : 'Non-aggression pact signed', plain(s).replace(/\.$/, ''), '#4fb3d9', 'dip'); } }
    else if (/stormed §p(\d+)§/.test(s)) {
      const p = +s.match(/stormed §p(\d+)§/)[1], att = fs[0], def = fs[1]; if (att === me || def === me) MUSIC.combat();
      if (att === me) { SFX.play('conquer'); herald(`${P[p].n} is yours`, `Taken from ${S.f[def] ? theName(def, 1) : 'the enemy'}`, S.f[me].col, 'war'); }
      else if (def === me) { SFX.play('lose'); herald(`${P[p].n} has fallen`, `${theName(att)} took it`, S.f[att].col, 'war bad'); }
      else SFX.play('battle');
    }
    else if (/attacked §p(\d+)§/.test(s)) { if (hasMe(s)) { SFX.play('battle'); MUSIC.combat(); } }
    else if (/rises in revolt/.test(s)) { SFX.play('revolt'); if (l.fi === me) herald(`${P[ps[0]].n} revolts`, 'It throws off your rule', '#7a1f1f', 'bad'); }
    else if (/The capital of/.test(s)) { if (fs[0] !== me) herald(`The capital of ${theName(fs[0], 1)} has fallen`, '', S.f[fs[0]].col, 'war'); }
    else if (/wiped from the map/.test(s)) herald(`${theName(fs[0])} ${isPeople(S.f[fs[0]].name) ? 'are' : 'is'} no more`, 'Wiped from the map', S.f[fs[0]].col, 'war');
    else if (l.fi === me && /settled §p/.test(s)) SFX.play('settle');
    else if (l.fi === me && /built a market/.test(s)) SFX.play('build');
    else if (l.fi === me && /raised an army/.test(s)) SFX.play('recruit');
    else if (l.fi === me && /broke their pact/.test(s)) SFX.play('deny');
    else if (/massing troops on the border with/.test(s)) { if (fs[1] === me && S.f[fs[0]]) { SFX.play('deny'); herald('Troops on your border', `${theName(fs[0])} ${isPeople(S.f[fs[0]].name) ? 'are' : 'is'} massing armies. The pact may not hold`, S.f[fs[0]].col, 'war bad'); const th = VOICE.dip('threat'); if (th) { const n = S.f[fs[0]].name; setTimeout(() => toast(`${n}’s envoy: “${th}”`, 9000), 2200); } } }
    else if (/begin to stand together/.test(s)) { if (fs[0] === me) herald('Your rivals unite', 'Your rise has the other houses making peace with each other', '#7a1f1f', 'dip bad'); }
  }
}
const wait = ms => new Promise(r => setTimeout(r, ms));
const spd = ms => fast ? ms * 0.22 : ms;

function dipToast(j, r) { const n = S.f[j] ? S.f[j].name : 'They'; if (!r.ok) SFX.play('deny'); const no = !r.ok && VOICE.dip('refuse'); toast(r.ok ? (r.pending ? `Offer sent. ${n} will answer on their turn.` : `${n} agreed.`) : `${n} refused: ${r.why}.${no ? ` Their envoy adds: “${no}”` : ''}`, no ? 9000 : 0); }
// ---------- flow (unchanged turn order and timing; feedback added) ----------
// the chancellor's word for the round, in a bubble over the council strip
let adviseT = 0;
function advise(f) {
  const tavern = typeof VOICE !== 'undefined' && S && S.round % 3 === 0 ? VOICE.rumour() : '';
  const el = $('#advise'), line = tavern || (typeof VOICE !== 'undefined' ? VOICE.adviser() : '');
  if (!el || !line || !S || S.over || S.hi < 0 || easyOn()) return;
  const p = personOf(f, 'ch');
  el.innerHTML = `<b>${tavern ? 'Overheard in a tavern' : esc(p.sh || p.name)}</b><span>${esc(line)}</span>`; el.hidden = false; el.onclick = () => { el.hidden = true; };
  clearTimeout(adviseT); adviseT = setTimeout(() => { el.hidden = true; }, 11000);
}
function rollToast(fi, t) {
  if (friendsOn()) FRIENDS.rolled(fi, t);
  if (S.hi < 0) return;
  const offers = fi === S.hi ? (S.offers || []).filter(o => o.to === S.hi) : [];
  if (offers.length) setTimeout(() => toast(`${S.f[offers[0].from].name} ${offers.length > 1 ? `and ${offers.length - 1} other${offers.length > 2 ? 's' : ''} have` : 'have'} sent you an offer. See Diplomacy.`), 2600);
  const f = S.f[fi], me = fi === S.hi, nm = me ? 'You' : f.name;
  const paid = t === 7 ? [] : ownList(S.hi).filter(p => S.pv[p].num === t && !(S.pv[p].un > 0));
  const g = (S.lastGain || [])[S.hi] || { G: 0 };
  const myRev = (S.revs || []).filter(([p, w]) => w === S.hi).map(([p]) => P[p].n);
  if (paid.length) SFX.play('coin');
  if (t === 7) toast(`${nm} rolled 7 · ` + plain(S.evText || 'nobody is paid') + (myRev.length ? ` ${myRev.join(', ')} revolted against you!` : (S.revs || []).length ? ` ${S.revs.length} unsettled ${S.revs.length > 1 ? MAPD.units : MAPD.unit} revolted.` : ''));
  else if (paid.length) toast(`${nm} rolled ${t} · ` + paid.map(p => `${P[p].n} paid ${P[p].pr}`).join(', '));
  else if (me) { toast(`You rolled ${t} · none of your ${MAPD.units} show ${t}` + (g.G ? ` (${personOf(S.hi, 'treas').sh} adds 1 Gold)` : '') + '. Your capital still pays tribute.'); const ex = S.round % 2 && !easyOn() && VOICE.excuse(); if (ex) setTimeout(() => toast(`A villager tells your tax collector: “${ex}”`, 9000), 2400); }
  // a quiet 7 on your own roll: the court fills the silence with a decree
  if (t === 7 && me && !S.lastEvent && !easyOn()) { const dc = VOICE.decree(); if (dc) setTimeout(() => herald('A royal decree', dc, '#c9a65b', 'idea'), 1600); }
}
async function rollDice() { $('#dice').classList.add('rolling'); SFX.play('dice'); if (!reduce) for (let i = 0; i < 6; i++) { setDice([d6v(), d6v()]); await wait(55); } $('#dice').classList.remove('rolling'); }
const d6v = () => 1 + Math.floor(Math.random() * 6); // display only: the real roll still comes from the game's RNG in beginTurn()
// friends on one laptop: a rival's settling and building goes by quickly; its attacks keep the full pause
const quickMove = () => friendsOn() && !/stormed|attacked/.test((S.log[0] || {}).s || '');
async function runTurn() {
  const fi = S.turn, f = S.f[fi], game = S; // another game can be started from the menu during a pause: then this one's loop stops
  if (friendsOn() && !(await FRIENDS.handover(fi))) return; // friends on one laptop: pass it on before the dice
  if (S.hi >= 0 && S.round > 1 && (S.vr || 1) < S.round) { VOICE.chronicle(S.round - 1); S.vr = S.round; }
  const swift = easyOn() && !f.human && !EASY.watching; // in an easy game you play, rivals move fast and are summed up in one line
  busy = true; renderHeader(); if (easyOn() && !f.human) EASY.rivalTurn(fi);
  if (!swift) await rollDice(); if (S !== game) return;
  const cu = easyOn() ? EASY_RULES.catchUp(fi) : null; // easy games: goods for a house that trails the leader
  const t = beginTurn();
  if (S.over) return finish();
  if (easyOn()) { EASY_RULES.turnBegun(fi); if (f.human) EASY.turnNews(cu); }
  flash = { t, until: Date.now() + 1600 };
  if (!swift) rollToast(fi, t);
  if (f.human) { rollBanner(t, fi); SFX.play('turn'); if (!easyOn()) setTimeout(() => advise(f), 1400); }
  const up = f.human && !easyOn() && S.lastTrib && S.lastTrib.tr.up, who = up && personOf(f, 'ch').sh; // read now: a new game may start before the toast
  if (up) setTimeout(() => toast(`${who}’s standing army costs ${up} Food this turn.`), 2600);
  if (f.human) { busy = false; save(); renderAll(); if (easyOn()) EASY.myTurn(); return; }
  renderAll(); await wait(spd(swift ? 120 : 650)); if (S !== game) return;
  for (let n = 0; n < 60 && !S.over; n++) { const p = botStep(fi); if (p === null) break; botFlash = p; if (easyOn()) EASY.rivalMove(fi, p); if (friendsOn()) FRIENDS.rivalMove(fi); renderAll(); await wait(spd(swift ? EASY.rivalPause(p) : quickMove() ? 220 : 420)); if (easyOn()) await EASY.hold(); if (S !== game) return; }
  botFlash = -1;
  if (S.over || !nextTurn()) return finish();
  runTurn();
}
function endTurn() { if (!myTurn() && !(quiz && quizEnd)) return; SFX.play('click'); if (quizBeforeEnd(endTurnNow)) return; endTurnNow(); }
function endTurnNow() { if (!myTurn()) return; if (ONLINE) return onlineEndTurn(); if (!nextTurn()) return finish(); runTurn(); }
function act(fnc) { if (!myTurn()) return; fnc(); if (ONLINE) { onlineChanged(); if (S.over) return finish(); return renderAll(); } if (S.over) return finish(); save(); renderAll(); }
function finish() {
  if (friendsOn()) return FRIENDS.finish();
  busy = false; if (easyOn()) EASY.ended(); else if (!ONLINE) clearSave(); renderAll();
  const unlock = S.hi >= 0 && !S.laddered ? (S.laddered = 1, stepLadder()) : null;
  const rk = ranking(), o = S.over || { type: 'rounds' }, me = S.hi, epi = me >= 0 && typeof VOICE !== 'undefined' ? VOICE.epithet() : null;
  let head, sub, won = false;
  const land = MAPD.id === 'tur' ? 'Anatolia' : MAPD.name;
  if (o.type === 'defeat') { head = 'Your house has fallen'; sub = 'Every province you held is gone. Try a different council or a calmer start.'; }
  else if (o.type === 'domination') { won = o.fi === me; head = o.fi === me ? `${land} is yours` : `${S.f[o.fi].name} rule ${land}`; sub = o.fi === me ? 'You hold every capital on the map.' : 'They took every capital on the map.'; }
  else { const w = rk[0].i; won = w === me; head = w === me ? 'Victory on points' : `${S.f[w].name} win on points`; sub = `After ${S.maxRounds} rounds, the highest score takes it.`;
    // a tie on points is settled by who holds more land; say so, or the result looks arbitrary
    const tied = rk.filter(x => x.s.total === rk[0].s.total);
    if (easyOn()) sub = EASY.story(); // an easy game tells the story of the race instead
    if (tied.length > 1) sub += ` ${tied.map(x => x.i === me ? 'You' : S.f[x.i].name).join(' and ')} tied on ${rk[0].s.total}, so the house with more ${MAPD.units} wins${rk[0].s.prov === rk[1].s.prov ? ' (and they held the same number, so the first in the standings takes it)' : ''}.`; }
  const noRes = easyOn() && !R('research'); // easy games play without research, so its column would only show zeros
  const meF = me >= 0 ? S.f[me] : null, scene = campaignArt(MAPD.id, won ? 'victory' : 'defeat') || (won && meF ? houseScene(meF.fid, MAPD.id) : null) || (won ? campaignArt(MAPD.id, 'title') : null);
  const own = !!campaignArt(MAPD.id, won ? 'victory' : 'defeat');
  $('#over .box').innerHTML = `<div class="overhero ${won ? 'won' : 'lost'}${own ? ' own' : ''}">${scene ? artImg(scene, { cls: 'scene', fallback: `<span class="svgart">${mapArt(MAPD.id, 'o')}</span>`, eager: true }) : `<span class="svgart">${mapArt(MAPD.id, 'o')}</span>`}<div class="ovt">${meF ? crest(meF, 80) : ''}<div><span class="kicker">${won ? 'Triumph' : o.type === 'defeat' ? 'Defeat' : 'The campaign ends'}</span><h2>${esc(head)}</h2><p>${esc(sub)}</p></div></div></div>
  <table class="stack"><thead><tr><th>House</th><th class="n">${MAPD.units[0].toUpperCase() + MAPD.units.slice(1)}</th><th class="n">Markets</th><th class="n">Key</th><th class="n">Capitals</th>${noRes ? '' : '<th class="n">Research</th>'}<th>Regions</th><th class="n">Score</th></tr></thead><tbody>${rk.map(({ i, s }) => `<tr class="${i === me ? 'me' : ''}"><td>${fn(i)}</td><td class="n">${s.prov}</td><td class="n">${s.mk}</td><td class="n">${s.key}</td><td class="n">${s.cap}</td>${noRes ? '' : `<td class="n">${s.tech}${s.trees ? ` (+${s.trees * 3})` : ''}</td>`}<td>${s.regions.map(r => REG[r]).join(', ')}</td><td class="n"><b>${s.total}</b>${s.crown ? ` <span class="crpts" title="Holding the crown">crown +${s.crown}</span>` : ''}</td></tr>`).join('')}</tbody></table>
  <p class="mut">${S.stats.claim} ${MAPD.units} settled and ${S.stats.atk} battles fought, ${S.stats.cap} of them won by the attacker, and ${S.stats.rev} revolts.</p>
  ${me >= 0 && typeof VOICE !== 'undefined' && VOICE.ending(won) ? `<p class="ending">${esc(VOICE.ending(won))}</p>` : ''}
  ${epi ? `<p class="epithet">History will call your ruler <b>${esc(epi[0])}</b>, who ${esc(epi[1])}.</p>` : ''}
  ${unlock ? `<p class="unlock">New rule for your next campaign: <b>${esc(unlock.name)}</b>. ${esc(unlock.what[0].toUpperCase() + unlock.what.slice(1))}.</p>` : ''}
  <div class="btns">${easyOn() ? EASY.overButtons() : '<button data-act="again">Play again</button><button class="ghost" data-act="close">Look at the map</button>'}</div>`;
  $('#over').hidden = false;
  SFX.play(won ? 'victory' : 'defeat'); MUSIC.ended(won);
}
function save() { if (ONLINE) return; if (easyOn()) return EASY.save(); if (friendsOn()) return FRIENDS.save(); try { localStorage.setItem(SAVE, JSON.stringify(S)); localStorage.setItem('anatolia81.map', S.map); } catch (e) { } }
function loadSave() { try { const s = localStorage.getItem(SAVE); const o = s ? JSON.parse(s) : null; if (o && !o.map) o.map = 'tur'; if (o && !o.rules) o.rules = { unrest: true, research: true, diplo: true, events: true }; if (o && o.f) { if (o && o.f && !Array.isArray(o.rel) || (o && o.rel && o.rel.length !== o.f.length)) { o.rel = o.f.map(() => o.f.map(() => 0)); o.offers = []; o.cool = {}; o.since = {}; o.oid = 1; }
  o.f.forEach(f => { if (!f.ch) f.ch = 'locke'; f.tech = f.tech || {}; f.pin = f.pin || 0; f.pif = f.pif || 0; f.loans = f.loans || []; }); o.pv.forEach(v => { v.un = v.un || 0; }); if (o.stats && o.stats.rev == null) o.stats.rev = 0; } return o && !o.over && o.f && o.f[o.turn] && o.f[o.turn].human && MAPS[o.map] ? o : null; } catch (e) { return null; } }
function clearSave() { if (friendsOn()) return FRIENDS.clear(); try { localStorage.removeItem(SAVE); } catch (e) { } }
// the "Erase saved progress" button: forget the saved campaign (and the remembered country), and drop a live one
function eraseProgress() {
  $('#confirmErase').hidden = true; clearSave();
  try { localStorage.removeItem('anatolia81.map'); } catch (e) { }
  if (S && !S.over && !TITLE_PREVIEW && !ONLINE) { TITLE_PREVIEW = true; busy = false; preview(); }
  if (!$('#title').hidden) renderTitle();
  if (!$('#setup').hidden) renderSetup();
  toast('Saved progress erased. Next time the game starts fresh.');
}

// ---------- title screen ----------
// the big music switch: one in the top bar and one on the title screen, both showing whether the music is on.
// The choice is saved with the other settings, so it holds between visits.
function musicBtn(cls = '') {
  const on = !!CFG.music;
  return `<button class="musicbtn${cls ? ' ' + cls : ''}" data-act="music" aria-pressed="${on}" aria-label="${on ? 'Music is on. Turn the music off' : 'Music is off. Turn the music on'}" title="${on ? 'Turn the music off (M)' : 'Turn the music on (M)'}">${uic(on ? 'music' : 'musicoff', 20)}<span class="mlab">Music</span><b>${on ? 'On' : 'Off'}</b></button>`;
}
function syncMusic() {
  const on = !!CFG.music;
  document.querySelectorAll('.musicbtn').forEach(b => {
    b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Music is on. Turn the music off' : 'Music is off. Turn the music on');
    b.title = on ? 'Turn the music off (M)' : 'Turn the music on (M)';
    b.innerHTML = `${uic(on ? 'music' : 'musicoff', 20)}<span class="mlab">Music</span><b>${on ? 'On' : 'Off'}</b>`;
  });
  const h = $('#musicHint'); if (h && !on) h.hidden = true;
}
function toggleMusic() {
  CFG.music = !CFG.music; cfgSave(); MUSIC.setVolume(); syncMusic();
  toast(CFG.music ? 'Music on' : 'Music off. Press the Music button again to bring it back.');
  if (!$('#settings').hidden) renderSettings();
}
function renderTitle() {
  // the main menu is the same for every campaign: a quiet jade chart with a compass rose, not one country's painting
  const sv = loadSave(), inGame = S && !S.over && $('#setup').hidden && !TITLE_PREVIEW, n = Object.keys(MAPS).length;
  const box = $('#title');
  box.classList.remove('see-through');
  const live = TITLE3D.available();
  box.innerHTML = `<div class="tart neutral${live ? ' live' : ''}" aria-hidden="true">${live ? '' : titleChart()}</div><div class="tshade"></div>
  ${musicBtn('tmusic')}
  <div class="tcontent">
    <span class="kicker">A strategy game of ${["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][n] || n} countries</span>
    <h1 class="ttl">Vassalia</h1>
    <p class="tblurb">From Turkey’s 81 provinces to Japan’s 47 prefectures. Every province pays out its real product, so you learn the map by playing it.</p>
    <div class="tbtns">
      ${inGame ? `<button data-act="tclose">Return to the campaign</button>` : sv ? `<button data-act="resume">Continue: ${esc(MAPS[sv.map].name)}, round ${sv.round}</button>` : ''}
      <button class="${inGame || sv ? 'ghost' : ''}" data-act="newgame">New campaign</button>
      <span class="teasy"><button class="ghost" data-act="easy">Easy game</button><button class="ghost" data-act="watch">${uic('eye', 16)} Watch a game</button></span>
      <button class="ghost" data-fr="open">${uic('online', 18)} Play with friends</button>
      <button class="ghost" data-act="settings">Settings</button>
      <button class="ghost" data-act="tutor">${tutSeen() ? 'Replay the tutorial' : 'Play the tutorial'}</button>
      <button class="ghost" data-act="thelp">How to play</button>
    </div>
    ${inGame || sv ? `<button class="ghost danger erasebtn" data-act="erase">${uic('close', 14)} Erase saved progress</button>` : ''}
    <p class="tfoot mut small" id="musicHint"${MUSIC.debug().unlocked || !CFG.music ? ' hidden' : ''}>${uic('sound', 14)} Click anywhere or press a key to start the music. Browsers keep pages silent until then.</p>
  </div>`;
  // the living landscape (title3d.js) goes behind the menu; the engraved chart stays as the fallback
  if (live) { const tart = box.querySelector('.tart'); if (!TITLE3D.mount(tart)) { tart.classList.remove('live'); tart.innerHTML = titleChart(); } }
}
// the title background: a living chart. A jade sea chart with a gold compass rose whose rings turn slowly, a needle that
// sways, light drifting across, swells rolling under it, a ship's course being sailed and stars glinting on the graticule.
// Every layer is its own element, moved only by CSS transform and opacity, so the browser composites it without repainting.
let TITLE_CHART = '';
function titleChart() {
  if (TITLE_CHART) return TITLE_CHART;
  const VW = 1600, VH = 940, cx = 1180, cy = 470, L = [];
  for (let i = 1; i <= 9; i++) L.push(`<path d="M ${-200 + i * 190} -40 Q ${cx + (i * 190 - 200 - cx) * 0.55} ${cy} ${-200 + i * 190} 980" />`);
  for (let j = 1; j <= 6; j++) L.push(`<path d="M -40 ${j * 140 - 30} Q ${cx} ${cy + (j * 140 - 30 - cy) * 0.6} 1640 ${j * 140 - 30}" />`);
  // a compass layer is a square svg centred on the rose; R is its half-size in chart units
  const R = 450, pct = (v, of) => (v / of * 100).toFixed(3) + '%';
  const box = (r = R) => `left:${pct(cx - r, VW)};top:${pct(cy - r, VH)};width:${pct(2 * r, VW)};height:${pct(2 * r, VH)}`;
  const pts = (r1, r2, k, rot = 0) => Array.from({ length: k * 2 }, (_, i) => { const a = rot + i * Math.PI / k - Math.PI / 2, r = i % 2 ? r2 : r1; return `${(R + r * Math.cos(a)).toFixed(1)},${(R + r * Math.sin(a)).toFixed(1)}`; }).join(' ');
  const ring = (n, r1, r2, every, rlong) => Array.from({ length: n }, (_, i) => { const a = i * Math.PI * 2 / n, ri = i % every ? r1 : rlong; return `<line x1="${(R + ri * Math.cos(a)).toFixed(1)}" y1="${(R + ri * Math.sin(a)).toFixed(1)}" x2="${(R + r2 * Math.cos(a)).toFixed(1)}" y2="${(R + r2 * Math.sin(a)).toFixed(1)}" />`; }).join('');
  const sq = inner => `<svg viewBox="0 0 ${2 * R} ${2 * R}" width="100%" height="100%">${inner}</svg>`;
  // the four cardinal letters ride on the outer ring
  const card = ['N', 'E', 'S', 'W'].map((c, i) => { const a = i * Math.PI / 2 - Math.PI / 2, x = R + 336 * Math.cos(a), y = R + 336 * Math.sin(a) + 9; return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" transform="rotate(${i * 90} ${x.toFixed(1)} ${(y - 9).toFixed(1)})">${c}</text>`; }).join('');
  // swells: one period of a gentle wave, repeated across twice the width, so sliding it by half loops seamlessly
  const swell = (y, amp, per, n) => { let d = `M 0 ${y}`; for (let k = 0; k < n * 2; k++) { const x = k * per; d += ` C ${x + per * 0.25} ${y - amp} ${x + per * 0.25} ${y - amp} ${x + per * 0.5} ${y} S ${x + per * 0.75} ${y + amp} ${x + per} ${y}`; } return d; };
  const waves = (n, per, rows) => `<svg viewBox="0 0 ${per * n * 2} 200" preserveAspectRatio="none" width="100%" height="100%"><g fill="none" stroke="#e6c983" stroke-linecap="round">${rows.map(([y, a, o, w]) => `<path d="${swell(y, a, per, n)}" stroke-opacity="${o}" stroke-width="${w}"/>`).join('')}</g></svg>`;
  // a ship's course across the chart, sailed by a small gold light
  const course = 'M 120 820 C 420 760 560 600 820 640 S 1180 840 1420 700 S 1560 420 1500 260';
  const stars = [[375, 268], [565, 395], [755, 168], [945, 545], [1325, 120], [470, 690], [1515, 610], [660, 830]].map(([x, y], i) => `<i class="tstar" style="left:${pct(x, VW)};top:${pct(y, VH)};animation-delay:${(-i * 1.7).toFixed(1)}s"></i>`).join('');
  // the landscape: an engraved vignette along the foot of the chart, far ranges, a hill town, a headland with a lighthouse
  const LR = (k => () => (k = (k * 16807) % 2147483647) / 2147483647)(81);
  const ridge = (y0, amp, f1, f2, ph) => { const pts = []; for (let x = -20; x <= VW + 20; x += 10) pts.push([x, y0 - amp * (0.55 * Math.sin(x * f1 + ph) + 0.3 * Math.sin(x * f2 + ph * 2.3) + 0.15 * Math.sin(x * f2 * 3.1 + ph)) - amp * 0.4 * Math.max(0, Math.sin(x * f1 * 0.5 + ph * 0.7)) ** 3]); return pts; };
  const toPath = pts => 'M' + pts.map(p => p[0].toFixed(0) + ' ' + p[1].toFixed(1)).join(' L');
  const fillPath = pts => toPath(pts) + ` L${VW + 20} ${VH} L-20 ${VH} Z`;
  // hatching on the shaded (east) slopes, the way an engraver shades a range
  const hatch = (pts, len, gap, op) => { let d = ''; for (let i = 1; i < pts.length - 1; i++) { const [x, y] = pts[i], dy = pts[i + 1][1] - pts[i - 1][1]; if (dy > 4 && (i % gap) === 0) d += `M${x} ${(y + 4).toFixed(1)} l${(-len * 0.35).toFixed(1)} ${len.toFixed(1)} `; } return `<path d="${d}" stroke="#e6c983" stroke-opacity="${op}" stroke-width="1" fill="none"/>`; };
  const snow = pts => { let d = ''; for (let i = 2; i < pts.length - 2; i++) { const [x, y] = pts[i]; if (y < pts[i - 2][1] && y < pts[i + 2][1] && y < 545) d += `M${x - 16} ${(y + 14).toFixed(1)} L${x} ${y.toFixed(1)} L${x + 13} ${(y + 12).toFixed(1)} `; } return `<path d="${d}" stroke="#f3e6c2" stroke-opacity=".38" stroke-width="1.6" fill="none" stroke-linejoin="round"/>`; };
  // a mountain range: pointed peaks of random height and width over a gently rolling base
  const range = (y0, n, h0, h1, w0, w1, x0 = 560, x1 = VW + 40) => { const pk = Array.from({ length: n }, () => [x0 + LR() * (x1 - x0), h0 + LR() * (h1 - h0), w0 + LR() * (w1 - w0)]); const pts = []; for (let x = -20; x <= VW + 20; x += 8) { let y = 0; for (const [px, ph, pw] of pk) y = Math.max(y, ph * Math.max(0, 1 - Math.abs(x - px) / pw) ** 1.7); pts.push([x, y0 - y - 6 * Math.sin(x * 0.03) - 3 * Math.sin(x * 0.11)]); } return pts; };
  const far = range(655, 11, 110, 210, 120, 220), far2 = range(700, 14, 45, 105, 90, 160, 420), mid = ridge(740, 26, 0.0031, 0.009, 0.4);
  const cypress = (x, y, h) => `<path d="M${x} ${y} C${x - h * 0.16} ${y - h * 0.35} ${x - h * 0.1} ${y - h * 0.8} ${x} ${y - h} C${x + h * 0.1} ${y - h * 0.8} ${x + h * 0.16} ${y - h * 0.35} ${x} ${y} Z" fill="#061a14" stroke="#e6c983" stroke-opacity=".22" stroke-width=".8"/>`;
  const midY = x => { const i = Math.max(0, Math.min(mid.length - 1, Math.round((x + 20) / 10))); return mid[i][1]; };
  const trees = Array.from({ length: 26 }, () => { const x = Math.round(640 + LR() * 900); return cypress(x, midY(x) + 3, 16 + LR() * 22); }).join('');
  // a walled hill town: a curtain wall, towers, a domed hall and roofs climbing the slope
  const tx = 1385, ty = midY(1385) - 8;
  const town = `<g stroke="#e6c983" stroke-opacity=".42" stroke-width="1.1" fill="#082620">
    <path d="M${tx - 120} ${ty + 14} Q${tx} ${ty - 34} ${tx + 120} ${ty + 14} Z" stroke-opacity=".2"/>
    <path d="M${tx - 92} ${ty} V${ty - 22} H${tx + 92} V${ty}"/>
    ${[-92, -46, 0, 46, 92].map(dx => `<rect x="${tx + dx - 7}" y="${ty - 36}" width="14" height="36"/><path d="M${tx + dx - 9} ${ty - 36} L${tx + dx} ${ty - 50} L${tx + dx + 9} ${ty - 36} Z"/>`).join('')}
    <rect x="${tx - 26}" y="${ty - 58}" width="52" height="36"/><path d="M${tx - 22} ${ty - 58} A22 22 0 0 1 ${tx + 22} ${ty - 58} Z"/><path d="M${tx} ${ty - 80} V${ty - 90}"/>
    <rect x="${tx + 34}" y="${ty - 96}" width="9" height="74"/><path d="M${tx + 32} ${ty - 96} L${tx + 38.5} ${ty - 112} L${tx + 45} ${ty - 96} Z"/>
    ${[-70, -56, 54, 68].map((dx, k) => `<path d="M${tx + dx - 8} ${ty - 22} V${ty - 32 - k % 2 * 4} L${tx + dx} ${ty - 40 - k % 2 * 4} L${tx + dx + 8} ${ty - 32 - k % 2 * 4} V${ty - 22}"/>`).join('')}
  </g>`;
  const lights = [[-70, -27], [-56, -30], [54, -30], [68, -27], [-8, -40], [8, -40], [38, -60], [-40, -14], [40, -14]].map(([dx, dy], i) => `<i class="tlamp" style="left:${pct(tx + dx, VW)};top:${pct(ty + dy, VH)};animation-delay:${(-i * 1.3).toFixed(1)}s"></i>`).join('');
  // a headland with a lighthouse whose beam sweeps the sea
  const hx = 1540, hy = 790;
  const head = `<path d="M1460 ${hy + 40} L1468 ${hy + 6} Q1490 ${hy - 16} ${hx} ${hy - 22} Q1590 ${hy - 20} 1640 ${hy - 6} L1640 ${hy + 40} Z" fill="#05170f" stroke="#e6c983" stroke-opacity=".3" stroke-width="1"/>
    <g stroke="#e6c983" stroke-opacity=".5" stroke-width="1.1" fill="#082620"><path d="M${hx - 9} ${hy - 22} L${hx - 6} ${hy - 76} H${hx + 6} L${hx + 9} ${hy - 22} Z"/><rect x="${hx - 8}" y="${hy - 88}" width="16" height="12"/><path d="M${hx - 9} ${hy - 88} L${hx} ${hy - 98} L${hx + 9} ${hy - 88} Z"/></g>`;
  const shore = `<path d="M-20 832 L-20 786 Q50 784 120 790 Q180 796 230 812 L250 832 Z" fill="#05170f" stroke="#e6c983" stroke-opacity=".22" stroke-width="1"/>${cypress(50, 788, 44)}${cypress(84, 790, 34)}${cypress(118, 792, 52)}`;
  const land = (cls, body) => `<svg class="tlayer tland ${cls}" viewBox="0 0 ${VW} ${VH}" width="100%" height="100%">${body}</svg>`;
  const LAND = `<div class="tlayer tsun"></div>
    ${land('far', `<defs><linearGradient id="tfar" x1="0" y1="0" x2="0" y2="1"><stop offset=".35" stop-color="#19503f"/><stop offset=".72" stop-color="#0f3a2f"/><stop offset="1" stop-color="#0a2a21"/></linearGradient></defs>
      <path d="${fillPath(far)}" fill="url(#tfar)"/><path d="${toPath(far)}" fill="none" stroke="#e6c983" stroke-opacity=".34" stroke-width="1.2"/>${hatch(far, 18, 2, 0.16)}${snow(far)}`)}
    <div class="tlayer tmist m1"></div>
    ${land('far2', `<path d="${fillPath(far2)}" fill="#12402f"/><path d="${toPath(far2)}" fill="none" stroke="#e6c983" stroke-opacity=".28" stroke-width="1.1"/>${hatch(far2, 11, 3, 0.1)}`)}
    <div class="tlayer tmist m2"></div>
    ${land('mid', `<path d="${fillPath(mid)}" fill="#0a2c23"/><path d="${toPath(mid)}" fill="none" stroke="#e6c983" stroke-opacity=".28" stroke-width="1.2"/>${trees}${town}`)}
    <div class="tlayer tbeam" style="left:${pct(hx, VW)};top:${pct(hy - 82, VH)}"></div>
    ${land('near', head + shore)}
    ${lights}
    <div class="tlayer tbirds"><svg viewBox="0 0 120 40" width="100%" height="100%">${[[10, 22, 1], [34, 12, 0.8], [52, 26, 0.9], [76, 16, 0.7]].map(([x, y, k], i) => `<g class="tbird" style="animation-delay:${(-i * 0.37).toFixed(2)}s;transform-origin:${x}px ${y}px"><path d="M${x - 7 * k} ${y - 2 * k} Q${x - 3 * k} ${y - 5 * k} ${x} ${y} Q${x + 3 * k} ${y - 5 * k} ${x + 7 * k} ${y - 2 * k}" fill="none" stroke="#e6c983" stroke-opacity=".55" stroke-width="1.3" stroke-linecap="round"/></g>`).join('')}</svg></div>
    <div class="tlayer tship"><svg viewBox="0 0 60 50" width="100%" height="100%"><g stroke="#e6c983" stroke-opacity=".55" stroke-width="1.1" fill="#082620"><path d="M6 38 H54 L48 46 H12 Z"/><path d="M30 38 V6"/><path d="M31 8 Q46 18 31 34 Z"/><path d="M29 12 Q18 22 29 34 Z"/><path d="M30 6 L38 9 L30 11"/></g></svg></div>`;
  TITLE_CHART = `<div class="tstage">
    <svg class="tbase" viewBox="0 0 ${VW} ${VH}" width="100%" height="100%">
      <defs><radialGradient id="tglow" cx="72%" cy="48%" r="70%"><stop offset="0" stop-color="#14503f"/><stop offset=".55" stop-color="#0b2f25"/><stop offset="1" stop-color="#04140f"/></radialGradient></defs>
      <rect width="${VW}" height="${VH}" fill="url(#tglow)"/>
      <g fill="none" stroke="#e6c983" stroke-opacity=".07" stroke-width="1.2">${L.join('')}</g>
      <path d="${course}" fill="none" stroke="#e6c983" stroke-opacity=".16" stroke-width="1.6" stroke-dasharray="2 9" stroke-linecap="round"/>
      <circle cx="${cx}" cy="${cy}" r="430" fill="none" stroke="#c9a65b" stroke-opacity=".1" stroke-width="1.3"/>
    </svg>
    ${LAND}
    <div class="tlayer tlight"></div>
    <div class="tlayer tsea"><div class="tswell s1">${waves(4, 400, [[60, 9, 0.14, 1.4], [130, 7, 0.1, 1.2]])}</div><div class="tswell s2">${waves(5, 320, [[95, 6, 0.11, 1.2], [170, 5, 0.07, 1]])}</div></div>
    <div class="tlayer tcloud c1"></div><div class="tlayer tcloud c2"></div>
    <svg class="tlayer tvoyage" viewBox="0 0 ${VW} ${VH}" width="100%" height="100%"><circle r="4" fill="#f4dc9a"><animateMotion dur="38s" repeatCount="indefinite" path="${course}" keyPoints="0;1" keyTimes="0;1" calcMode="linear"/><animate attributeName="opacity" values="0;.9;.9;0" keyTimes="0;.06;.9;1" dur="38s" repeatCount="indefinite"/></circle><circle r="12" fill="#f4dc9a" opacity=".12"><animateMotion dur="38s" repeatCount="indefinite" path="${course}"/></circle></svg>
    ${stars}
    <div class="tlayer trose" style="${box()}">
      <div class="tglowc"></div>
      <div class="tring outer">${sq(`<g fill="none" stroke="#c9a65b" stroke-opacity=".24" stroke-width="1.3"><circle cx="${R}" cy="${R}" r="300"/><circle cx="${R}" cy="${R}" r="272"/>${ring(72, 292, 300, 6, 280)}</g><g fill="#c9a65b" fill-opacity=".36" font-family="Cinzel, serif" font-size="24" letter-spacing="3">${card}</g>`)}</div>
      <div class="tring inner">${sq(`<g fill="none" stroke="#c9a65b" stroke-opacity=".2" stroke-width="1.1"><circle cx="${R}" cy="${R}" r="120"/><circle cx="${R}" cy="${R}" r="206" stroke-dasharray="1 7"/>${ring(32, 114, 120, 4, 108)}</g>`)}</div>
      <div class="tring star">${sq(`<polygon points="${pts(170, 26, 4, Math.PI / 4)}" fill="none" stroke="#c9a65b" stroke-opacity=".16" stroke-width="1.3"/><polygon points="${pts(250, 34, 4)}" fill="#c9a65b" fill-opacity=".05" stroke="#c9a65b" stroke-opacity=".24" stroke-width="1.3"/>`)}</div>
      <div class="tring needle">${sq(`<polygon points="${R},${R - 236} ${R + 13},${R} ${R},${R + 18} ${R - 13},${R}" fill="#e6c983" fill-opacity=".28"/><polygon points="${R},${R + 236} ${R + 13},${R} ${R - 13},${R}" fill="#c9a65b" fill-opacity=".1"/><circle cx="${R}" cy="${R}" r="7" fill="#e6c983" fill-opacity=".45"/>`)}</div>
    </div>
  </div>`;
  return TITLE_CHART;
}
// a little parallax: the chart's layers lean away from the pointer, as if the light were moving over a real map
let TITLE_PX = 0;
function titleParallax(e) {
  if (TITLE_PX || document.documentElement.classList.contains('reduce')) return;
  TITLE_PX = requestAnimationFrame(() => { TITLE_PX = 0; const st = document.querySelector('#title .tstage'); if (!st) return; st.style.setProperty('--px', (e.clientX / innerWidth - 0.5).toFixed(3)); st.style.setProperty('--py', (e.clientY / innerHeight - 0.5).toFixed(3)); });
}
document.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !document.getElementById('title').hidden) titleParallax(e); }, { passive: true });
let TITLE_PREVIEW = true;
function showTitle() { renderTitle(); $('#title').hidden = false; }
// ---------- setup screen ----------
function renderSetup() {
  const sv = loadSave();
  $('#resume').innerHTML = sv ? `<div class="resume"><span>Unfinished ${esc(MAPS[sv.map].name)} campaign as the ${esc(sv.f[sv.hi].name)}, round ${sv.round} of ${sv.maxRounds}.</span><span class="rbtns"><button data-act="resume">Continue</button><button class="ghost danger" data-act="erase">Erase</button></span></div>` : '';
  const mArt = sceneFor(opt.map);
  $('#setupHero').innerHTML = mArt ? artImg(mArt, { cls: 'scene', fallback: `<span class="svgart">${mapArt(opt.map, 'h')}</span>`, eager: true }) : `<span class="svgart">${mapArt(opt.map, 'h')}</span>`;
  $('#setupTitle').textContent = MAPS[opt.map].title;
  $('#oMap').innerHTML = Object.values(MAPS).map(m => `<button class="opt mapopt" data-act="pmap" data-id="${m.id}" aria-pressed="${opt.map === m.id}"><span class="art" aria-hidden="true">${mapArt(m.id)}</span><b>${esc(m.name)}</b>${m.id === FIRST_MAP ? '<span class="firstmap">Good first map</span>' : ''}<span class="mut small">${m.p.length} ${m.units} · ${m.bots} rival${m.bots > 1 ? 's' : ''}</span><span class="more">${esc(m.blurb)}</span></button>`).join('');
  const cov = COVERS[opt.map], cm = MAPS[opt.map];
  $('#mapShow').innerHTML = cov ? `<figure class="gallery"><div class="frame"><img src="${cov}" alt="${esc(COVER_ALT[opt.map] || cm.name)}" loading="lazy" decoding="async"></div><figcaption><b>${esc(cm.name)}</b><span>${esc(cm.blurb)}</span><i>Painted by Will with Gemini, 2026</i></figcaption></figure>` : '';
  $('#oF').innerHTML = MAPS[opt.map].houses.map(f => `<button class="opt" data-act="pf" data-id="${f.id}" aria-pressed="${opt.fid === f.id}"><span class="art" aria-hidden="true">${houseArt(f, opt.map)}</span><b><i class="sw" style="background:${f.col};color:${f.col}"></i>${esc(f.name)}</b><span class="mut small">${esc(f.cap)}</span><span class="more">${esc(f.blurb)}</span></button>`).join('');
  const hf = MAPS[opt.map].houses.find(h => h.id === opt.fid) || MAPS[opt.map].houses[0], ha = sceneFor(opt.map, hf.id);
  $('#houseShow').innerHTML = `<div class="hsart">${ha ? artImg(ha, { cls: 'scene', fallback: `<span class="svgart">${houseArt(hf, opt.map)}</span>` }) : `<span class="svgart">${houseArt(hf, opt.map)}</span>`}</div><div class="hstext">${crest(hf, 60, opt.map)}<div><h4>${esc(hf.name)}</h4><span class="mut">Capital ${esc(hf.cap)}</span><p>${esc(hf.blurb)}</p></div></div>`;
  $('#setupIntro').textContent = `Every ${MAPS[opt.map].unit} pays out its real product, so you learn the map by playing it. ${matchMedia('(hover: none)').matches ? 'Tap' : 'Hover over'} a card for details.`;
  const CO = council(opt.map);
  const khal = `+1 to attack and defence while you hold ${Math.max(5, Math.round(MAPS[opt.map].p.length / 6))} or fewer ${MAPS[opt.map].units}.`;
  const art = (seat, x) => { const a = portraitFor(x.name, 'card'), fb = fallbackArt(seatArt(seat, x), 'character', x.name); return a ? `<span class="art portrait" aria-hidden="true" data-char="${charId(x.name)}">${artImg(a, { alt: false, fallback: fb })}</span>` : `<span class="art" aria-hidden="true">${fb}</span>`; };
  const grouped = (list, act, cur, seat) => {
    const base = list.filter(x => !x.late), sel = findP(base, cur) || base[0];
    const card = x => `<button class="opt" data-act="${act}" data-id="${x.k}" aria-pressed="${x.k === sel.k}">${art(seat, x)}<b>${esc(x.name)}</b><span class="mut small">${esc(x.ab)}</span><span class="more"><b>${x.id === 'khaldun' ? khal : x.tx}</b><br>${esc(x.bio)}</span></button>`;
    return base.map(card).join('');
  };
  opt.treas = (findP(CO.treas.filter(x => !x.late), opt.treas) || CO.treas[0]).k; opt.chan = (findP(CO.ch.filter(x => !x.late), opt.chan) || CO.ch[0]).k;
  $('#oT').innerHTML = grouped(CO.treas, 'pt', opt.treas, 'treas');
  $('#oM').innerHTML = CO.marsh.map(m => `<button class="opt" data-act="pm" data-id="${m.id}" aria-pressed="${opt.marsh === m.id}">${art('marsh', m)}<b>${esc(m.name)}</b><span class="mut small">${m.ab}</span><span class="more"><b>${m.tx}</b><br>${esc(m.bio)}</span></button>`).join('');
  $('#oC').innerHTML = grouped(CO.ch, 'pc', opt.chan, 'ch');
  $('#oR').innerHTML = `<div class="seg"><button class="chip" data-act="rscholar" aria-pressed="${scholarOn}">Scholar mode: questions as you play</button>${[['unrest', 'Unrest and revolts'], ['research', 'Research trees'], ['diplo', 'Diplomacy'], ['events', 'Events on a 7'], ['cunning', 'Cunning rivals'], ['crises', 'Historical moments']].map(([k, l]) => `<button class="chip" data-act="rtog" data-k="${k}" aria-pressed="${opt.rules[k]}">${l}</button>`).join('')}</div>${level < LADDER.length ? `<p class="mut small ladder">New to Vassalia? Your first games keep to the core rules: settle land, build, and fight. Each campaign you finish switches on one more rule. Next up: <b>${esc(LADDER[level][1])}</b>, where ${esc(LADDER[level][2])}. You can switch any rule on or off here yourself.</p>` : ''}`;
  $('#oG').innerHTML = `<div class="seg"><span class="lbl">Length</span>${[[12, 'Short · 12 rounds'], [20, 'Standard · 20 rounds']].map(([n, l]) => `<button class="chip" data-act="len" data-n="${n}" aria-pressed="${opt.rounds === n}">${l}</button>`).join('')}</div>
  <div class="seg"><span class="lbl">Rival bots</span>${Object.entries(DIFF).filter(([k]) => k !== 'gentle').map(([k, d]) => `<button class="chip" data-act="dif" data-id="${k}" aria-pressed="${opt.diff === k}">${d.name}</button>`).join('')}</div>`;
}
function centreOn(p) {
  if (p < 0 || !P[p]) return;
  if (V3.on) return V3.focus(p);
  const sc = $('.mapscroll'), dpr = devicePixelRatio || 1; sc.scrollLeft = (P[p].lx + 0.5) * Cpx - sc.clientWidth / 2; sc.scrollTop = (P[p].ly + 0.5) * Cpx - sc.clientHeight / 2;
}
function preview() { if (quiz) closeQuiz(); const keep = RNG; setMap(opt.map); newGame({ map: opt.map, fid: opt.fid, treas: opt.treas, marsh: opt.marsh, chan: opt.chan, rounds: opt.rounds, rules: opt.rules }); RNG = keep; S.sel = -1; resize(); renderAll(); }
function resumeSave() {
  const sv = loadSave(); if (!sv) return false; leaveEasy();
  setMap(sv.map); S = sv; TITLE_PREVIEW = false; logSeen = null; $('#setup').hidden = true; $('#title').hidden = true; busy = false; resize(); if (V3.on) V3.reset(); renderAll(); centreOn(S.f[S.hi].cap); toast(`Welcome back · round ${S.round}, your turn`);
  return true;
}
// the tutorial (guide.js) needs a game on the board. It never throws away progress: it runs on the campaign you are
// playing, or on your saved one; only with neither does it start a fresh campaign, against relaxed rivals.
// leaving an easy game for the full one: stop Watch and bring back the player's Scholar setting
function leaveEasy() { if (typeof EASY !== 'undefined') EASY.quiet(); try { const v = localStorage.getItem('anatolia81.scholarOn'); scholarOn = v === null ? true : v === '1'; } catch (e) { } }
function startTutorial() {
  if (ONLINE) return toast('The tutorial is for games on this computer. Leave the online game first.');
  GUIDE.close(); sideTab = null; renderTabs(); $('#settings').hidden = true;
  if (S && !S.over && !TITLE_PREVIEW) { $('#title').hidden = true; return GUIDE.begin(); }
  if (resumeSave()) return GUIDE.begin();
  const keep = opt.diff; opt.diff = 'relaxed';
  try { begin(true); } finally { opt.diff = keep; }
}
function begin(tutorial) {
  leaveEasy();
  GUIDE.close(); closeQuiz(); setMap(opt.map); newGame(opt); S.sel = -1; TITLE_PREVIEW = false;
  try { localStorage.setItem('anatolia81.map', opt.map); } catch (e) { }
  $('#setup').hidden = true; $('#over').hidden = true; $('#title').hidden = true;
  resize(); renderAll(); if (V3.on) { V3.reset(); V3.zoomBy(0.62); } centreOn(S.f[S.hi].cap);
  if (CFG.intro && !tutorial) { busy = true; renderHeader(); showIntro(); } else { runTurn(); if (tutorial) GUIDE.begin(); else GUIDE.auto(); }
}
// ---------- historical moments: the card that waits for your answer (rules in chronicle.js) ----------
let crisisShown = null; // { key, result } while the card is up
const crisisArt = (c, mid) => artFor('event', `${mid}-${c.id}`, 'image', mid) || eventArt(mid, c.art) || campaignArt(mid, 'title');
function renderCrisis() {
  const el = $('#crisis'); if (!el) return;
  const q = S && S.crisis, mine = q && q.fi === S.hi && S.turn === S.hi && !busy && !S.over;
  if (!mine && !(crisisShown && crisisShown.result)) { if (!el.hidden) el.hidden = true; crisisShown = null; return; }
  const c = crisisById(mine ? q.id : crisisShown.result.id); if (!c) { el.hidden = true; return; }
  const key = mine ? `${S.round}:${q.id}:${q.p}` : 'r:' + crisisShown.result.id;
  if (crisisShown && crisisShown.key === key && !el.hidden) return;
  const first = !crisisShown || crisisShown.key !== key;
  crisisShown = { key, result: mine ? null : crisisShown.result };
  const p = mine ? q.p : crisisShown.result.p, f = S.f[S.hi], a = crisisArt(c, MAPD.id), tone = crisisGood(c) ? 'good' : 'bad';
  // told where it happened; when that place isn't yours, the moment reaches your own province instead
  const home = !c.at || !c.at.length || c.at.includes(P[p].n), where = home ? P[p].n : c.at[0];
  const txt = esc(c.t).replace('{p}', `<b>${esc(where)}</b>`) + (home ? '' : ` ${tone === 'good' ? 'The same chance now comes to' : 'The same trouble now reaches'} <b>${esc(P[p].n)}</b>.`);
  let body;
  if (mine) {
    body = `<div class="copts">${c.o.map((o, k) => { const ok = crisisCanPay(S.hi, o.fx); return `<button class="ghost copt" data-act="crisis" data-k="${k}" ${ok ? '' : 'disabled'}><b>${esc(o.t)}</b><span>${esc(o.d)}</span><span class="fxs">${crisisFxText(S.hi, o.fx, p).map(x => `<i class="fxc${x.bad ? ' bad' : ''}${x.odds ? ' odds' : ''}">${esc(x.t)}</i>`).join('')}${ok ? '' : '<i class="fxc bad">you can’t afford this</i>'}</span></button>`; }).join('')}</div>`;
  } else {
    const r = crisisShown.result, o = c.o[r.k];
    body = `<div class="cresult"><span class="kicker">You chose</span><h3>${esc(o.t)}</h3>${r.luck ? `<p>${esc(r.luck)}</p>` : ''}${r.out.length ? `<p class="fxs">${r.out.map(t => `<i class="fxc">${esc(t)}</i>`).join('')}</p>` : ''}</div><div class="btns"><button data-act="crisisok">Continue</button></div>`;
  }
  $('#crisis .box').innerHTML = `<div class="introart">${a ? artImg(a, { cls: 'scene', eager: true, fallback: `<span class="svgart">${mapArt(MAPD.id, 'i')}</span>` }) : `<span class="svgart">${mapArt(MAPD.id, 'i')}</span>`}</div>
  <div class="introbody crisisbody ${tone}"><span class="kicker">A moment in history · ${esc(c.y)}</span><h2 id="crisisH">${esc(c.n)}</h2><p>${txt}</p>${mine ? `<p class="mut small">The choice is yours. Your turn goes on once you have chosen.</p>` : ''}${body}</div>`;
  el.hidden = false;
  if (first && mine) SFX.play(tone === 'bad' ? 'revolt' : 'research');
  setTimeout(() => { const b = el.querySelector(mine ? '.copt:not(:disabled)' : '[data-act="crisisok"]'); if (b) b.focus(); }, 30);
}
function chooseCrisis(k) {
  if (!crisisPending(S.hi) || S.turn !== S.hi || busy) return;
  const q = S.crisis; if (!crisisChoose(S.hi, k)) { SFX.play('deny'); return; }
  SFX.play('click');
  crisisShown = { key: null, result: { ...S.lastCrisis, id: q.id, p: q.p } };
  if (ONLINE) { onlineChanged(); if (S.over) return finish(); return renderAll(); }
  if (S.over) return finish();
  save(); renderAll();
}

// ---------- campaign introduction (skippable; off in Settings) ----------
function showIntro() {
  const f = S.f[S.hi], a = houseScene(f.fid, MAPD.id) || campaignArt(MAPD.id, 'title'), cap = P[f.cap].n, keys = KEYC.map(k => P[k].n);
  // "The Ottomans of Bursa" reads well; "The Wessex of Hampshire" doesn't, so only a people's name (a plural) gets it
  const people = isPeople(f.name), plain = people && !/ of /.test(f.name);
  const box = $('#intro .box');
  box.innerHTML = `<div class="introart">${a ? artImg(a, { cls: 'scene', fallback: `<span class="svgart">${houseArt(f, MAPD.id)}</span>`, eager: true }) : `<span class="svgart">${mapArt(MAPD.id, 'i')}</span>`}</div>
  <div class="introbody"><div class="ih">${crest(f, 84)}<div><span class="kicker">${esc(MAPD.title)} · ${S.maxRounds} rounds${plain ? '' : ` · from ${esc(cap)}`}</span><h2>${plain ? `The ${esc(f.name)} of ${esc(cap)}` : people ? `The ${esc(f.name)}` : esc(f.name)}</h2></div></div>
  <p>${esc(f.blurb)}</p>
  <p class="mut">Rivals: ${S.f.filter((x, i) => i !== S.hi).map(x => `<span class="fn"><i style="background:${x.col}"></i>${esc(x.name)}</span>`).join(' ')}</p>
  ${typeof VOICE !== 'undefined' && VOICE.tip() ? `<p class="introtip"><b>Tip</b> ${esc(VOICE.tip())}</p>` : ''}
  <p class="mut">Win by holding every capital on the map once each one has settled, or by leading on points after round ${S.maxRounds}. Key ${MAPD.units}: ${esc(keys.join(', '))}.</p>
  <div class="introcouncil">${councilOf(S.hi).map(([seat, x]) => `<div>${medal(x, seat, 64)}<span><em>${SEATN[seat]}</em><b>${esc(x.name)}</b><small>${esc(x.ab)}</small></span></div>`).join('')}</div>
  <div class="btns"><button data-act="introgo" autofocus>Take command</button><label class="chk"><input type="checkbox" id="introSkip" ${CFG.intro ? '' : 'checked'}> Skip this next time</label></div></div>`;
  $('#intro').hidden = false;
  setTimeout(() => { const b = box.querySelector('[data-act="introgo"]'); if (b) b.focus(); }, 30);
}

// ---------- settings ----------
function renderSettings() {
  const seg = (k, opts, cur) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button class="chip" data-act="cfg" data-k="${k}" data-v="${v}" aria-pressed="${cur === v}">${l}</button>`).join('')}</div>`;
  const dbg = V3.on && window.__v3 ? window.__v3() : null;
  $('#settings .box').innerHTML = `<div class="shead"><h2>Settings</h2><button class="ghost x" data-act="setclose" aria-label="Close settings">${uic('close', 20)}</button></div>
  <h3 class="orn">Board</h3>
  <label class="srow"><span>Board</span>${V3.ok ? seg('board', [['3d', 'Living world (3D)'], ['2d', 'Flat atlas (2D)']], V3.on ? '3d' : '2d') : '<span class="mut">This browser has no WebGL, so the flat atlas is used.</span>'}</label>
  <label class="srow"><span>Map view</span>${seg('view', [['immersive', 'Immersive'], ['political', 'Political colours']], CFG.view)}</label>
  <label class="srow"><span>Quality</span>${seg('quality', [['auto', `Auto (${autoQuality()})`], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']], CFG.quality)}</label>
  <p class="small mut">Low turns off shadows, ships and smoke, paints the ground at lower resolution and plants fewer trees. High is for desktops with a dedicated graphics card.</p>
  <label class="srow"><span>Names</span>${seg('labels', [['auto', 'Capitals, then more as you zoom'], ['all', 'Every name'], ['few', 'Capitals only']], showNames ? 'all' : CFG.labels)}</label>
  <label class="srow"><span>Overlays</span><span class="seg"><button class="chip" data-act="cfgb" data-k="minimap" aria-pressed="${CFG.minimap}">Minimap</button><button class="chip" data-act="cfgb" data-k="chronicle" aria-pressed="${CFG.chronicle}">Recent events</button></span></label>
  <h3 class="orn">Motion and sound</h3>
  <label class="srow"><span>Motion</span>${seg('motion', [['system', `Follow system (${sysReduce ? 'reduced' : 'full'})`], ['reduce', 'Reduced'], ['full', 'Full']], CFG.motion)}</label>
  <label class="srow"><span>Sound</span><span class="seg"><button class="chip" data-act="cfgb" data-k="sound" aria-pressed="${CFG.sound}">${uic('sound', 16)} Sound effects</button><button class="chip" data-act="cfgb" data-k="ambience" aria-pressed="${CFG.ambience}" ${CFG.sound ? '' : 'disabled'}>Wind and surf</button></span></label>
  <label class="srow"><span>Effects volume</span><input type="range" min="0" max="1" step="0.05" value="${CFG.volume}" id="vol" aria-label="Sound effects volume" ${CFG.sound ? '' : 'disabled'}></label>
  <label class="srow"><span>Music</span><span class="seg"><button class="chip" data-act="cfgb" data-k="music" aria-pressed="${CFG.music}">${uic('sound', 16)} Soundtrack</button></span></label>
  <label class="srow"><span>Music volume</span><input type="range" min="0" max="1" step="0.05" value="${CFG.musicVolume}" id="mvol" aria-label="Music volume" ${CFG.music ? '' : 'disabled'}></label>
  <p class="small mut">Sound effects are synthesised in the browser. The soundtrack is ${MUSIC.total} recorded pieces, with music of its own for every country (${MUSIC.available()} of ${MUSIC.total} available)${MUSIC.nowPlaying() ? `; now playing <i>${esc(MUSIC.nowPlaying())}</i>` : ''}. Press M to mute or unmute the music. Nothing plays until you click or press a key.</p>
  <h3 class="orn">Play</h3>
  <label class="srow"><span>Bots</span><span class="seg"><button class="chip" data-act="cfgfast" aria-pressed="${fast}">Fast bots</button></span></label>
  <label class="srow"><span>Introduction</span><span class="seg"><button class="chip" data-act="cfgb" data-k="intro" aria-pressed="${CFG.intro}">Show the campaign introduction</button><button class="chip" data-act="cfgb" data-k="guide" aria-pressed="${CFG.guide}">Guided tour in each new country</button></span></label>
  <h3 class="orn">Artwork</h3>${(() => { const c = artCoverage(), N = { character: 'Characters', house: 'Houses', campaign: 'Campaigns', event: 'Events', research: 'Research', resource: 'Resources' };
    return `<p class="small mut">${c.by.character.total} historical characters across ${c.roster} council places. Painted art is used wherever it exists; everything else shows the game's drawn emblems and banners, which are marked as drawn.</p><table class="artcov"><thead><tr><th>Kind</th><th class="n">Final</th><th class="n">Concept</th><th class="n">Drawn only</th></tr></thead><tbody>${Object.entries(c.by).map(([k, b]) => `<tr><td>${N[k] || k}${b.broken ? ` <span class="badge">${b.broken} file${b.broken > 1 ? 's' : ''} failed to load</span>` : ''}<details><summary class="small">Still drawn (${b.missing.length})</summary><ul class="artmiss">${b.missing.map(n => `<li>${esc(n)}</li>`).join('')}</ul></details></td><td class="n">${b.final}</td><td class="n">${b.concept}</td><td class="n">${b.fallback}</td></tr>`).join('')}</tbody></table>`; })()}
  ${dbg ? `<p class="small mut diag">Diagnostics: ${dbg.calls} draw calls, ${(dbg.tris / 1000).toFixed(0)}k triangles, board built in ${dbg.buildMs} ms, ${dbg.ships} ships, pixel ratio ${dbg.renderer.getPixelRatio()}.</p>` : ''}`;
}
function setCfg(k, v) {
  CFG[k] = v; cfgSave();
  if (k === 'board') { set3d(v === '3d'); }
  if (k === 'view') { V3.setView(v); $('#tView').setAttribute('aria-pressed', v === 'political'); paint(); }
  if (k === 'quality') V3.setQuality();
  if (k === 'labels') { showNames = v === 'all'; $('#tNames').setAttribute('aria-pressed', showNames); LBL.refresh(); }
  if (k === 'motion') { applyMotion(); V3.motion(); }
  if (k === 'sound' || k === 'volume' || k === 'ambience') { SFX.setVolume(); if (k === 'ambience') SFX.ambience(v); }
  if (k === 'music' || k === 'musicVolume') { MUSIC.setVolume(); syncMusic(); }
  if (k === 'minimap') MINI.reset();
  if (k === 'chronicle' && S) renderLog();
  renderSettings();
}

// ---------- labels: names placed on the map with zoom-dependent detail and no overlaps ----------
const LBL = (() => {
  let layer = null, els = [], meta = [], area = [], maxA = 1, lastSig = [];
  function build() {
    layer = $('#labels'); if (!layer || !P) return; layer.innerHTML = '';
    const cells = new Array(NP).fill(0); for (let k = 0; k < W * H; k++) if (G[k] > 0) cells[G[k] - 1]++;
    maxA = Math.max(...cells); area = cells.map(c => Math.sqrt(c / maxA));
    els = P.map((p, i) => { const d = document.createElement('div'); d.className = 'lb'; d.dataset.p = i; layer.appendChild(d); return d; });
    meta = P.map(() => ({ w: 0, h: 0, on: false, x: -1e4, y: -1e4 })); lastSig = [];
    content();
  }
  function content() {
    if (!S || !els.length || els.length !== NP || S.pv.length !== NP || S.map !== MAPD.id) return;
    for (let i = 0; i < NP; i++) {
      const v = S.pv[i], cap = isCap(i), key = isKey(i), own = v.o >= 0 ? S.f[v.o] : null;
      const sig = [v.o, cap, key, P[i].n, i === S.sel].join('|'); if (lastSig[i] === sig) continue; lastSig[i] = sig;
      const e = els[i]; e.className = 'lb' + (cap ? ' cap' : key ? ' key' : '') + (own ? ' own' : '') + (i === S.sel ? ' sel' : '') + (meta[i].on ? ' on' : '');
      e.style.setProperty('--c', own ? own.col : '#8b8475');
      e.innerHTML = cap && own ? `<i class="sh"></i><span>${esc(P[i].n)}</span>` : key ? `<span>★ ${esc(P[i].n)}</span>` : `<span>${esc(P[i].n)}</span>`;
      meta[i].w = 0;
    }
  }
  function prio(i, zf) {
    if (i === S.sel) return 1000; if (i === hoverP) return 950;
    if (isCap(i)) return 800 + area[i]; if (isKey(i)) return 700 + area[i];
    if (CFG.labels === 'few' && !showNames) return -1;
    if (showNames) return 100 + area[i] * 100;
    const need = 2.5 - area[i] * 1.35; return zf >= need ? 100 + area[i] * 100 : -1;
  }
  function place(proj, zf) {
    if (!layer || !S || els.length !== NP || S.pv.length !== NP || S.map !== MAPD.id) return;
    const Wd = layer.clientWidth, Hd = layer.clientHeight, cand = [];
    for (let i = 0; i < NP; i++) { const pr = prio(i, zf); if (pr < 0) { hide(i); continue; } const p = proj(i); if (!p) { hide(i); continue; } cand.push([pr, i, p]); }
    cand.sort((a, b) => b[0] - a[0]);
    // measure new or changed labels in one batch
    for (const [, i] of cand) if (!meta[i].w) { const r = els[i].getBoundingClientRect(); meta[i].w = r.width || 60; meta[i].h = r.height || 18; }
    const taken = [];
    for (const [pr, i, p] of cand) {
      const m = meta[i], x = Math.round(p[0] - m.w / 2), y = Math.round(p[1] + (V3.on ? 12 : 4));
      if (x < 4 || y < 60 || x + m.w > Wd - 4 || y + m.h > Hd - 4) { hide(i); continue; }
      const pad = 3, hit = taken.some(t => x < t[0] + t[2] + pad && x + m.w + pad > t[0] && y < t[1] + t[3] + pad && y + m.h + pad > t[1]);
      if (hit && pr < 950) { hide(i); continue; }
      taken.push([x, y, m.w, m.h]);
      if (m.x !== x || m.y !== y) { els[i].style.transform = `translate(${x}px,${y}px)`; m.x = x; m.y = y; }
      if (!m.on) { els[i].classList.add('on'); m.on = true; }
    }
  }
  function hide(i) { if (meta[i] && meta[i].on) { els[i].classList.remove('on'); meta[i].on = false; } }
  function refresh() { lastSig = []; content(); if (V3.on) V3.sync(); else paint(); }
  return { build, content, place, refresh };
})();

// ---------- minimap: the same grid as the flat atlas, in political colours, with the view box ----------
const MINI = (() => {
  let c, g, v, gv, s = 1, sig = '';
  function reset() { sig = ''; const box = $('#minimap'); if (box) box.hidden = !CFG.minimap; if (P && S) draw(); }
  function draw() {
    const box = $('#minimap'); if (!box || !CFG.minimap || !S || !G || S.pv.length !== NP || S.map !== MAPD.id) return;
    c = $('#mini'); v = $('#miniView'); g = c.getContext('2d'); gv = v.getContext('2d');
    const bw = 208, bh = 124; s = Math.min(bw / W, bh / H); const w = Math.round(W * s), h = Math.round(H * s), dpr = Math.min(2, devicePixelRatio || 1);
    let k = S.pv.map(p => p.o).join(',') + S.map + S.sel;
    if (c.width !== w * dpr || c.height !== h * dpr) { for (const el of [c, v]) { el.width = w * dpr; el.height = h * dpr; el.style.width = w + 'px'; el.style.height = h + 'px'; } sig = ''; }
    if (k === sig) { view(); return; } sig = k;
    const t = document.createElement('canvas'); t.width = W; t.height = H; const tx = t.getContext('2d'), im = tx.createImageData(W, H);
    const cols = S.f.map(f => hex(f.col));
    for (let i = 0; i < W * H; i++) { const q = G[i]; let cc; if (q === 0) cc = [36, 74, 104]; else if (q < 0) cc = [110, 104, 92]; else { const o = S.pv[q - 1].o; cc = o >= 0 ? cols[o] : [224, 210, 176]; if (OTH && OTH[i]) cc = mix(cc, BLK, 0.35); if (q - 1 === S.sel) cc = [255, 215, 115]; } im.data.set([cc[0], cc[1], cc[2], 255], i * 4); }
    tx.putImageData(im, 0, 0); g.imageSmoothingEnabled = false; g.clearRect(0, 0, c.width, c.height); g.drawImage(t, 0, 0, c.width, c.height);
    view();
  }
  function view() {
    if (!gv || !CFG.minimap || !S || S.map !== MAPD.id) return; const dpr = Math.min(2, devicePixelRatio || 1); gv.clearRect(0, 0, v.width, v.height);
    let pts = null;
    if (V3.on) pts = V3.footprint();
    else { const r = cv.getBoundingClientRect(), wr = $('#mapwrap').getBoundingClientRect(); const x0 = (wr.left - r.left) / r.width * W, y0 = (wr.top - r.top) / r.height * H, x1 = (wr.right - r.left) / r.width * W, y1 = (wr.bottom - r.top) / r.height * H; pts = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; }
    if (!pts) return;
    gv.save(); gv.scale(dpr, dpr); gv.beginPath(); pts.forEach(([x, z], i) => { const X = Math.max(-5, Math.min(W * s + 5, x * s)), Y = Math.max(-5, Math.min(H * s + 5, z * s)); i ? gv.lineTo(X, Y) : gv.moveTo(X, Y); }); gv.closePath();
    gv.fillStyle = 'rgba(245,231,200,.12)'; gv.fill(); gv.strokeStyle = '#f5e7c8'; gv.lineWidth = 1.4; gv.stroke(); gv.restore();
  }
  function click(e) {
    const r = $('#mini').getBoundingClientRect(), gx = (e.clientX - r.left) / r.width * W, gz = (e.clientY - r.top) / r.height * H;
    if (V3.on) V3.focus(-1, gx, gz); else { const sc = $('.mapscroll'), dpr = devicePixelRatio || 1; sc.scrollLeft = gx * Cpx - sc.clientWidth / 2; sc.scrollTop = gz * Cpx - sc.clientHeight / 2; view(); }
  }
  return { reset, draw, view, click };
})();
window.LBL = LBL; window.MINI = MINI; // the 3D board calls these when the camera moves

// ---------- clicks ----------
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act, p = +b.dataset.p;
  if (a === 'sel') { S.sel = p; renderAll(); centreOn(p); }
  else if (a === 'desel') { S.sel = -1; renderCard(); paint(); }
  else if (a === 'claim') act(() => doClaim(S.hi, p));
  else if (a === 'tclaim') act(() => { if (tryAfford(S.hi, claimCost(S.hi))) doClaim(S.hi, p); });
  else if (a === 'tmarket') act(() => { if (tryAfford(S.hi, marketCost(S.hi))) doMarket(S.hi, p); });
  else if (a === 'trecruit') act(() => { if (tryAfford(S.hi, recruitCost(S.hi))) doRecruit(S.hi, p); });
  else if (a === 'recruit') act(() => doRecruit(S.hi, p));
  else if (a === 'market') act(() => doMarket(S.hi, p));
  else if (a === 'move') act(() => { if (doMove(S.hi, +b.dataset.from, +b.dataset.to, +b.dataset.k)) SFX.play('march'); S.sel = +b.dataset.to; });
  else if (a === 'attack') act(() => { const r = doAttack(S.hi, +b.dataset.from, +b.dataset.to); if (r) { SFX.play('battle'); MUSIC.combat(); const rep = !easyOn() && VOICE.report(r); if (rep) setTimeout(() => herald('A messenger reports', rep, r.won ? '#c9a65b' : '#7a1f1f', r.won ? 'war' : 'war bad'), 1800); toast(r.won ? `Victory · ${P[r.to].n} is yours but unsettled for ${S.pv[r.to].un} turns (lost ${r.lostA}, destroyed ${r.lostD})` : `Repelled at ${P[r.to].n} · lost ${r.k}, destroyed ${r.lostD}`); S.sel = r.won ? r.to : r.from; } });
  else if (a === 'tech') act(() => doResearch(S.hi, b.dataset.id));
  else if (a === 'pnap' || a === 'ptrade') { const j = +b.dataset.j; act(() => dipToast(j, propose(S.hi, j, a === 'pnap' ? 'nap' : 'trade'))); }
  else if (a === 'pbreak') { const j = +b.dataset.j; if (breakArm !== j) { breakArm = j; renderDiplo(); return; } breakArm = -1; act(() => { if (breakPact(S.hi, j)) toast(`You broke your pact with ${S.f[j].name}. Others will not trust you for a while.`); }); }
  else if (a === 'oyes' || a === 'ono') act(() => { const r = answerOffer(S.hi, +b.dataset.id, a === 'oyes'); if (!r.ok) toast(r.why); });
  else if (a === 'pswap') { const j = swapF.to >= 0 ? swapF.to : S.f.findIndex((x, k) => k !== S.hi && x.alive); if (swapF.gr === swapF.wr) return toast('Pick two different goods.'); act(() => dipToast(j, offerSwap(S.hi, j, { [swapF.gr]: swapF.gn }, { [swapF.wr]: swapF.wn }))); }
  else if (a === 'loan') act(() => { if (doLoan(S.hi)) SFX.play('coin'); });
  else if (a === 'rtab') { rtab = b.dataset.t; renderResearch(); }
  else if (a === 'give') { trGive = b.dataset.r; if (trGet === trGive) trGet = RES.find(x => x !== trGive); renderTrade(); }
  else if (a === 'get') { trGet = b.dataset.r; renderTrade(); }
  else if (a === 'trade') act(() => { if (doTrade(S.hi, trGive, trGet)) SFX.play('trade'); });
  else if (a === 'pf') { opt.fid = b.dataset.id; renderSetup(); }
  else if (a === 'pmap') { opt.map = b.dataset.id; opt.fid = opt.map + '0'; preview(); renderSetup(); }
  else if (a === 'pt') { opt.treas = b.dataset.id; renderSetup(); }
  else if (a === 'pm') { opt.marsh = b.dataset.id; renderSetup(); }
  else if (a === 'pc') { opt.chan = b.dataset.id; renderSetup(); }
  else if (a === 'len') { opt.rounds = +b.dataset.n; renderSetup(); }
  else if (a === 'dif') { opt.diff = b.dataset.id; renderSetup(); }
  else if (a === 'rtog') { const k = b.dataset.k; opt.rules[k] = !opt.rules[k]; try { localStorage.setItem('anatolia81.rules', JSON.stringify(opt.rules)); } catch (e) { } renderSetup(); }
  else if (a === 'begin') { SFX.play('turn'); begin(); }
  else if (a === 'resume') { if (!resumeSave()) renderSetup(); }
  else if (a === 'again' && easyOn()) { $('#over').hidden = true; EASY.pick(false); }
  else if (a === 'again') { $('#over').hidden = true; leaveOnline(); TITLE_PREVIEW = true; renderSetup(); $('#setup').hidden = false; }
  else if (a === 'close') $('#over').hidden = true;
  else if (a === 'newgame') { $('#title').hidden = true; $('#over').hidden = true; if (ONLINE) { leaveOnline(); renderSetup(); $('#setup').hidden = false; } else if (S && !S.over && !TITLE_PREVIEW) { $('#confirmNew').hidden = false; } else { renderSetup(); $('#setup').hidden = false; } }
  else if (a === 'erase') { const sv = loadSave(), live = S && !S.over && !TITLE_PREVIEW && !ONLINE; $('#eraseWhat').textContent = live ? `Your ${MAPS[S.map].name} campaign, round ${S.round}, will be deleted and the game will start fresh next time.` : sv ? `Your ${MAPS[sv.map].name} campaign as the ${sv.f[sv.hi].name}, round ${sv.round}, will be deleted and the game will start fresh next time.` : 'Nothing is saved right now.'; $('#confirmErase').hidden = false; $('#confirmErase [data-act=eraseno]').focus(); }
  else if (a === 'eraseno') $('#confirmErase').hidden = true;
  else if (a === 'eraseyes') eraseProgress();
  else if (a === 'newyes') { $('#confirmNew').hidden = true; clearSave(); TITLE_PREVIEW = true; renderSetup(); $('#setup').hidden = false; }
  else if (a === 'newno') $('#confirmNew').hidden = true;
  // new screens and controls
  else if (a === 'menu') showTitle();
  else if (a === 'tclose') $('#title').hidden = true;
  else if (a === 'tutor') startTutorial();
  else if (a === 'easy' || a === 'watch') { $('#over').hidden = true; EASY.pick(a === 'watch'); }
  else if (a === 'easymap') EASY.start(b.dataset.id, b.dataset.watch === '1');
  else if (a === 'easyresume') EASY.resume();
  else if (a === 'easyclose') { $('#easyPick').hidden = true; showTitle(); }
  else if (a === 'takeover') EASY.takeOver();
  else if (a === 'watchme') EASY.watchNow();
  else if (a === 'wpause') EASY.togglePause();
  else if (a === 'wspeed') EASY.toggleSpeed();
  else if (a === 'thelp') { if (TITLE_PREVIEW) { $('#title').hidden = true; } sideTab = 'help'; renderTabs(); }
  else if (a === 'setupback') { $('#setup').hidden = true; showTitle(); }
  else if (a === 'settings') { renderSettings(); $('#settings').hidden = false; }
  else if (a === 'setclose') $('#settings').hidden = true;
  else if (a === 'cfg') setCfg(b.dataset.k, b.dataset.v);
  else if (a === 'cfgb') setCfg(b.dataset.k, !CFG[b.dataset.k]);
  else if (a === 'music') toggleMusic();
  else if (a === 'cfgfast') { fast = !fast; try { localStorage.setItem('anatolia81.fast', fast ? '1' : '0'); } catch (err) { } $('#tFast').setAttribute('aria-pressed', fast); renderSettings(); }
  else if (a === 'crisis') chooseCrisis(+b.dataset.k);
  else if (a === 'crisisok') { crisisShown = null; $('#crisis').hidden = true; renderAll(); }
  else if (a === 'introgo') { const sk = $('#introSkip'); if (sk) { CFG.intro = !sk.checked; cfgSave(); } $('#intro').hidden = true; busy = false; runTurn(); GUIDE.auto(); }
  else if (a === 'opencouncil') { if (sideTab !== 'realm') openTab('realm'); }
  else if (a === 'drawerclose') { sideTab = null; try { localStorage.setItem('anatolia81.drawer', 'null'); } catch (err) { } renderTabs(); }
  else if (a === 'eventsopen') { openTab('stand'); }
});
$('#endBtn').addEventListener('click', endTurn);
$('#hintBtn').addEventListener('click', () => HINT.show());
document.addEventListener('change', e => { const w = e.target.closest('[data-sw]'); if (w) { const k = w.dataset.sw; swapF[k] = k === 'gr' || k === 'wr' ? w.value : +w.value; return; } });
document.addEventListener('change', e => { const s = e.target.closest('[data-swap]'); if (!s || !S) return; act(() => doSwap(S.hi, s.dataset.swap, s.value)); });
document.addEventListener('input', e => { if (e.target.id === 'vol') { CFG.volume = +e.target.value; cfgSave(); SFX.setVolume(); } else if (e.target.id === 'mvol') { CFG.musicVolume = +e.target.value; cfgSave(); MUSIC.setVolume(); } });
function pickTerr(p) { if (!S) return; S.sel = p === S.sel ? -1 : p; if (p >= 0) SFX.play('click'); renderCard(); LBL.content(); paint(); }
// 2D: click to select, drag to pan when zoomed in
let drag2 = null;
cv.addEventListener('pointerdown', e => { const sc = $('.mapscroll'); drag2 = { x: e.clientX, y: e.clientY, l: sc.scrollLeft, t: sc.scrollTop, moved: false }; });
addEventListener('pointermove', e => { if (!drag2 || V3.on) return; const dx = e.clientX - drag2.x, dy = e.clientY - drag2.y; if (Math.hypot(dx, dy) > 5) drag2.moved = true; if (drag2.moved) { const sc = $('.mapscroll'); sc.scrollLeft = drag2.l - dx; sc.scrollTop = drag2.t - dy; } });
addEventListener('pointerup', () => { setTimeout(() => { drag2 = null; }, 0); });
cv.addEventListener('click', e => { if (drag2 && drag2.moved) return; pickTerr(cellAt(e)); });
$('.mapscroll').addEventListener('scroll', () => { if (!V3.on) { LBL.place(proj2d, zoom * 1.25); MINI.view(); } }, { passive: true });
function tipAt(p, e) {
  const tip = $('#tip');
  if (p < 0 || !S) { tip.hidden = true; return; }
  const v = S.pv[p], r = $('#mapwrap').getBoundingClientRect();
  tip.innerHTML = `<b>${esc(P[p].n)}</b>${P[p].a ? ` <span class="mut">${esc(P[p].a)}</span>` : ''} · ${icon(P[p].res, 15)} ${esc(P[p].pr)} <span class="mut">(${RN[P[p].res]})</span><br><span class="mut">${REG[P[p].r]} · ${v.o < 0 ? `unclaimed · dice ${v.num}` : esc(S.f[v.o].name) + ', ' + v.a + (v.a > 1 ? ' armies' : ' army')}</span>`;
  tip.hidden = false;
  const x = e.clientX - r.left, y = e.clientY - r.top;
  tip.style.left = Math.min(x + 16, r.width - tip.offsetWidth - 6) + 'px'; tip.style.top = (y + 20 + tip.offsetHeight > r.height ? y - tip.offsetHeight - 12 : y + 20) + 'px';
}
cv.addEventListener('pointermove', e => {
  if (!S || e.pointerType !== 'mouse') return; const p = cellAt(e);
  if (p !== hoverP) { hoverP = p; paint(); }
  tipAt(p, e);
});
cv.addEventListener('pointerleave', () => { hoverP = -1; $('#tip').hidden = true; paint(); });
const modalOpen = () => [...document.querySelectorAll('.modal')].some(m => !m.hidden);
document.addEventListener('keydown', e => {
  if (e.target.closest('input,select,textarea')) return;
  if (e.key === 'Escape') {
    if (!$('#confirmErase').hidden) { $('#confirmErase').hidden = true; return; }
    if (!$('#settings').hidden) { $('#settings').hidden = true; return; }
    if (!$('#title').hidden && !TITLE_PREVIEW) { $('#title').hidden = true; return; }
    if (quiz) return closeQuiz();
    if (S && S.sel >= 0) { S.sel = -1; renderCard(); LBL.content(); paint(); return; }
    if (sideTab) { sideTab = null; renderTabs(); return; }
    return;
  }
  if (e.key === 'm' || e.key === 'M') { toggleMusic(); return; }
  if (modalOpen()) return;
  if (e.key === 'e' || e.key === 'E') endTurn();
  else if (e.key === 'h' || e.key === 'H') HINT.show();
  else if (/^[1-7]$/.test(e.key)) { const on = TABS.filter(([k]) => tabOn(k)), t = on[+e.key - 1]; if (t) openTab(t[0]); }
  else if (e.key === '+' || e.key === '=') $('#zIn').click();
  else if (e.key === '-' || e.key === '_') $('#zOut').click();
  else if ((e.key === 'p' || e.key === 'P') && V3.on) $('#tView').click();
  else if (e.key.startsWith('Arrow') && V3.on) { e.preventDefault(); V3.pan(e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0, e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0); }
});
const find = $('#find');
find.addEventListener('change', () => { if (S && find.value !== '') { S.sel = +find.value; renderCard(); LBL.content(); paint(); centreOn(S.sel); } find.value = ''; });
const tog = (id, fnc) => $(id).addEventListener('click', e => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', on); fnc(on); paint(); });
tog('#tNames', v => { showNames = v; LBL.refresh(); }); tog('#tNums', v => showNums = v); tog('#tFast', v => { fast = v; try { localStorage.setItem('anatolia81.fast', fast ? '1' : '0'); } catch (err) { } }); tog('#tKey', v => document.body.classList.toggle('keyon', v));
$('#tFast').setAttribute('aria-pressed', fast);
$('#tView').addEventListener('click', () => { setCfg('view', CFG.view === 'political' ? 'immersive' : 'political'); $('#settings').hidden = true; });
$('#tView').setAttribute('aria-pressed', CFG.view === 'political');
$('#zIn').addEventListener('click', () => { if (V3.on) return V3.zoomBy(0.78); zoom = ZL[Math.min(ZL.length - 1, ZL.indexOf(zoom) + 1)]; resize(); });
$('#zOut').addEventListener('click', () => { if (V3.on) return V3.zoomBy(1.28); zoom = ZL[Math.max(0, ZL.indexOf(zoom) - 1)]; resize(); });
$('#rotL').addEventListener('click', () => V3.turn(-Math.PI / 8)); $('#rotR').addEventListener('click', () => V3.turn(Math.PI / 8)); $('#rHome').addEventListener('click', () => V3.reset());
$('#mini').addEventListener('click', e => MINI.click(e)); $('#miniView').addEventListener('click', e => MINI.click(e));
function set3d(on) { V3.enable(on); CFG.board = V3.on ? '3d' : '2d'; $('#t3d').setAttribute('aria-pressed', V3.on); $('#t3d').title = V3.on ? 'Switch to the flat atlas' : 'Switch to the living world'; try { localStorage.setItem('anatolia81.view', V3.on ? '3d' : 'flat'); } catch (e) { } if (!V3.on) { zoom = zoom || 1; resize(); } LBL.refresh(); paint(); fitDock(); }
$('#t3d').hidden = !V3.ok; $('#t3d').addEventListener('click', () => set3d(!V3.on));
const ro = new ResizeObserver(() => resize()); ro.observe($('#mapwrap'));
setInterval(() => { if (S && !V3.on && (S.sel >= 0 || botFlash >= 0 || quizP >= 0 || (flash && Date.now() < flash.until + 400))) paint(); }, 190);
if (document.fonts) Promise.all([document.fonts.load('600 16px "Cinzel"'), document.fonts.load('700 16px "Alegreya Sans"')]).then(() => { V3.retext(); LBL.refresh(); fitDock(); }).catch(() => { });
// rail and control icons
$('#zIn').innerHTML = uic('plus'); $('#zOut').innerHTML = uic('minus'); $('#rotL').innerHTML = uic('rl'); $('#rotR').innerHTML = uic('rr'); $('#rHome').innerHTML = uic('home');
$('#tView').innerHTML = uic('layers'); $('#t3d').innerHTML = uic('cube'); $('#tNames').innerHTML = uic('tag'); $('#tNums').innerHTML = uic('dice'); $('#tKey').innerHTML = uic('key');
$('#setBtn').innerHTML = uic('gear', 20); $('#menuBtn').innerHTML = uic('menu', 20); syncMusic();

// boot: a live board behind the title screen
preview(); renderSetup();
if (V3.ok) { let pref = null; try { pref = localStorage.getItem('anatolia81.view'); } catch (e) { } if (pref !== 'flat') set3d(true); }
showTitle();
$('.dclose').innerHTML = uic('close', 18);
// narrow screens show tables as cards: label each cell with its column (as the original did)
new MutationObserver(() => { for (const c of document.querySelectorAll('.stack td:not([data-l])')) { let i = 0, p = c; while (p = p.previousElementSibling) i += p.colSpan; c.dataset.l = c.closest('table').rows[0].cells[i]?.textContent || ''; } }).observe(document.body, { childList: true, subtree: true });
