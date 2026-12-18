// Phone layout sweep (Chromium with touch, phone sizes, portrait and landscape). Same audit as tests/laptop-layout.js:
// page scroll, panels off screen, panels overlapping, clipped dialogs and button text, on every screen of a Crown Race.
// Usage: node tests/phone-layout.js [390x844,...]   (SHOTS=1 also saves screenshots to tests/out)
// Not yet run: the session that built the phone layout had no browser. Run it where Playwright's Chromium is installed.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), URL = 'file://' + ROOT + '/index.html', OUT = path.resolve(process.env.OUT || path.join(__dirname, 'out')); fs.mkdirSync(OUT, { recursive: true });
const AUD = fs.readFileSync(path.join(__dirname, 'lib/layout-audit.js'), 'utf8');
const SIZES = [[375, 667, 2], [390, 844, 3], [412, 915, 2.625], [430, 932, 3], [844, 390, 3], [667, 375, 2]];
const only = process.argv[2] ? process.argv[2].split(',') : null;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const report = {};
  for (const [w, h, dpr] of SIZES) {
    const key = `${w}x${h}`; if (only && !only.includes(key)) continue;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: true, hasTouch: true });
    const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.addInitScript(AUD); await page.goto(URL); await page.waitForTimeout(2500);
    const ev = (f, a) => page.evaluate(f, a); const r = {}; const shot = n => page.screenshot({ path: `${OUT}/phone-${key}-${n}.png` });
    const aud = async n => { r[n] = await ev(n => __audit(n), n); if (process.env.SHOTS) await shot(n); };
    r.mob = (await ev(() => document.body.classList.contains('mob'))) ? [] : ['phone layout did not switch on'];
    await ev(() => { scholarOn = false; }); await aud('title');
    await page.tap('#title .quickbtn'); await page.waitForTimeout(500); await aud('quicksetup');
    await ev(() => { fast = true; }); await page.tap('[data-act=qgo]'); await page.waitForFunction(() => myTurn(), null, { timeout: 90000 }); await page.waitForTimeout(1500);
    await aud('board');
    await ev(() => { pickTerr(S.f[S.hi].cap); }); await page.waitForTimeout(500); await aud('inspector');
    for (const t of ['realm', 'stand', 'help']) { await ev(t => { sideTab = null; openTab(t); }, t); await page.waitForTimeout(400); await aud('sheet-' + t); }
    await ev(() => { sideTab = null; renderTabs(); S.sel = -1; renderAll(); });
    await page.tap('#setBtn'); await page.waitForTimeout(400); await aud('settings'); await ev(() => { $('#settings').hidden = true; });
    await ev(() => { S.over = { type: 'race', fi: S.hi }; finish(); }); await page.waitForTimeout(800); await aud('result');
    r.errors = errs; report[key] = r; const bad = Object.entries(r).filter(([, v]) => v.length); console.log(bad.length ? 'ISSUES' : 'CLEAN ', key, bad.length ? JSON.stringify(Object.fromEntries(bad)) : ''); await ctx.close();
  }
  fs.writeFileSync(OUT + '/phone-layout-report.json', JSON.stringify(report, null, 1)); await b.close();
})();
