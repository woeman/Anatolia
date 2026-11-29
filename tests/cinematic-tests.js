// Opening film tests: drives the real page (and the standalone, offline) in headless Chromium.
// Usage: node tests/cinematic-tests.js [outDir]
// Playwright sets navigator.webdriver, which keeps the film from showing itself, so each test opens it with CINE.show().
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..'), OUT = path.resolve(process.argv[2] || path.join(__dirname, 'out'));
fs.mkdirSync(OUT, { recursive: true });
const results = []; let page, errors = [], b;
const rec = (name, status, note = '') => { results.push({ name, status, note }); console.log(`${status.padEnd(6)} ${name}${note ? ' · ' + note : ''}`); };
async function test(name, fn) { const e0 = errors.length; try { const n = await fn(); const ne = errors.slice(e0); rec(name, ne.length ? 'FAIL' : 'PASS', ne.length ? 'page errors: ' + ne.join(' | ').slice(0, 300) : n || ''); } catch (e) { rec(name, 'FAIL', String(e.message || e).split('\n')[0].slice(0, 300)); } }
const ev = (f, a) => page.evaluate(f, a);
const sleep = ms => page.waitForTimeout(ms);
async function open(file, offline) {
  page = await b.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  if (offline) await page.route(/^(?!file:|data:|blob:)/, r => r.abort());
  await page.goto('file://' + path.join(ROOT, file)); await sleep(2000);
}
async function suite(file, tag, offline) {
  await open(file, offline);
  await test(`${tag}: the film waits on its first frame behind "Click to begin"`, async () => {
    await ev(() => CINE.show()); await page.waitForFunction(() => $('#cine video') && $('#cine video').readyState >= 3, null, { timeout: 30000 });
    const s = await ev(() => ({ open: CINE.open, gate: getComputedStyle($('#cine .cgate')).opacity, paused: $('#cine video').paused, src: $('#cine video').src.slice(0, 5) }));
    if (!s.open || s.gate !== '1' || !s.paused || !s.src) throw Error(JSON.stringify(s));
    await page.screenshot({ path: path.join(OUT, `cine-${tag}-gate.jpg`), quality: 70 });
    return `src ${s.src}…`;
  });
  await test(`${tag}: the click starts the film and the menu music from the top`, async () => {
    await page.mouse.click(720, 450); await page.waitForFunction(() => $('#cine video').currentTime > 3, null, { timeout: 20000 });
    const s = await ev(() => ({ t: $('#cine video').currentTime, paused: $('#cine video').paused, music: MUSIC.debug().voices.filter(v => !v.paused).map(v => [v.id, v.t]) }));
    if (s.paused || s.t < 2) throw Error(JSON.stringify(s));
    const m = s.music[0]; if (!m || m[0] !== 'tur-menu' || Math.abs(m[1] - s.t) > 1.5) throw Error('music out of step: ' + JSON.stringify(s));
    await page.screenshot({ path: path.join(OUT, `cine-${tag}-playing.jpg`), quality: 70 });
    return `film ${s.t.toFixed(1)} s, music ${m[1]} s`;
  });
  await test(`${tag}: a second click skips to the title screen, and it is marked seen`, async () => {
    await page.mouse.click(720, 450); await page.waitForFunction(() => !CINE.open, null, { timeout: 40000 }).catch(() => { });
    const s = await ev(() => ({ open: CINE.open, title: !$('#title').hidden, seen: localStorage.getItem('vassalia.filmSeen') }));
    if (s.open || !s.title || s.seen !== '1') throw Error(JSON.stringify(s));
  });
  await test(`${tag}: Escape skips it too, and game shortcuts don't fire underneath`, async () => {
    await ev(() => CINE.show()); await page.waitForFunction(() => $('#cine video') && $('#cine video').readyState >= 3, null, { timeout: 30000 });
    await page.keyboard.press('Enter'); await sleep(1500); await page.keyboard.press('m'); await page.keyboard.press('Escape'); await page.waitForFunction(() => !CINE.open, null, { timeout: 40000 }).catch(() => { });
    const s = await ev(() => ({ open: CINE.open, music: CFG.music, title: !$('#title').hidden }));
    if (s.open || !s.music || !s.title) throw Error(JSON.stringify(s));
  });
  await test(`${tag}: it plays to the end and closes by itself`, async () => {
    await ev(() => CINE.show()); await page.waitForFunction(() => $('#cine video') && $('#cine video').readyState >= 3, null, { timeout: 30000 }); await page.mouse.click(720, 450); await sleep(500);
    const d = await ev(() => $('#cine video').duration); await ev(() => { $('#cine video').currentTime = $('#cine video').duration - 1; });
    await page.waitForFunction(() => !CINE.open, null, { timeout: 40000 }).catch(() => { });
    const open = await ev(() => CINE.open); if (open) throw Error('still open');
    return `duration ${d.toFixed(1)} s`;
  });
  await test(`${tag}: Settings > Watch it now replays it; the setting is saved`, async () => {
    await ev(() => { renderSettings(); $('#settings').hidden = false; });
    await page.click('[data-act=cfg][data-k=film][data-v=always]'); await page.click('[data-act=film]'); await sleep(300);
    const s = await ev(() => ({ open: CINE.open, film: JSON.parse(localStorage.getItem('anatolia81.settings')).film }));
    await ev(() => CINE.close()); await page.waitForFunction(() => !CINE.open, null, { timeout: 40000 }).catch(() => { });
    if (!s.open || s.film !== 'always') throw Error(JSON.stringify(s));
  });
  await page.close();
}
(async () => {
  b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  await suite('index.html', 'multi-file');
  if (fs.existsSync(path.join(ROOT, 'dist/Vassalia.html'))) await suite('dist/Vassalia.html', 'standalone', true);
  await b.close();
  fs.writeFileSync(path.join(OUT, 'cinematic-results.json'), JSON.stringify(results, null, 1));
  const fails = results.filter(r => r.status !== 'PASS').length;
  console.log(`\n${results.length - fails} of ${results.length} passed`); process.exit(fails ? 1 : 0);
})();
