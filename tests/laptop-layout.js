// Laptop layout sweep (Chromium): 1280×720, 1366×768, 1440×900 and 1920×1080, each at 100%, 125% and 150% browser zoom.
// Zoom is emulated as the browser does it: a CSS viewport of size/zoom at a device pixel ratio of zoom.
// On every screen (title, setup, introduction, board, inspector, each drawer, settings, result) it reports page scroll,
// panels off screen, panels overlapping each other, clipped modal content and clipped button text.
// Usage: node tests/laptop-layout.js [1366x768@1.25,...]   (SHOTS=1 also saves screenshots to tests/out)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), URL = 'file://' + ROOT + '/index.html', OUT = path.resolve(process.env.OUT || path.join(__dirname, 'out')); fs.mkdirSync(OUT, { recursive: true });
const AUD = fs.readFileSync(path.join(__dirname, 'lib/layout-audit.js'), 'utf8');
const SIZES = [[1280, 720], [1366, 768], [1440, 900], [1920, 1080]]; const ZOOMS = (process.env.ZOOMS || '1,1.25,1.5').split(',').map(Number);
const only = process.argv[2] ? process.argv[2].split(",") : null;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const report = {};
  for (const [w, h] of SIZES) for (const z of ZOOMS) {
    const key = `${w}x${h}@${z}`; if (only && !only.includes(key)) continue;
    const ctx = await b.newContext({ viewport: { width: Math.round(w / z), height: Math.round(h / z) }, deviceScaleFactor: z });
    const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.addInitScript(AUD); await page.goto(URL); await page.waitForTimeout(2500);
    const ev = (f, a) => page.evaluate(f, a); const r = {}; const shot = n => page.screenshot({ path: `${OUT}/${key}-${n}.png` });
    const aud = async n => { r[n] = await ev(n => __audit(n), n); if (process.env.SHOTS) await shot(n); };
    await ev(() => { scholarOn = false; }); await aud('title');
    await page.click('#title [data-act=newgame]'); await page.waitForTimeout(600); await aud('setup');
    await ev(() => { CFG.intro = true; fast = true; }); await page.click('[data-act=begin]'); await page.waitForTimeout(900); await aud('intro');
    await page.click('[data-act=introgo]'); await page.waitForFunction(() => myTurn(), null, { timeout: 90000 }); await page.waitForTimeout(1200);
    await ev(() => { sideTab = null; renderTabs(); S.sel = -1; renderAll(); }); await page.waitForTimeout(300); await aud('board');
    await ev(() => { S.sel = S.f[S.hi].cap; renderAll(); }); await page.waitForTimeout(500); await aud('inspector');
    for (const t of ['realm', 'market', 'research', 'diplo', 'stand', 'help']) { await ev(t => { sideTab = null; openTab(t); }, t); await page.waitForTimeout(400); await aud('drawer-' + t); }
    await ev(() => { sideTab = null; renderTabs(); S.sel = -1; renderAll(); });
    await page.click('#setBtn'); await page.waitForTimeout(400); await aud('settings'); await page.keyboard.press('Escape');
    await ev(() => { $('#settings').hidden = true; S.over = { type: 'rounds' }; finish(); }); await page.waitForTimeout(800); await aud('result');
    r.errors = errs; report[key] = r; const bad = Object.entries(r).filter(([, v]) => v.length); console.log(bad.length ? 'ISSUES' : 'CLEAN ', key, bad.length ? JSON.stringify(Object.fromEntries(bad)) : ''); await ctx.close();
  }
  fs.writeFileSync(OUT + '/layout-report.json', JSON.stringify(report, null, 1)); await b.close();
})();
