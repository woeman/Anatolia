// Eyes-on review pass (Chromium, laptop viewport, 3D board): for each campaign it opens the intro, walks the
// guided tour, opens every drawer, and shows every historical moment's card and its result card. It saves a
// screenshot of each and reports problems a person would notice: the guide panel covering the thing it points
// at, a ring that misses its target, cards that overflow or clip, text with leftover placeholders.
// Usage: node tests/review-shots.js [url] (MAPS=tur,irq VIEW=1366x768 OUT=dir NOSHOTS=1)
'use strict';
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), OUT = path.resolve(process.env.OUT || path.join(__dirname, 'out/review')); fs.mkdirSync(OUT, { recursive: true });
const URL = process.argv[2] || 'file://' + ROOT + '/index.html';
const MAPS = (process.env.MAPS || 'tur,irq,chn,jpn,pak,gbr,irl,usa').split(',');
const [VW, VH] = (process.env.VIEW || '1366x768').split('x').map(Number);
const AUD = fs.readFileSync(path.join(__dirname, 'lib/layout-audit.js'), 'utf8');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const report = {};
  for (const map of MAPS) {
    const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 });
    const page = await ctx.newPage(); page.setDefaultTimeout(120000);
    const r = report[map] = { errors: [], issues: [] };
    page.on('pageerror', e => r.errors.push(e.message.slice(0, 300)));
    page.on('console', m => { if (m.type() === 'error') r.errors.push('console: ' + m.text().slice(0, 300)); });
    await page.addInitScript(AUD); await page.addInitScript(() => { try { localStorage.clear(); } catch (e) { } });
    const ev = (f, a) => page.evaluate(f, a), wait = ms => page.waitForTimeout(ms);
    const shot = async n => { if (!process.env.NOSHOTS) await page.screenshot({ path: `${OUT}/${map}-${n}.png` }); };
    const aud = async n => { const a = await ev(n => __audit(n), n); if (a.length) r.issues.push(n + ': ' + a.join('; ')); };
    try {
      await page.goto(URL, { timeout: 240000 }); await wait(2500);
      await ev(m => { scholarOn = false; fast = true; CFG.intro = true; $('#title [data-act=newgame]').click(); document.querySelector(`[data-act=pmap][data-id=${m}]`).click(); }, map); await wait(600);
      await shot('00-setup'); await aud('setup');
      await ev(() => document.querySelector('[data-act=begin]').click()); await wait(1500); await shot('01-intro'); await aud('intro');
      await ev(() => document.querySelector('[data-act=introgo]').click());
      await page.waitForFunction(() => GUIDE.state().open, null, { timeout: 20000 }).catch(() => r.issues.push('tour did not open'));
      await page.waitForFunction(() => GUIDE.state().loaded || GUIDE.state().failed, null, { timeout: 60000 }).catch(() => { });
      const n = await ev(() => GUIDE.state().steps || 0);
      for (let i = 0; i < n; i++) {
        await wait(900);
        const g = await ev(() => {
          const s = GUIDE.state(), ring = $('#guideRing'), gp = $('#guide .gbody').getBoundingClientRect(), fig = $('#guide .gfig').getBoundingClientRect();
          const t = s.at && document.querySelector(s.at), tr = t && t.getBoundingClientRect(), rr = ring.getBoundingClientRect();
          const ov = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
          return { at: s.at, text: $('#guide .gtext').textContent, ring: !ring.hidden, tArea: tr ? tr.width * tr.height : 0, cover: tr ? (ov(gp, tr) + ov(fig, tr)) / Math.max(1, tr.width * tr.height) : 0,
            miss: tr && !ring.hidden ? Math.abs(rr.left + 6 - tr.left) + Math.abs(rr.top + 6 - tr.top) : 0, tOn: tr ? tr.left >= 0 && tr.top >= 0 && tr.right <= innerWidth && tr.bottom <= innerHeight : true, gIn: gp.top >= 0 && gp.bottom <= innerHeight };
        });
        if (g.at && !g.ring) r.issues.push(`tour step ${i + 1}: no ring on ${g.at}`);
        if (g.at && !g.tArea) r.issues.push(`tour step ${i + 1}: ${g.at} is not on screen`);
        if (g.cover > 0.2) r.issues.push(`tour step ${i + 1}: guide covers ${Math.round(g.cover * 100)}% of ${g.at}`);
        if (g.miss > 8) r.issues.push(`tour step ${i + 1}: ring is ${Math.round(g.miss)}px off ${g.at}`);
        if (!g.tOn) r.issues.push(`tour step ${i + 1}: ${g.at} partly off screen`);
        if (!g.gIn) r.issues.push(`tour step ${i + 1}: guide panel off screen`);
        if (/undefined|NaN|\{|\}/.test(g.text)) r.issues.push(`tour step ${i + 1}: odd text "${g.text.slice(0, 80)}"`);
        await shot(`02-tour-${String(i + 1).padStart(2, '0')}`);
        await ev(() => $('#guide [data-g=next]').click());
      }
      await wait(600); await ev(() => { S.sel = -1; renderAll(); }); await wait(800); await shot('03-board'); await aud('board');
      await ev(() => { pickTerr(S.f[S.hi].cap); }); await wait(800); await shot('04-capital'); await aud('capital');
      for (const t of ['realm', 'market', 'research', 'diplo', 'stand', 'help']) { await ev(t => { sideTab = null; openTab(t); }, t); await wait(700); await shot('05-drawer-' + t); await aud('drawer-' + t); }
      await ev(() => { sideTab = null; renderTabs(); renderAll(); }); await wait(300);
      // every historical moment for this campaign, then its result card
      const ids = await ev(() => crisisDeck().map(c => c.id));
      for (const [k, id] of ids.entries()) {
        await ev(id => { const f = S.f[S.hi]; f.res.F = Math.max(f.res.F, 6); f.res.M = Math.max(f.res.M, 6); f.res.G = Math.max(f.res.G, 6); busy = false; S.turn = S.hi; S.crisis = { fi: S.hi, id, p: crisisTarget(S.hi, crisisById(id)) }; crisisShown = null; renderCrisis(); }, id);
        await wait(700);
        const c = await ev(() => { const box = $('#crisis .box'), r = box.getBoundingClientRect(), txt = box.innerText; return { clip: box.scrollHeight > box.clientHeight + 2 && !/(auto|scroll)/.test(getComputedStyle(box).overflowY), off: r.top < 0 || r.bottom > innerHeight, scroll: box.scrollHeight > box.clientHeight + 2, odd: /undefined|NaN|\{p\}/.test(txt), btns: [...box.querySelectorAll('.copt')].map(b => b.getBoundingClientRect().height) }; });
        if (c.clip || c.off) r.issues.push(`moment ${id}: card ${c.off ? 'off screen' : 'clipped'}`);
        if (c.scroll) r.issues.push(`moment ${id}: card needs scrolling at ${VW}x${VH}`);
        if (c.odd) r.issues.push(`moment ${id}: odd text`);
        await aud('moment-' + id);
        await shot(`06-moment-${String(k + 1).padStart(2, '0')}-${id}`);
        await ev(() => { const b = document.querySelector('#crisis .copt:not(:disabled)'); if (b) b.click(); }); await wait(500);
        if (k === 0) await shot(`06-moment-${String(k + 1).padStart(2, '0')}-${id}-result`);
        await ev(() => { const b = document.querySelector('[data-act=crisisok]'); if (b) b.click(); }); await wait(200);
      }
    } catch (e) { r.fatal = e.message.split('\n')[0]; await shot('fatal').catch(() => { }); }
    console.log(map, JSON.stringify(r));
    await ctx.close();
  }
  fs.writeFileSync(OUT + '/review-report.json', JSON.stringify(report, null, 1)); await b.close();
})();
