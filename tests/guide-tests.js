// Guided tour checks (Chromium, SwiftShader): for every campaign, start a game, let the tour open by itself,
// check the 3D guide loads with its clips and draws, step through every step (each pointed-at panel is on screen),
// and close it. Also checks it opens only once per country, and the "How to play" button replays it.
// Usage: node tests/guide-tests.js [url]   (default: dist/Vassalia.html; SHOTS=1 saves a screenshot per campaign)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), OUT = path.resolve(process.env.OUT || path.join(__dirname, 'out')); fs.mkdirSync(OUT, { recursive: true });
const URL = process.argv[2] || 'file://' + ROOT + '/dist/Vassalia.html';
const MAPS_ = (process.env.MAPS || 'tur,irq,chn,jpn,pak,gbr,irl,usa').split(',');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error' || /Guide model/.test(m.text())) errs.push('console: ' + m.text()); });
  await page.goto(URL, { timeout: 240000 }); await page.waitForTimeout(2500);
  const ev = (f, a) => page.evaluate(f, a); let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
  for (const id of MAPS_) {
    await ev(id => { scholarOn = false; CFG.intro = false; fast = true; $('#title').hidden = true; opt.map = id; opt.fid = id + '0'; renderSetup(); begin(); }, id);
    // the tour waits for your turn (and for any opening historical moment), so give it time on a software renderer
    await page.waitForFunction(() => GUIDE.state().open, null, { timeout: 60000 }).catch(() => { });
    let s = await ev(() => GUIDE.state()); ok(s.open, `${id}: tour opened by itself (${s.guide})`);
    await page.waitForFunction(() => GUIDE.state().loaded === GUIDE.state().guide || GUIDE.state().failed, null, { timeout: 60000 }).catch(() => { });
    await page.waitForTimeout(1500);
    s = await ev(() => GUIDE.state());
    ok(s.loaded === s.guide && !s.failed, `${id}: 3D model loaded (${s.failed || 'ok'})`);
    ok(s.view && ['idle', 'talk', 'point', 'bow', 'cheer'].every(c => s.view.clips.includes(c)), `${id}: five clips present (${s.view && s.view.clips})`);
    ok(s.view && s.view.tris > 3000, `${id}: figure drawn (${s.view && s.view.tris} triangles)`);
    const px = await ev(() => { const c = $('#guide canvas'), t = document.createElement('canvas'); t.width = c.width; t.height = c.height; const x = t.getContext('2d'); GUIDE._draw(); x.drawImage(c, 0, 0); const d = x.getImageData(0, 0, t.width, t.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++; return n / (t.width * t.height); });
    ok(px > 0.05, `${id}: figure covers ${(px * 100).toFixed(1)}% of its canvas`);
    if (process.env.SHOTS) await page.screenshot({ path: `${OUT}/guide-${id}.png` });
    const bad = [];
    for (let i = 0; i < s.steps; i++) {
      await page.waitForTimeout(300); const r = await ev(() => { const ring = $('#guideRing'), g = $('#guide .gbody').getBoundingClientRect(); return { at: GUIDE.state().at, ring: !ring.hidden, gIn: g.top >= 0 && g.bottom <= innerHeight && g.left >= 0 && g.right <= innerWidth }; });
      if (!r.gIn) bad.push('card off screen at step ' + i); if (r.at && !r.ring) bad.push(`no ring on ${r.at} at step ${i}`);
      if (process.env.SHOTS && id === 'tur') await page.screenshot({ path: `${OUT}/guide-tur-step${i}.png` });
      await page.click('#guide [data-g=next]'); await page.waitForTimeout(150);
    }
    s = await ev(() => GUIDE.state()); ok(!s.open && !bad.length, `${id}: stepped through all ${s.steps} steps and closed ${bad.join(', ')}`);
  }
  // only once per country; the How to play button brings it back
  await ev(() => { begin(); }); await page.waitForTimeout(1500);
  ok(!(await ev(() => GUIDE.state().open)), 'a second campaign in the same country does not reopen the tour');
  await ev(() => { openTab('help'); }); await page.waitForTimeout(300); await page.click('#tutorBtn'); await page.waitForTimeout(800);
  ok(await ev(() => GUIDE.state().open), '"Take the guided tour" in How to play replays it');
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  ok(!(await ev(() => GUIDE.state().open)), 'Escape closes the tour');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
