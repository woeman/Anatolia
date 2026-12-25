// Close-up renders of the sculpted landmark models on each campaign's 3D board.
// Usage: node tests/landmarks-shots.js [outDir] [ids...]   Serves the folder over HTTP, since models load with fetch().
const { chromium } = require('playwright');
const http = require('http'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..'), OUT = path.resolve(process.argv[2] || path.join(__dirname, 'out', 'landmarks'));
const IDS = process.argv.slice(3).length ? process.argv.slice(3) : ['tur', 'irq', 'pak', 'chn', 'jpn', 'usa', 'irl', 'gbr'];
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
(async () => {
  await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errors = [];
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`http://localhost:${port}/index.html`); await page.waitForFunction(() => typeof MODELS3D !== 'undefined');
  const models = () => page.evaluate(() => ({ loaded: Object.keys(MODELS3D.geo).length, failed: MODELS3D.failed, ms: MODELS3D.ms })), out = {};
  for (const id of IDS) {
    await page.evaluate(map => { CFG.intro = false; fast = true; Object.assign(opt, { map, fid: map + '0' }); $('#title').hidden = true; preview(); renderSetup(); $('#setup').hidden = false; }, id);
    await page.click('[data-act=begin]', { force: true });
    await page.waitForFunction(() => typeof myTurn === 'function' && myTurn(), null, { timeout: 90000 });
    await page.waitForFunction(id => MODELS3D.done[id], id, { timeout: 60000 }); // each campaign fetches its own models
    await page.waitForTimeout(1500);
    const r = await page.evaluate(() => { const d = __v3(); return { sculpted: V3.sculpted, calls: d.calls, tris: d.tris, buildMs: d.buildMs }; });
    await page.screenshot({ path: `${OUT}/${id}-board.png` });
    // fly in close over the province with the most sculpted pieces
    await page.evaluate(() => { const d = __v3(); const cnt = d.tiles.map(t => (t.inst || []).length); const i = cnt.indexOf(Math.max(...cnt)); S.sel = -1; renderAll(); V3.focus(i); for (let k = 0; k < 5; k++) V3.zoomBy(0.72); });
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${OUT}/${id}-close.png` });
    out[id] = r; console.log(id, JSON.stringify(r));
    await page.evaluate(() => { $('#title').hidden = true; });
  }
  out.models = await models(); out.errors = errors; fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(out, null, 1)); console.log(JSON.stringify(out.models), errors.slice(0, 5));
  await b.close(); srv.close();
})();
