// Shared-laptop playtest (js/friends.js): starts a game from the main menu through the real setup screen, plays every
// person's turns to the end, and checks the hand-over between them: it appears for each person, hides the last
// player's stores, survives a reload, and leaves the other save slots alone.
// Usage: node tests/friends-playtest.js [map=irq] [players=2] [rounds=8] [full=0] [rivals=default]     SHOTS=1 saves screenshots to OUT; BOARD=3d uses the 3D board
'use strict';
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
// served over http: in headless Chromium here, a file:// page often loses its localStorage on a reload (the game before this file did too)
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
const server = require('http').createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { r.statusCode = e ? 404 : 200; r.setHeader('content-type', TYPE[path.extname(f)] || 'application/octet-stream'); r.end(d || ''); }); });
const [map = 'irq', players = '2', rounds = '8', full = '0', rivals] = process.argv.slice(2), N = +players;
const OUT = path.resolve(process.env.OUT || path.join(__dirname, 'out')); fs.mkdirSync(OUT, { recursive: true });
const NAMES = ['Maya', 'Tom', 'Priya', 'Sam'], bad = [], errs = [];
const check = (ok, what) => { if (!ok) { bad.push(what); console.log('FAIL', what); } };
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const URL = process.env.URL || `http://127.0.0.1:${server.address().port}/index.html`;
  const b = await chromium.launch(), [w, h] = (process.env.SIZE || '1440x900').split('x').map(Number);
  const page = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: +process.env.SCALE || 1 });
  page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const shot = async n => { if (process.env.SHOTS) await page.screenshot({ path: path.join(OUT, `friends-${map}-${n}.png`) }); };
  const click = q => page.locator(q).first().click();
  await page.addInitScript(b3 => { if (!b3) localStorage.setItem('anatolia81.view', 'flat'); localStorage.setItem('anatolia81.fast', '1'); if (!localStorage.getItem('anatolia81.v1')) localStorage.setItem('anatolia81.v1', 'solo'); if (!localStorage.getItem('vassalia.easy.v1')) localStorage.setItem('vassalia.easy.v1', 'easy'); }, process.env.BOARD === '3d');
  await page.goto(URL); await page.waitForSelector('#title:not([hidden])');
  await shot('0-menu');
  await click('[data-fr=open]'); await click(`[data-fr=map][data-v=${map}]`);
  for (let i = 2; i < N; i++) await click('[data-fr=add]');
  for (let i = 0; i < N; i++) await page.fill(`[data-fr-name="${i}"]`, NAMES[i]);
  await click(`[data-fr=house][data-i="1"][data-d="1"]`);
  check(await page.inputValue('[data-fr-name="0"]') === 'Maya', 'names survive a redraw');
  await click(`[data-fr=rounds][data-v="${rounds}"]`); await click(`[data-fr=full][data-v="${full}"]`);
  if (rivals !== undefined) await click(`[data-fr=rivals][data-v="${rivals}"]`);
  await page.waitForTimeout(400); await shot('1-setup');
  await click('[data-fr=council][data-i="0"][data-k=marsh]'); await page.waitForTimeout(500); await shot('2-council'); await click('.fr-people button:not(:disabled) >> nth=1');
  await click('[data-fr=pickclose]'); await click('[data-fr=start]');
  let turns = 0, reloaded = false; const seen = {};
  for (;;) {
    await page.waitForFunction(() => S.over ? !document.querySelector('#over').hidden : !document.querySelector('#handover').hidden && !document.querySelector('#handover').classList.contains('open') || myTurn(), null, { timeout: 240000 });
    const st = await page.evaluate(() => ({ over: S.over, turn: S.turn, hi: S.hi, round: S.round, up: !document.querySelector('#handover').hidden, hud: document.querySelector('#hud').textContent, h2: (document.querySelector('.ho-text h2') || {}).textContent, alive: S.f.filter(f => f.human && f.alive).length }));
    if (st.over) break;
    if (st.up) {
      check(st.hi === -1 && !st.hud, `round ${st.round}: nobody's stores on show during the hand-over`);
      check(st.h2 === NAMES[st.turn], `hand-over names ${st.h2}, expected ${NAMES[st.turn]}`);
      if (st.round === 3 && !reloaded) { reloaded = true; await page.reload(); await page.waitForSelector('#title:not([hidden])'); await click('[data-fr=open]'); await page.waitForTimeout(300); await shot('3-continue'); await click('[data-fr=resume]'); await page.waitForSelector('#handover:not([hidden])'); check(await page.evaluate(() => S.wait === 1 && S.round === 3), 'a reload comes back to the same hand-over'); }
      seen[st.turn] = (seen[st.turn] || 0) + 1;
      if (process.env.SHOTS && (st.round <= 2 || st.round % 4 === 0)) { await page.waitForTimeout(1600); await shot(`4-r${st.round}-p${st.turn}`); }
      await click('[data-fr=ready]');
      if (process.env.SHOTS && st.round === 1 && !st.turn) { await page.waitForTimeout(380); await shot('5-opening'); }
      await page.waitForFunction(t => S.over || myTurn() && S.hi === t || crisisPending(S.hi), st.turn, { timeout: 60000 });
    } else check(st.alive === 1, `round ${st.round}: ${NAMES[st.turn]} played without a hand-over`);
    // answer a historical moment, then let the bot logic make this person's moves through the interface's own act()
    for (let k = 0; k < 4 && await page.locator('#crisis:not([hidden]) button:not(:disabled)').count(); k++) await click('#crisis button:not(:disabled)');
    await page.evaluate(() => { for (let n = 0; n < 40 && !S.over && myTurn(); n++) { let p; act(() => { p = botStep(S.hi); }); if (p === null) break; } });
    // people offer each other pacts in the full game; the answer waits for the other's turn
    await page.evaluate(() => { if (S.over || !R('diplo')) return; const o = S.f.findIndex((f, j) => j !== S.hi && f.human && f.alive); if (o >= 0 && S.round % 3 === 1) act(() => propose(S.hi, o, 'trade')); for (const x of S.offers.filter(x => x.to === S.hi)) act(() => answerOffer(S.hi, x.id, true)); });
    if (st.round === 2) { await page.waitForTimeout(300); await shot(`6-turn-p${st.turn}`); }
    turns++; if (!await page.evaluate(() => !!S.over)) await click('#endBtn');
  }
  await page.waitForTimeout(2300); await shot('7-podium');
  const end = await page.evaluate(() => ({ over: S.over, rows: ranking().map(x => FRIENDS.nameOf(x.i) + ' ' + x.s.total), solo: localStorage.getItem('anatolia81.v1'), easy: localStorage.getItem('vassalia.easy.v1'), mine: localStorage.getItem('vassalia.friends.v1'), bots: MAPS[S.map].bots, pacts: S.stats.pacts, round: S.round }));
  check(end.solo === 'solo' && end.easy === 'easy', 'the other save slots are untouched'); check(end.mine === null, 'the finished game leaves no save');
  check(await page.locator('.po-col').count() >= Math.min(3, end.rows.length), 'the podium has everyone it should');
  check(!errs.length, 'page errors: ' + errs.slice(0, 5).join(' | '));
  console.log(JSON.stringify({ map, N, rounds, full, turns, seen, end }));
  await click('[data-fr=again]'); check(await page.inputValue('[data-fr-name="1"]') === 'Tom', 'Play again keeps the names');
  await b.close(); console.log(bad.length ? `${bad.length} FAILED` : 'ALL PASSED'); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e, errs); process.exit(1); });
