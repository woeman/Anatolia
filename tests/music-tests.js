// Soundtrack tests: drives the real page in headless Chromium and checks what the music player does.
// Usage: node tests/music-tests.js [outDir]   (also runs against the standalone with the network blocked)
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..'), OUT = path.resolve(process.argv[2] || path.join(__dirname, 'out'));
fs.mkdirSync(OUT, { recursive: true });
const results = []; let page, errors = [];
const rec = (name, status, note = '') => { results.push({ name, status, note }); console.log(`${status.padEnd(6)} ${name}${note ? ' · ' + note : ''}`); };
async function test(name, fn) { const e0 = errors.length; try { const n = await fn(); const ne = errors.slice(e0); rec(name, ne.length ? 'FAIL' : 'PASS', ne.length ? 'page errors: ' + ne.join(' | ').slice(0, 300) : n || ''); } catch (e) { rec(name, 'FAIL', String(e.message || e).split('\n')[0].slice(0, 300)); } }
const ev = (f, a) => page.evaluate(f, a);
const dbg = () => ev(() => MUSIC.debug());
const sleep = ms => page.waitForTimeout(ms);
const playing = d => d.voices.filter(v => !v.paused);
const MUSIC_TITLE = id => (TITLES[id] || id); let TITLES = {};
async function open(file, offline) {
  page = await b.newPage({ viewport: { width: 1400, height: 850 } });
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  if (offline) await page.route(/^(?!file:|data:|blob:)/, r => r.abort());
  await page.goto('file://' + path.join(ROOT, file)); await sleep(2500);
}
async function startCampaign(map = 'tur') {
  await ev(map => { CFG.intro = false; fast = true; Object.assign(opt, { map, fid: map + '0' }); $('#title').hidden = true; preview(); renderSetup(); $('#setup').hidden = false; }, map);
  await page.click('[data-act=begin]'); await page.waitForFunction(() => myTurn(), null, { timeout: 90000 });
}
let b;
(async () => {
  b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await open('index.html');
  await ev(() => { localStorage.removeItem('anatolia81.settings'); });
  TITLES = await ev(() => Object.fromEntries(Object.entries(MUSIC_TRACKS).map(([k, v]) => [k, v.title])));
  await test('Nothing plays before the first click or key press', async () => { const d = await dbg(); if (d.unlocked || playing(d).length) throw Error(JSON.stringify(d)); return `cue waiting: ${d.cue}`; });
  await test('Main menu music starts on the first click, at the default volume', async () => {
    await page.mouse.click(5, 400); await sleep(3800); const d = await dbg(), p = playing(d);
    if (d.cue !== 'menu' || p.length !== 1 || p[0].id !== 'tur-menu' || p[0].t < 1) throw Error(JSON.stringify(d));
    return `Crossroads of Anatolia playing, element volume ${p[0].vol} (music volume 0.35 with loudness matching)`;
  });
  await test('Campaign setup keeps the menu music without restarting it', async () => {
    const t0 = (await dbg()).voices[0].t; await ev(() => { $('#title').hidden = true; renderSetup(); $('#setup').hidden = false; }); await sleep(1500); const d = await dbg();
    if (d.cue !== 'menu' || d.voices.length !== 1 || d.voices[0].t < t0) throw Error(JSON.stringify(d));
  });
  await test('Starting a campaign crossfades to peace music (about 3 s, never more than two pieces)', async () => {
    await startCampaign('tur'); await sleep(1200); const mid = await dbg(); await sleep(3500); const d = await dbg();
    if (d.cue !== 'peace' || playing(d).length !== 1 || !d.voices[0].id.startsWith('tur-peace') || mid.voices.length > 2) throw Error(JSON.stringify({ mid, d }));
    return `mid-fade ${mid.voices.map(v => v.id + ' ' + v.fade).join(' / ')}; then ${d.voices[0].id}`;
  });
  await test('Peace pieces rotate without repeating the one just played', async () => {
    const h0 = (await dbg()).history.length;
    for (let i = 0; i < 8; i++) {
      await page.waitForFunction(() => { const v = MUSIC.debug().voices.find(v => v.to === 1); return v && MUSIC.__dur() > 0; }, null, { timeout: 20000 });
      await ev(() => MUSIC.__seekEnd()); await sleep(4200); const d = await dbg(); if (d.voices.length > 2) throw Error(JSON.stringify(d));
    }
    const d = await dbg(), seq = d.history.slice(h0 - 1);
    if (seq.length < 8) throw Error('too few changes: ' + seq.join(', '));
    for (let i = 1; i < seq.length; i++) if (seq[i] === seq[i - 1]) throw Error('repeated: ' + seq.join(', '));
    return seq.join(' → ');
  });
  await test('A real battle switches to war music; more battles do not restart it', async () => {
    const r = await ev(() => { const me = S.hi; const c = S.f[me].cap; const q = P[c].adj.find(x => S.pv[x].o !== me); const foe = S.f.findIndex((f, i) => i !== me && f.alive); S.pv[q].o = foe; S.pv[q].a = 3; S.pv[c].a = 9; S.pv[c].sp = 0; S.sel = q; renderAll(); return { c, q }; });
    await page.click(`#card [data-act=attack][data-from="${r.c}"]`); await sleep(4000); const d1 = await dbg();
    if (d1.cue !== 'war' || playing(d1).length !== 1 || d1.voices[0].id !== 'tur-war') throw Error(JSON.stringify(d1));
    for (let i = 0; i < 12; i++) await ev(() => MUSIC.combat()); await sleep(1500); const d2 = await dbg();
    if (d2.voices.length !== 1 || d2.voices[0].t <= d1.voices[0].t) throw Error('restarted: ' + JSON.stringify({ d1, d2 }));
    return `Imperial Advance at ${d1.voices[0].t}s, still the same element at ${d2.voices[0].t}s after 12 more battles`;
  });
  await test('Peace music returns two rounds after the last battle', async () => {
    const still = await ev(() => { S.round += 1; MUSIC.update(); return MUSIC.debug().cue; });
    await ev(() => { MUSIC.__ageWar(); S.round += 2; MUSIC.update(); }); await sleep(3800); const d = await dbg();
    if (still !== 'war' || d.cue !== 'peace' || playing(d).length !== 1) throw Error(JSON.stringify({ still, d }));
    return `one round later still war; then ${d.voices[0].id}`;
  });
  await test('Music volume slider and M key mute', async () => {
    await ev(() => { renderSettings(); $('#settings').hidden = false; }); const before = playing(await dbg())[0].vol;
    await page.fill('#mvol', '0.1'); await page.$eval('#mvol', e => e.dispatchEvent(new Event('input', { bubbles: true }))); await sleep(300);
    const after = playing(await dbg())[0].vol; const saved = await ev(() => JSON.parse(localStorage.getItem('anatolia81.settings')).musicVolume);
    await page.$eval('#mvol', e => e.blur()); await page.keyboard.press('m'); await sleep(3600); const muted = await dbg();
    await page.keyboard.press('m'); await sleep(3600); const back = await dbg();
    await ev(() => { $('#settings').hidden = true; CFG.musicVolume = 0.35; cfgSave(); MUSIC.setVolume(); });
    if (!(after < before) || saved !== 0.1 || muted.voices.length || !playing(back).length || back.cue !== 'peace') throw Error(JSON.stringify({ before, after, saved, muted, back }));
    return `volume ${before} → ${after}, saved; muted with no element left; unmuted back to ${back.voices[0].id}`;
  });
  await test('Effects volume is independent of music volume', async () => {
    const r = await ev(() => { const m0 = MUSIC.debug().voices[0].vol; CFG.volume = 0.1; cfgSave(); SFX.setVolume(); const m1 = MUSIC.debug().voices[0].vol; CFG.volume = 0.6; cfgSave(); SFX.setVolume(); return { m0, m1 }; });
    if (r.m0 !== r.m1) throw Error(JSON.stringify(r));
  });
  await test('Victory plays The Anatolian Triumph once, without looping', async () => {
    await ev(() => { S.over = { type: 'domination', fi: S.hi }; finish(); }); await sleep(3800); const d = await dbg();
    if (d.cue !== 'victory' || playing(d).length !== 1 || d.voices[0].id !== 'tur-victory') throw Error(JSON.stringify(d));
    const loop = await ev(() => MUSIC.__loop()); if (loop) throw Error('loops');
    await page.click('#over [data-act=close]'); await sleep(1500); const d2 = await dbg(); if (d2.cue !== 'victory' || d2.voices[0].t < d.voices[0].t) throw Error('restarted on closing the result');
  });
  await test('Play again returns to menu music', async () => {
    await ev(() => { $('#over').hidden = false; }); await page.click('#over [data-act=again]'); await sleep(3800); const d = await dbg();
    if (d.cue !== 'menu' || playing(d).length !== 1) throw Error(JSON.stringify(d));
  });
  await test('Defeat in the Iraq campaign plays its own lament, Ashes of Uruk', async () => {
    await startCampaign('irq'); await sleep(1500);
    await ev(() => { S.over = { type: 'defeat' }; finish(); }); await sleep(3800); const d = await dbg();
    if (d.cue !== 'defeat' || playing(d).length !== 1 || d.voices[0].id !== 'irq-defeat') throw Error(JSON.stringify(d));
  });
  await test('Choosing a campaign at setup crossfades to its menu theme; choosing it again does not restart it', async () => {
    await ev(() => { $('#over').hidden = true; $('#title').hidden = true; opt.map = 'jpn'; renderSetup(); $('#setup').hidden = false; }); await sleep(4200); const d = await dbg();
    await sleep(1500); const d2 = await dbg();
    await ev(() => { opt.map = 'tur'; renderSetup(); }); await sleep(4200); const t = await dbg();
    if (d.cue !== 'menu' || playing(d).length !== 1 || d.voices[0].id !== 'jpn-menu' || d2.voices[0].t <= d.voices[0].t || t.voices.find(v => v.to === 1).id !== 'tur-menu') throw Error(JSON.stringify({ d, d2, t }));
    return 'Japan: Land of the Rising Sun; back to Turkey: Crossroads of Anatolia';
  });
  for (const map of ['irq', 'chn', 'usa', 'jpn', 'irl', 'gbr', 'pak']) await test(`${map}: peace, war and victory use the campaign's own pieces`, async () => {
    await ev(() => { $('#over').hidden = true; }); await startCampaign(map); await sleep(4200); const p = await dbg();
    await ev(() => MUSIC.combat()); await sleep(4200); const w = await dbg();
    await ev(() => { S.over = { type: 'domination', fi: S.hi }; finish(); }); await sleep(4200); const v = await dbg();
    const id = d => (d.voices.find(x => x.to === 1) || {}).id;
    if (!/-peace/.test(id(p)) || !id(p).startsWith(map) || id(w) !== map + '-war' || id(v) !== map + '-victory' || p.bad.length || v.voices.length > 2) throw Error(JSON.stringify({ p, w, v }));
    return [id(p), id(w), id(v)].map(x => x + ' (' + (x && MUSIC_TITLE(x)) + ')').join(', ');
  });
  await test('Saved game: reload and continue gives peace music, menu gives menu music', async () => {
    await ev(() => { $('#over').hidden = true; }); await startCampaign('tur'); await ev(() => save());
    await page.reload(); await sleep(2500); await page.mouse.click(5, 400); await sleep(3800); const m = await dbg();
    await page.click('#title [data-act=resume]'); await sleep(4200); const d = await dbg();
    if (m.cue !== 'menu' || d.cue !== 'peace' || playing(d).length !== 1) throw Error(JSON.stringify({ m, d }));
    await page.click('#menuBtn'); await sleep(3800); const t = await dbg(); if (t.cue !== 'menu') throw Error('menu: ' + JSON.stringify(t));
    await page.keyboard.press('Escape'); await sleep(3800); const g = await dbg(); if (g.cue !== 'peace') throw Error('back: ' + JSON.stringify(g));
  });
  await page.close();
  errors = [];
  await test('A missing music file is skipped quietly', async () => {
    page = await b.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.route(/tur-war\.mp3$/, r => r.abort()); await page.route(/tur-menu\.mp3$/, r => r.abort());
    await page.goto('file://' + path.join(ROOT, 'index.html')); await sleep(2500); await page.mouse.click(5, 400); await sleep(2500);
    const m = await dbg(); await startCampaign('tur'); await sleep(1000); await ev(() => MUSIC.combat()); await sleep(4000); const d = await dbg();
    await page.close();
    if (errs.length || !d.bad.includes('tur-war') || !m.bad.includes('tur-menu') || m.voices.length || !d.voices.some(v => !v.paused && v.id.startsWith('tur-peace'))) throw Error(JSON.stringify({ errs, m, d }));
    return 'menu silent; war cue keeps the peace music going';
  });
  await test('A campaign whose own files are missing falls back to the shared soundtrack', async () => {
    page = await b.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.route(/irq-[\w-]+\.mp3$/, r => r.abort());
    await page.goto('file://' + path.join(ROOT, 'index.html')); await sleep(2500); await page.mouse.click(5, 400); await sleep(1500);
    await startCampaign('irq'); await sleep(5000); const d = await dbg(); await page.close();
    const v = d.voices.find(x => x.to === 1);
    if (errs.length || !v || !v.id.startsWith('tur-peace') || v.paused) throw Error(JSON.stringify({ errs, d }));
    return `Iraq peace files blocked: ${v.id} plays instead`;
  });
  await test('Standalone file, network blocked: the soundtrack plays from embedded data', async () => {
    await open('dist/Anatolia-81-Soundtrack-Edition.html', true); await page.mouse.click(5, 400); await sleep(3800); const m = await dbg();
    await startCampaign('tur'); await sleep(4200); const d = await dbg();
    await startCampaign('pak'); await sleep(4200); const k = await dbg(); await page.close();
    const kv = k.voices.find(x => x.to === 1);
    if (m.cue !== 'menu' || playing(m).length !== 1 || m.voices[0].t < 1 || d.cue !== 'peace' || playing(d).length !== 1 || d.bad.length || !kv || !kv.id.startsWith('pak-peace') || kv.paused || k.bad.length) throw Error(JSON.stringify({ m, d, k }));
    return `menu at ${m.voices[0].t}s, then ${d.voices[0].id}; Pakistan: ${kv.id} at ${kv.t}s`;
  });
  await b.close();
  fs.writeFileSync(path.join(OUT, 'music-results.json'), JSON.stringify(results, null, 1));
  const c = s => results.filter(r => r.status === s).length; console.log(`\n${c('PASS')} passed, ${c('FAIL')} failed`);
})();
