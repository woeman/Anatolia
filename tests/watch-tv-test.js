// The long Watch mode (js/watch-tv.js) in a real browser: plays shows to their end on a clock the test turns by hand, so a
// four-minute game takes a few seconds, and checks for page errors, stuck games and anything written to the player's storage.
//   URL=http://127.0.0.1:8765/index.html node tests/watch-tv-test.js [queries...]
//   e.g. node tests/watch-tv-test.js "style=grand&seed=21" "style=jpn&how=sword&seed=5"
// SHOTS=dir keeps a picture every EVERY seconds of show time (default 30), at VIEW (default 1920x1080).
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const URL = process.env.URL || 'http://127.0.0.1:8765/index.html', SHOTS = process.env.SHOTS, EVERY = +(process.env.EVERY || 30), [W, H] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const list = process.argv.slice(2).length ? process.argv.slice(2) : ['style=sword&seed=1', 'style=coin&seed=2', 'style=quill&seed=3', 'style=crown&seed=4', 'style=postcards&seed=5', 'style=ages&seed=6', 'style=grand&seed=7'];
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let bad = 0;
  for (const q of list) {
    const ctx = await b.newContext({ viewport: { width: Math.round(W / 3), height: Math.round(H / 3) } }), p = await ctx.newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
    await p.goto(new global.URL('assets/icons/favicon-32.png', URL).href); // the player's own storage, before the show
    await p.evaluate(() => { localStorage.setItem('anatolia81.v1', 'mine'); localStorage.setItem('anatolia81.settings', '{"quality":"low"}'); });
    await p.addInitScript(() => { window.__T = 1000; performance.now = () => window.__T; Date.now = () => 1.77e12 + window.__T; });
    await p.goto(`${URL}?watch=1&tv=1&${q}`);
    await p.evaluate(() => { WATCHTV.hold(); window.__to = async (ms, draw) => { while (WATCHTV.clock < ms && !WATCHTV.over && !WATCHTV.dead) { window.__T += 100; WATCHTV.beat(window.__T, true); await new Promise(r => setTimeout(r, WATCHTV.cover ? 25 : 0)); } if (draw) for (let i = 0; i < 2; i++) { window.__T += 16; WATCHTV.beat(window.__T, !i); } return [WATCHTV.clock, WATCHTV.over, WATCHTV.dead]; }; });
    let r, t = 0; const dir = SHOTS && path.resolve(SHOTS); if (dir) fs.mkdirSync(dir, { recursive: true });
    do { t += dir ? EVERY * 1000 : 60000; r = await p.evaluate(([ms, d]) => __to(ms, d), [t, !!dir]); if (dir) { await p.setViewportSize({ width: W, height: H }); await p.evaluate(ms => __to(ms, true), t + 60); await p.screenshot({ path: `${dir}/${q.replace(/\W+/g, '-')}-${String(t / 1000).padStart(4, '0')}.jpg`, quality: 85, timeout: 240000 }); await p.setViewportSize({ width: Math.round(W / 3), height: Math.round(H / 3) }); } } while (!r[1] && !r[2] && t < 3.6e6);
    const said = await p.evaluate(() => WATCHTV.seconds), slips = await p.evaluate(() => WATCHTV.log.filter(l => l[1] === 'error').map(l => l[2]));
    await p.goto(new global.URL('assets/icons/favicon-32.png', URL).href); const kept = await p.evaluate(() => [localStorage.length, localStorage.getItem('anatolia81.v1'), localStorage.getItem('anatolia81.settings')]);
    const ok = r[1] && !errs.length && !slips.length && kept[0] === 2 && kept[1] === 'mine' && kept[2] === '{"quality":"low"}'; if (!ok) bad++;
    console.log(ok ? 'ok ' : 'BAD', q.padEnd(30), `${(r[0] / 1000).toFixed(0)} s (said ${said})`, errs.slice(0, 3), slips, ok ? '' : kept); await ctx.close();
  }
  await b.close(); process.exit(bad ? 1 : 0);
})();
