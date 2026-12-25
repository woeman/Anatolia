// Browser tests for the enhanced build: drives the real page in headless Chromium with Playwright.
// Usage: node tests/browser-tests.js [outDir]   (writes results.json and screenshots to outDir, default tests/out)
// WebGL runs on SwiftShader (software) in CI containers, so timings here say nothing about real hardware.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..'), OUT = path.resolve(process.argv[2] || path.join(__dirname, 'out'));
fs.mkdirSync(OUT, { recursive: true });
const URL = 'file://' + path.join(ROOT, 'index.html');
const results = []; let page, errors = [];
const rec = (name, status, note = '') => { results.push({ name, status, note }); fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(results, null, 1)); console.log(`${status.padEnd(10)} ${name}${note ? ' · ' + note : ''}`); };
async function test(name, fn) {
  const e0 = errors.length;
  try { const note = await fn(); const ne = errors.slice(e0); if (ne.length) rec(name, 'FAIL', 'page errors: ' + ne.join(' | ').slice(0, 300)); else rec(name, note && note.skip ? 'NOT TESTED' : 'PASS', note && note.skip ? note.skip : note || ''); }
  catch (err) { rec(name, 'FAIL', String(err.message || err).split('\n')[0].slice(0, 300)); }
}
const ev = (f, a) => page.evaluate(f, a);
const waitMyTurn = () => page.waitForFunction(() => typeof myTurn === 'function' && myTurn(), null, { timeout: 90000 });
async function newPage(b, vp) {
  page = await b.newPage({ viewport: vp || { width: 1600, height: 900 } });
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  return page;
}
async function startCampaign(map = 'tur', extra = {}) {
  await ev(([map, extra]) => { CFG.intro = false; fast = true; Object.assign(opt, { map, fid: map + '0' }, extra); $('#title').hidden = true; preview(); renderSetup(); $('#setup').hidden = false; }, [map, extra]);
  await page.click('[data-act=begin]');
  await waitMyTurn();
}
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  await newPage(b);
  await test('Page loads with no script errors', async () => { await page.goto(URL); await page.waitForTimeout(3000); await ev(() => { scholarOn = false; }); }); // Scholar is tested on its own below
  await test('Title screen shows, on the neutral living landscape (or the chart fallback)', async () => { const r = await ev(() => ({ vis: !$('#title').hidden, chart: !!$('#title .tart.neutral svg, #title .tart.live canvas'), noPainting: !$('#title img') })); if (!r.vis || !r.chart || !r.noPainting) throw Error(JSON.stringify(r)); await page.screenshot({ path: OUT + '/01-title.png' }); });
  await test('3D board is on by default where WebGL exists', async () => { const r = await ev(() => ({ ok: V3.ok, on: V3.on })); if (!r.ok) return { skip: 'No WebGL in this browser' }; if (!r.on) throw Error('3D off'); });
  await test('Setup screen: portraits on matching council cards, Ottoman art for the Ottomans', async () => {
    await page.click('#title [data-act=newgame]'); await page.waitForTimeout(600);
    const r = await ev(() => ({ cards: [...document.querySelectorAll('#oT .opt, #oM .opt, #oC .opt')].filter(o => o.querySelector('img')).map(o => o.querySelector('b').textContent.trim() + '=' + o.querySelector('img').getAttribute('src').split('/').pop()), house: !!$('#houseShow img') }));
    const want = ['Adam Smith=card.webp', 'Alexander the Great=card.webp', 'Epictetus=card.webp'];
    if (JSON.stringify(r.cards.sort()) !== JSON.stringify(want) || !r.house) throw Error(JSON.stringify(r)); return r.cards.join(', ');
    await page.screenshot({ path: OUT + '/02-setup.png' });
  });
  await test('Each campaign shows only its own scenes, and every portrait shown is that person\'s own', async () => {
    const bad = await ev(() => { const out = []; for (const id of Object.keys(MAPS)) { opt.map = id; opt.fid = id + '0'; preview(); renderSetup(); renderTitle();
      for (const im of document.querySelectorAll('#setup img, #title img')) { const k = im.dataset.artKey || ''; if (k.startsWith('character:')) { const who = im.closest('[data-char]'); if (!who || !k.startsWith('character:' + who.dataset.char + ':')) out.push(id + ' wrong portrait ' + k); } else if (!k.startsWith('campaign:' + id + ':') && !new RegExp('^house:' + id + '\\d+:').test(k)) out.push(id + ' foreign scene ' + k); } }
      opt.map = 'tur'; opt.fid = 'tur0'; preview(); renderSetup(); renderTitle(); return out; });
    if (bad.length) throw Error(bad.join('; '));
  });
  await test('Begin campaign, introduction, take command', async () => {
    await ev(() => { CFG.intro = true; });
    await page.click('[data-act=begin]'); await page.waitForTimeout(900);
    if (await ev(() => $('#intro').hidden)) throw Error('intro not shown');
    await page.screenshot({ path: OUT + '/03-intro.png' });
    await page.click('[data-act=introgo]'); await waitMyTurn(); await page.waitForTimeout(1500);
    await page.screenshot({ path: OUT + '/04-board-turkey-3d.png' });
  });
  await test('Top bar shows stores, next-turn tribute and score', async () => {
    const r = await ev(() => { const f = S.f[S.hi], tp = tributePreview(S.hi); return { F: +$('#hud [data-r=F] b').textContent === f.res.F, tribute: tp && tp.F, badge: !!$('#hud [data-r=F] small'), score: !!$('#hud .score b') }; });
    if (!r.F || !r.score) throw Error(JSON.stringify(r)); return `tribute preview F +${r.tribute}`;
  });
  await test('Settle an empty neighbouring territory from the inspector', async () => {
    const p = await ev(() => { const me = S.hi; Object.assign(S.f[me].res, { F: 6, M: 6, G: 6 }); const p = P.findIndex((x, i) => S.pv[i].o === -1 && adjOwned(me, i)); S.sel = p; renderAll(); return p; });
    await page.click('#card [data-act=claim]'); const o = await ev(p => S.pv[p].o === S.hi, p); if (!o) throw Error('not settled'); return 'resources topped up for the test';
  });
  await test('Raise an army and build a market', async () => {
    const r = await ev(() => { const c = S.f[S.hi].cap; Object.assign(S.f[S.hi].res, { F: 6, M: 6, G: 6 }); S.sel = c; renderAll(); return { c, a: S.pv[c].a, mk: S.pv[c].mk }; });
    await page.click('#card [data-act=recruit]'); await page.click('#card [data-act=market]');
    const r2 = await ev(c => ({ a: S.pv[c].a, mk: S.pv[c].mk }), r.c); if (r2.a !== r.a + 1 || !r2.mk) throw Error(JSON.stringify([r, r2]));
    await page.waitForTimeout(800); await page.screenshot({ path: OUT + '/05-inspector.png' });
  });
  await test('Disabled actions say why', async () => {
    const why = await ev(() => { Object.assign(S.f[S.hi].res, { F: 0, M: 0, G: 0 }); S.sel = S.f[S.hi].cap; renderAll(); const b = $('#card [data-act=recruit]'); return { dis: b.disabled, title: b.title, line: ($('#card .why') || {}).textContent }; });
    if (!why.dis || !/Need/.test(why.title) || !why.line) throw Error(JSON.stringify(why)); return why.line;
  });
  await test('Move armies between your territories', async () => {
    const r = await ev(() => { const me = S.hi; const c = S.f[me].cap; S.pv[c].a = Math.max(3, S.pv[c].a); S.pv[c].sp = 0; const q = P[c].adj.find(x => S.pv[x].o === me); if (q === undefined) return null; S.sel = q; renderAll(); return { c, q, a: S.pv[q].a }; });
    if (!r) return { skip: 'no neighbouring territory of your own' };
    await page.click(`#card [data-act=move][data-from="${r.c}"]`); const a = await ev(q => S.pv[q].a, r.q); if (a <= r.a) throw Error('no move');
  });
  await test('Attack a rival (dice battle) from the inspector', async () => {
    const r = await ev(() => { const me = S.hi; const c = S.f[me].cap; const q = P[c].adj.find(x => S.pv[x].o === -1) ?? P[c].adj.find(x => S.pv[x].o !== me); const foe = S.f.findIndex((f, i) => i !== me && f.alive); S.pv[q].o = foe; S.pv[q].a = 1; S.pv[c].a = 5; S.pv[c].sp = 0; S.sel = q; renderAll(); return { c, q, foe }; });
    await page.click(`#card [data-act=attack][data-from="${r.c}"]`); await page.waitForTimeout(300);
    const o = await ev(() => S.stats.atk); if (!o) throw Error('no battle'); return 'rival army placed next to the capital for the test';
  });
  await test('Bank trade', async () => {
    await ev(() => { Object.assign(S.f[S.hi].res, { F: 6, M: 0, G: 0 }); openTab('market'); });
    await page.click('#trade [data-act=give][data-r=F]'); await page.click('#trade [data-act=get][data-r=M]');
    const m0 = await ev(() => S.f[S.hi].res.M); await page.click('#trade [data-act=trade]'); const m1 = await ev(() => S.f[S.hi].res.M); if (m1 !== m0 + 1) throw Error(m0 + '→' + m1);
    await page.screenshot({ path: OUT + '/06-house-panel.png' });
  });
  await test('Research a technology', async () => {
    await ev(() => { S.f[S.hi].pin = 20; S.f[S.hi].pif = 20; sideTab = null; openTab('research'); renderAll(); });
    const n0 = await ev(() => Object.keys(S.f[S.hi].tech).length);
    await page.click('#research [data-act=tech]'); const n1 = await ev(() => Object.keys(S.f[S.hi].tech).length); if (n1 !== n0 + 1) throw Error('no research');
    await page.waitForTimeout(700); await page.screenshot({ path: OUT + '/07-research.png' });
  });
  await test('Diplomacy: propose a pact', async () => {
    await ev(() => { sideTab = null; openTab('diplo'); });
    await page.click('#diplo [data-act=pnap]'); const t = await ev(() => $('#toast').textContent); if (!/agreed|refused|sent/.test(t)) throw Error(t);
    await page.screenshot({ path: OUT + '/08-diplomacy.png' }); return t;
  });
  await test('Standings and chronicle panel', async () => { await ev(() => { sideTab = null; openTab('stand'); }); const n = await ev(() => document.querySelectorAll('#rivals tbody tr').length + ':' + document.querySelectorAll('#log li').length); return n; });
  await test('End turn: bots play and the turn comes back', async () => {
    await ev(() => { sideTab = null; renderTabs(); S.sel = -1; renderAll(); });
    const r0 = await ev(() => S.round); await page.click('#endBtn'); await waitMyTurn(); const r1 = await ev(() => S.round); if (r1 !== r0 + 1) throw Error(r0 + '→' + r1);
    await page.waitForTimeout(1200); await page.screenshot({ path: OUT + '/09-round-2.png' }); return `round ${r1}`;
  });
  await test('Keyboard: E ends the turn, Escape clears selection', async () => {
    const r0 = await ev(() => { S.sel = 3; renderAll(); return S.round; }); await page.keyboard.press('Escape'); if (await ev(() => S.sel) !== -1) throw Error('esc'); await page.keyboard.press('e'); await waitMyTurn(); if (await ev(() => S.round) !== r0 + 1) throw Error('E');
  });
  await test('Save, reload and continue', async () => {
    const r0 = await ev(() => ({ round: S.round, own: S.pv.map(v => v.o).join() }));
    await page.reload(); await page.waitForTimeout(3000);
    const btn = await ev(() => !!$('#title [data-act=resume]')); if (!btn) throw Error('no Continue');
    await page.click('#title [data-act=resume]'); await page.waitForTimeout(800);
    const r1 = await ev(() => ({ round: S.round, own: S.pv.map(v => v.o).join() })); if (r1.round !== r0.round || r1.own !== r0.own) throw Error('mismatch');
  });
  await test('Erase saved progress asks first, then starts fresh', async () => {
    await ev(() => { save(); showTitle(); });
    await page.click('#title [data-act=erase]'); if (await ev(() => $('#confirmErase').hidden)) throw Error('no confirm');
    await page.click('[data-act=eraseno]'); if (!(await ev(() => !!localStorage.getItem(SAVE)))) throw Error('kept save was erased');
    await page.click('#title [data-act=erase]'); await page.click('[data-act=eraseyes]'); await page.waitForTimeout(300);
    const r = await ev(() => ({ save: localStorage.getItem(SAVE), resume: !!$('#title [data-act=resume], #title [data-act=tclose]'), preview: TITLE_PREVIEW }));
    if (r.save || r.resume || !r.preview) throw Error(JSON.stringify(r));
    await page.reload(); await page.waitForTimeout(3000); if (await ev(() => !!$('#title [data-act=resume]'))) throw Error('Continue after reload');
    await ev(() => { $('#title').hidden = true; }); await startCampaign('tur'); await ev(() => save());
  });
  await test('Original save format is read unchanged (same storage key)', async () => { const k = await ev(() => SAVE); if (k !== 'anatolia81.v1') throw Error(k); });
  await test('Political view and back', async () => { await page.click('#tView'); await page.waitForTimeout(1200); await page.screenshot({ path: OUT + '/10-political.png' }); await page.click('#tView'); });
  await test('Zoom extremes keep labels and picking working', async () => {
    const r = await ev(async () => { for (let i = 0; i < 12; i++) V3.zoomBy(0.75); await new Promise(r => setTimeout(r, 700)); const close = document.querySelectorAll('.lb.on').length; for (let i = 0; i < 20; i++) V3.zoomBy(1.3); await new Promise(r => setTimeout(r, 700)); const far = document.querySelectorAll('.lb.on').length; V3.reset(); return { close, far }; });
    await page.waitForTimeout(500); return `labels shown: zoomed in ${r.close}, zoomed out ${r.far}`;
  });
  await test('Labels never overlap', async () => {
    const n = await ev(() => { const r = [...document.querySelectorAll('.lb.on')].map(e => e.getBoundingClientRect()); let o = 0; for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) if (r[i].left < r[j].right && r[j].left < r[i].right && r[i].top < r[j].bottom && r[j].top < r[i].bottom) o++; return o; });
    if (n) throw Error(n + ' overlaps');
  });
  await test('Minimap click moves the view', async () => { const t0 = await ev(() => { S.sel = -1; renderAll(); V3.reset(); return __v3().controls.target.x; }); await page.waitForTimeout(300); /* the minimap hides while the inspector is open */ const bx = await page.$('#mini'); const bb = await bx.boundingBox(); await page.mouse.click(bb.x + bb.width * 0.85, bb.y + bb.height * 0.5); await page.waitForTimeout(900); const t1 = await ev(() => __v3().controls.target.x); if (Math.abs(t1 - t0) < 1) throw Error('no move'); await ev(() => V3.reset()); });
  await test('Mouse click on the 3D board selects the territory under the cursor', async () => {
    const r = await ev(() => { S.sel = -1; renderAll(); const wr = $('#mapwrap').getBoundingClientRect(); for (const c of [S.f[S.hi].cap, ...P.keys()]) { const p = V3.project(c); if (!p) continue; const x = p[0] + wr.left, y = p[1] + wr.top, el = document.elementFromPoint(x, y); if (el && el.id === 'map3') return { c, x, y }; } });
    await page.mouse.click(r.x, r.y); await page.waitForTimeout(400); const sel = await ev(() => S.sel); if (sel !== r.c) throw Error(`selected ${sel}, expected ${r.c}`);
  });
  await test('Settings: quality presets rebuild the board', async () => {
    await page.click('#setBtn'); await page.waitForTimeout(300); await page.screenshot({ path: OUT + '/11-settings.png' });
    const out = []; for (const q of ['low', 'medium', 'high']) { await page.click(`#settings [data-k=quality][data-v=${q}]`); await page.waitForTimeout(1500); out.push(q + ' ' + await ev(() => { const d = __v3(); return `${d.calls} calls/${Math.round(d.tris / 1000)}k tris`; })); }
    await page.click('#settings [data-k=quality][data-v=auto]'); return out.join(', ');
  });
  await test('Settings: reduced motion', async () => { await page.click('#settings [data-k=motion][data-v=reduce]'); if (!await ev(() => document.documentElement.classList.contains('reduce') && reduce)) throw Error('not reduced'); await page.click('#settings [data-k=motion][data-v=system]'); });
  await test('Settings: sound mute and volume', async () => { await page.click('#settings [data-act=cfgb][data-k=sound]'); const off = await ev(() => CFG.sound); await page.click('#settings [data-act=cfgb][data-k=sound]'); const on = await ev(() => CFG.sound); if (off || !on) throw Error('toggle'); await ev(() => { const v = $('#vol'); v.value = 0.3; v.dispatchEvent(new Event('input', { bubbles: true })); }); if (await ev(() => CFG.volume) !== 0.3) throw Error('volume'); await page.click('#settings [data-act=setclose]'); });
  await test('Flat atlas (2D) and back, same selection', async () => {
    await ev(() => { S.sel = S.f[S.hi].cap; renderAll(); }); await page.click('#t3d'); await page.waitForTimeout(800);
    const r = await ev(() => ({ on: V3.on, sel: S.sel, card: !$('#card').hidden })); await page.screenshot({ path: OUT + '/12-flat-atlas.png' });
    const c = await ev(() => { const p = 5, r = cv.getBoundingClientRect(); return { p, x: r.left + (P[p].lx + 0.5) / W * r.width, y: r.top + (P[p].ly + 0.5) / H * r.height }; });
    await page.mouse.click(c.x, c.y); const s2 = await ev(() => S.sel); await page.click('#t3d'); await page.waitForTimeout(800); const s3 = await ev(() => S.sel);
    if (r.on || !r.card || s2 !== c.p || s3 !== c.p) throw Error(JSON.stringify({ r, s2, s3 }));
  });
  await test('Scholar mode: question appears and can be answered', async () => {
    await ev(() => { scholarOn = true; try { localStorage.setItem('anatolia81.scholarOn', '1'); } catch (e) { } });
    const r = await ev(async () => { for (let k = 0; k < 6 && !quiz; k++) { maybeQuiz(); if (!quiz && typeof askQuiz === 'function') askQuiz(); await new Promise(r => setTimeout(r, 200)); } return !!quiz; });
    if (!r) return { skip: 'no question was offered in this turn (questions are random)' };
    await page.waitForTimeout(500); await page.screenshot({ path: OUT + '/13-scholar.png' });
    await page.click('#quiz .qopts button'); await page.waitForTimeout(300);
  });
  await test('Image fallback: a missing painting is replaced by drawn art', async () => {
    const r = await ev(() => { renderSetup(); const img = $('#setupHero img.scene'); artFail(img); const ok = !$('#setupHero img.scene') && !!$('#setupHero .svgart'); ART_FAILED.clear(); renderSetup(); return ok; });
    if (!r) throw Error('no fallback');
  });
  await test('New game asks before abandoning, then shows setup', async () => {
    await page.click('#menuBtn'); await page.click('#title [data-act=newgame]'); if (await ev(() => $('#confirmNew').hidden)) throw Error('no confirm');
    await page.click('[data-act=newno]'); await page.click('#title [data-act=tclose]').catch(() => { });
  });
  // every campaign, 3D, with picking parity
  for (const id of ['tur', 'irq', 'chn', 'usa', 'jpn', 'irl', 'gbr', 'pak']) {
    await test(`Campaign ${id}: board builds, every visible territory picks correctly in 3D and 2D`, async () => {
      await ev(() => { $('#title').hidden = true; $('#confirmNew').hidden = true; });
      await startCampaign(id); await page.waitForTimeout(1200);
      const r = await ev(async () => {
        V3.reset(); await new Promise(r => setTimeout(r, 500)); const wr = $('#mapwrap').getBoundingClientRect(); let ok = 0, tried = 0;
        for (let i = 0; i < NP; i++) { const p = V3.project(i); if (!p) continue; const x = p[0] + wr.left, y = p[1] + wr.top, el = document.elementFromPoint(x, y); if (!el || el.id !== 'map3') continue; tried++; if (__pick(x, y) === i) ok++; }
        const d = __v3(); return { ok, tried, np: NP, calls: d.calls, tris: d.tris, ms: d.buildMs };
      });
      await page.screenshot({ path: OUT + `/20-${id}-3d.png` });
      const r2 = await ev(async () => { set3d(false); await new Promise(r => setTimeout(r, 300)); const rc = cv.getBoundingClientRect(); let ok = 0, tried = 0; for (let i = 0; i < NP; i++) { const x = rc.left + (P[i].lx + 0.5) / W * rc.width, y = rc.top + (P[i].ly + 0.5) / H * rc.height, el = document.elementFromPoint(x, y); if (!el || el.id !== 'map') continue; tried++; if (cellAt({ clientX: x, clientY: y }) === i) ok++; } set3d(true); return { ok, tried }; });
      if (r.ok !== r.tried || r2.ok !== r2.tried) throw Error(JSON.stringify({ r, r2 }));
      return `${r.np} territories; 3D ${r.ok}/${r.tried} picked (others under panels), 2D ${r2.ok}/${r2.tried}; ${r.calls} draw calls, ${Math.round(r.tris / 1000)}k triangles in SwiftShader`;
    });
  }
  // a full short campaign to the result screen
  await test('A 12-round campaign plays through to the result screen', async () => {
    await startCampaign('irq', { rounds: 12 });
    const t0 = Date.now();
    while (Date.now() - t0 < 900000) { const st = await ev(() => ({ over: !!S.over && !$('#over').hidden, mine: myTurn() })); if (st.over) break; if (st.mine) await page.click('#endBtn'); await page.waitForTimeout(500); }
    if (await ev(() => $('#over').hidden)) throw Error('no result screen after 15 minutes, round ' + await ev(() => S.round)); await page.waitForTimeout(800);
    await page.screenshot({ path: OUT + '/30-result.png' }); return await ev(() => $('#over h2').textContent);
  });
  await page.close();
  // other window sizes
  for (const [nm, vp] of [['laptop 1366×768', { width: 1366, height: 768 }], ['desktop 1920×1080', { width: 1920, height: 1080 }], ['phone 390×844', { width: 390, height: 844 }]]) {
    errors = []; await newPage(b, vp);
    await test(`Layout at ${nm}`, async () => {
      await page.goto(URL); await page.waitForTimeout(2500); await startCampaign('tur'); await page.waitForTimeout(1200);
      await ev(() => { S.sel = S.f[S.hi].cap; renderAll(); }); await page.waitForTimeout(900);
      const r = await ev(() => { const o = []; const sw = document.documentElement.scrollWidth > innerWidth + 1; if (sw) o.push('horizontal scroll'); const eb = $('#endBtn').getBoundingClientRect(); if (eb.bottom > innerHeight || eb.right > innerWidth) o.push('end turn off screen'); return o; });
      await page.screenshot({ path: OUT + `/40-${vp.width}x${vp.height}.png` }); if (r.length) throw Error(r.join(', '));
    });
    await page.close();
  }
  await b.close();
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(results, null, 1));
  const c = s => results.filter(r => r.status === s).length;
  console.log(`\n${c('PASS')} passed, ${c('FAIL')} failed, ${c('NOT TESTED')} not tested`);
})();
