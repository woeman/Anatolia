// UI playtest of every campaign (Chromium, laptop viewport, 3D board on).
// For each map it plays whole games through the real interface: picks the campaign on the setup screen,
// begins, and on each of your turns clicks random enabled buttons in the province card and the drawers,
// lets the bot logic make the rest of your moves, then presses End turn. It reports page errors,
// console errors, turns that never come back, layout problems (tests/lib/layout-audit.js) and 3D frame rate.
// BOARD=2d plays on the flat atlas (much faster on a software renderer).
// Usage: node tests/campaign-playtest.js [maps=tur,irq,...] [games=1] [rounds=10]
'use strict';
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const URL = process.env.URL || ('file://' + ROOT + '/' + (process.env.PAGE || 'index.html'));
const OUT = path.resolve(process.env.OUT || path.join(__dirname, 'out')); fs.mkdirSync(OUT, { recursive: true });
const AUD = fs.readFileSync(path.join(__dirname, 'lib/layout-audit.js'), 'utf8');
const MAPS = (process.argv[2] || 'tur,irq,chn,usa,jpn,irl,gbr,pak').split(',');
const GAMES = +(process.argv[3] || 1), ROUNDS = +(process.argv[4] || 10);
const [VW, VH] = (process.env.VIEW || '1440x900').split('x').map(Number);
// buttons a random click must never press (they leave the game or wipe saves)
const SKIP = new Set(['newgame', 'again', 'erase', 'eraseno', 'resume', 'settings', 'setclose', 'close', 'tclose', 'pmap', 'begin', 'introgo', 'opencouncil']);

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const report = {};
  for (const map of MAPS) for (let g = 0; g < GAMES; g++) {
    const key = `${map}#${g}`, r = { pageErrors: [], consoleErrors: [], layout: {}, stuck: [], clicks: 0, clickFails: [], fps: [], turns: 0 };
    const ctx = await b.newContext({ viewport: { width: VW, height: VH } });
    const page = await ctx.newPage(); page.setDefaultTimeout(60000);
    page.on('pageerror', e => r.pageErrors.push(e.message.slice(0, 300)));
    page.on('console', m => { if (m.type() === 'error') r.consoleErrors.push(m.text().slice(0, 300)); });
    await page.addInitScript(AUD);
    await page.addInitScript(flat => { try { localStorage.clear(); if (flat) localStorage.setItem('anatolia81.view', 'flat'); } catch (e) { } }, process.env.BOARD === '2d');
    const t0 = Date.now();
    await page.goto(URL); await page.waitForTimeout(2000);
    const ev = (f, a) => page.evaluate(f, a);
    const aud = async n => { const a = await ev(n => __audit(n), n); if (a.length) r.layout[n] = a; };
    try {
      await ev(() => { scholarOn = false; fast = true; CFG.intro = true; });
      await ev(() => $('#title [data-act=newgame]').click()); await page.waitForTimeout(500);
      await ev(m => document.querySelector(`[data-act=pmap][data-id=${m}]`).click(), map); await page.waitForTimeout(500);
      await ev(n => { opt.rounds = n; }, ROUNDS);
      await aud('setup');
      await ev(() => document.querySelector('[data-act=begin]').click()); await page.waitForTimeout(800); await aud('intro');
      await ev(() => document.querySelector('[data-act=introgo]').click());
      let last = -1;
      for (let guard = 0; guard < 400; guard++) {
        // wait for your turn; it counts as stuck only if nothing at all changes (turn, bot move, map) for 3 minutes
        let st = 'timeout', sig = '', still = Date.now();
        while (Date.now() - still < 180000) {
          const q = await ev(() => ({ ready: !!((S && S.over) || myTurn() || !$('#over').hidden || (typeof crisisPending === 'function' && crisisPending(S.hi) && S.turn === S.hi && !busy)), sig: [S.round, S.turn, botFlash, JSON.stringify(S.pv.map(v => v.o + ',' + v.a))].join('|') }));
          if (q.ready) { st = 'ok'; break; }
          if (q.sig !== sig) { sig = q.sig; still = Date.now(); }
          await page.waitForTimeout(1000);
        }
        if (st === 'timeout') { r.stuck.push(await ev(() => ({ round: S.round, turn: S.turn, hi: S.hi, busy, over: !!S.over }))); await page.screenshot({ path: `${OUT}/playtest-${map}-${g}-stuck.png` }).catch(() => { }); break; }
        const info = await ev(() => ({ over: !!S.over || !$('#over').hidden, round: S.round }));
        if (info.over) break;
        // a historical moment waits for an answer: pick one at random, then close the result card
        if (await ev(() => typeof crisisPending === 'function' && crisisPending(S.hi))) {
          await ev(() => { const b = [...document.querySelectorAll('#crisis .copt:not(:disabled)')]; if (b.length) b[Math.floor(Math.random() * b.length)].click(); }); await page.waitForTimeout(300);
          await aud('crisis'); r.crises = (r.crises || 0) + 1;
          await ev(() => { const b = document.querySelector('[data-act=crisisok]'); if (b) b.click(); }); await page.waitForTimeout(200);
        }
        r.turns++; if (process.env.DBG) console.log('turn', r.turns, info.round, Math.round((Date.now() - t0) / 1000) + 's');
        if (info.round !== last) {
          last = info.round;
          if (info.round === 2 || info.round === Math.ceil(ROUNDS / 2)) {
            await ev(() => { sideTab = null; renderTabs(); S.sel = -1; renderAll(); }); await page.waitForTimeout(300); await aud('board-r' + info.round);
            r.fps.push(await ev(() => new Promise(res => { let n = 0; const t = performance.now(); const f = () => { n++; if (performance.now() - t < 2000) requestAnimationFrame(f); else res(Math.round(n / 2)); }; requestAnimationFrame(f); })));
          }
        }
        // a few random human clicks through the real interface
        for (let k = 0; k < +(process.env.CLICKS || 4); k++) {
          const mine = await ev(() => { const own = S.pv.map((v, i) => v.o === S.hi ? i : -1).filter(i => i >= 0); const p = own[Math.floor(Math.random() * own.length)]; if (p == null) return -1; S.sel = p; renderAll(); return p; });
          if (mine < 0) break;
          if (k % 3 === 2) { const tabs = ['realm', 'research', 'diplo', 'stand']; const t = tabs[(r.turns + k) % 4]; await ev(t => { sideTab = null; openTab(t); }, t); await page.waitForTimeout(150); if (r.turns === 1) await aud('drawer-' + t); }
          // the click goes through the button's real handler; Playwright's own clicks wait for animation frames,
          // which take ~0.5 s each on the container's software renderer
          const res = await ev(skip => {
            const vis = e => { const q = e.getBoundingClientRect(); return q.width > 2 && q.height > 2 && !e.closest('[hidden]') && getComputedStyle(e).visibility !== 'hidden'; };
            const ok = [...document.querySelectorAll('#card button:not([disabled]), #drawer button:not([disabled]), .modal:not([hidden]) button:not([disabled])')].filter(e => !skip.includes(e.dataset.act) && vis(e));
            if (!ok.length) return null; const h = ok[Math.floor(Math.random() * ok.length)];
            const label = h.dataset.act + ':' + (h.textContent || '').trim().slice(0, 30);
            try { h.click(); return { label }; } catch (e) { return { label, err: e.message }; }
          }, [...SKIP]);
          if (!res) continue;
          if (process.env.DBG) console.log('  click', res.label);
          r.clicks++; r.clicked = r.clicked || {}; const ak = res.label.split(':')[0]; r.clicked[ak] = (r.clicked[ak] || 0) + 1;
          if (res.err) r.clickFails.push(res.label + ' ' + res.err);
          await page.waitForTimeout(120);
          if (!(await ev(() => myTurn()))) break;
        }
        // finish the turn with the bot's own judgement, then End turn
        if (process.env.DBG) console.log('  bot+end');
        await ev(() => { sideTab = null; renderTabs(); if (!myTurn()) return; for (let n = 0; n < 40 && !S.over; n++) { if (botStep(S.hi) === null) break; } renderAll(); });
        await ev(() => { document.querySelectorAll('.modal:not([hidden])').forEach(m => { if (m.id !== 'over') m.hidden = true; }); });
        if (await ev(() => myTurn())) { try { await ev(() => $('#endBtn').click()); } catch (e) { r.clickFails.push('endBtn ' + e.message.split('\n')[0].slice(0, 120)); await ev(() => endTurn()); } }
      }
      await page.waitForTimeout(1500); await aud('result');
      r.result = await ev(() => ({ over: S.over && S.over.type, round: S.round, overShown: !$('#over').hidden, rank: ranking().map(x => S.f[x.i].name + ':' + x.s.total).join(' ') }));
      if (process.env.SHOTS) await page.screenshot({ path: `${OUT}/playtest-${map}-${g}-result.png` });
    } catch (e) { r.fatal = e.message.split('\n')[0]; await page.screenshot({ path: `${OUT}/playtest-${map}-${g}-fatal.png` }).catch(() => { }); }
    r.seconds = Math.round((Date.now() - t0) / 1000);
    report[key] = r;
    const issues = r.pageErrors.length + r.consoleErrors.length + r.stuck.length + Object.keys(r.layout).length + (r.fatal ? 1 : 0);
    console.log(issues ? 'ISSUES' : 'CLEAN ', key, `${r.turns} turns, ${r.clicks} clicks, fps ${r.fps.join('/')}, ${r.seconds}s`, r.result ? r.result.over + ' r' + r.result.round : '', issues ? JSON.stringify({ e: r.pageErrors, c: r.consoleErrors, s: r.stuck, l: r.layout, f: r.fatal, cf: r.clickFails.slice(0, 5) }) : '');
    await ctx.close();
  }
  fs.writeFileSync(OUT + '/playtest-report.json', JSON.stringify(report, null, 1)); await b.close();
})();
