// The same laptop layout sweep in WebKit, Safari's engine, through WebKitGTK's WebDriver (Playwright's own WebKit build
// could not be downloaded in the test container). Setup on Ubuntu:
//   apt-get install webkit2gtk-driver xvfb
//   Xvfb :99 -screen 0 2560x1600x24 &  DISPLAY=:99 WebKitWebDriver --port=4444 &
//   DISPLAY=:99 node tests/webkit-layout.js
const { session } = require('./lib/webdriver'); const fs = require('fs'), path = require('path'); const AUD = fs.readFileSync(path.join(__dirname, 'lib/layout-audit.js'), 'utf8'); const OUT = path.resolve(process.env.OUT || path.join(__dirname, 'out')); fs.mkdirSync(OUT, { recursive: true }); const URL = 'file://' + path.resolve(__dirname, '..', 'index.html');
const SIZES = (process.env.SIZES || '1280x720,1366x768,1440x900,1920x1080').split(',').map(s => s.split('x').map(Number)); const ZOOMS = (process.env.ZOOMS || '1,1.25,1.5').split(',').map(Number);
(async () => { const W = await session(1366, 768); const report = {};
  for (const [w, h] of SIZES) for (const z of ZOOMS) { const key = `wk-${w}x${h}@${z}`; const r = {};
    await W.size(Math.round(w / z), Math.round(h / z)); await W.go(URL); await W.sleep(3500);
    await W.exec(AUD + '; window.__errs = []; addEventListener("error", e => __errs.push(e.message)); addEventListener("unhandledrejection", e => __errs.push(String(e.reason)));');
    const aud = async n => { r[n] = await W.exec('return __audit(arguments[0])', n); if (process.env.SHOTS) await W.shot(`${OUT}/${key}-${n}.png`); };
    await W.ev(() => { scholarOn = false; }); await aud('title');
    await W.click('#title [data-act=newgame]'); await W.sleep(600); await aud('setup');
    await W.ev(() => { CFG.intro = true; fast = true; }); await W.click('[data-act=begin]'); await W.sleep(900); await aud('intro');
    await W.click('[data-act=introgo]'); await W.wait(() => myTurn()); await W.sleep(1200);
    await W.ev(() => { sideTab = null; renderTabs(); S.sel = -1; renderAll(); }); await W.sleep(300); await aud('board');
    await W.ev(() => { S.sel = S.f[S.hi].cap; renderAll(); }); await W.sleep(500); await aud('inspector');
    for (const t of ['realm', 'market', 'research', 'diplo', 'stand', 'help']) { await W.ev(t => { sideTab = null; openTab(t); }, t); await W.sleep(400); await aud('drawer-' + t); }
    await W.ev(() => { sideTab = null; renderTabs(); S.sel = -1; renderAll(); });
    await W.click('#setBtn'); await W.sleep(400); await aud('settings');
    await W.ev(() => { $('#settings').hidden = true; S.over = { type: 'rounds' }; finish(); }); await W.sleep(800); await aud('result');
    r.errors = await W.exec('return __errs'); r.v3 = await W.ev(() => V3.on); report[key] = r; const bad = Object.entries(r).filter(([k, v]) => Array.isArray(v) && v.length); console.log(bad.length ? 'ISSUES' : 'CLEAN ', key, bad.length ? JSON.stringify(Object.fromEntries(bad)) : '', r.v3 ? '(3D on)' : '(no WebGL)'); }
  fs.writeFileSync(OUT + '/wk-report.json', JSON.stringify(report, null, 1)); await W.quit(); })().catch(e => { console.error(e); process.exit(1); });
