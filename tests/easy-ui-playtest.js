// UI playtest of the Easy game and Watch mode on every map (Chromium, laptop screen).
// Easy: plays a whole game through the real screen the way a new player would: press Hint, click the button on the
// province card that does what the Hint says (or End turn), and checks that the card always offers that move.
// Watch: lets Watch play a whole game. Both report page and console errors, stuck turns, layout problems
// (tests/lib/layout-audit.js), how long the game took, and take screenshots along the way.
//   URL=http://127.0.0.1:8765/index.html node tests/easy-ui-playtest.js [maps] [modes=easy,watch]
// BOARD=3d plays on the 3D board (slow on a software renderer); the default is the flat atlas.
'use strict';
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const URL = process.env.URL || ('file://' + ROOT + '/index.html');
const OUT = path.resolve(process.env.OUT || path.join(__dirname, 'out', 'easy-ui')); fs.mkdirSync(OUT, { recursive: true });
const AUD = fs.readFileSync(path.join(__dirname, 'lib/layout-audit.js'), 'utf8');
const MAPS = (process.argv[2] || 'irq,irl,chn,pak,jpn,usa,tur,gbr').split(',');
const MODES = (process.argv[3] || 'easy,watch').split(',');
const [VW, VH] = (process.env.VIEW || '1440x900').split('x').map(Number);
const GAP = +(process.env.GAP || 60);

async function run(b, map, mode) {
  const r = { map, mode, pageErrors: [], consoleErrors: [], layout: {}, stuck: null, missing: [], moves: 0, hints: 0, secs: 0 };
  const ctx = await b.newContext({ viewport: { width: VW, height: VH } });
  const page = await ctx.newPage(); page.setDefaultTimeout(60000);
  page.on('pageerror', e => r.pageErrors.push(e.message.slice(0, 300)));
  page.on('console', m => { if (m.type() === 'error') r.consoleErrors.push(m.text().slice(0, 300)); });
  await page.addInitScript(AUD);
  await page.addInitScript(([flat, gap]) => { try { localStorage.clear(); if (flat) localStorage.setItem('anatolia81.view', 'flat'); } catch (e) { } window.EASY_GAP = gap; }, [process.env.BOARD !== '3d', GAP]);
  const t0 = Date.now(), ev = (f, a) => page.evaluate(f, a);
  const shot = n => page.screenshot({ path: `${OUT}/${map}-${mode}-${n}.jpg`, quality: 70 }).catch(() => { });
  const aud = async n => { const a = await ev(n => __audit(n), n).catch(() => []); if (a.length) r.layout[n] = a; };
  await page.goto(`${URL}?${mode}=${map}`); await page.waitForTimeout(2500);
  await ev(() => { fast = true; });
  await shot('r1'); await aud('start');
  const shotRounds = new Set();
  let sig = '', still = Date.now();
  for (let guard = 0; guard < 4000; guard++) {
    const q = await ev(() => ({ over: !!S.over && !$('#over').hidden, mine: myTurn(), round: S.round, max: S.maxRounds, sig: [S.round, S.turn, botFlash, S.pv.map(v => v.o + ',' + v.a + ',' + v.mk).join()].join('|') }));
    if (q.over) break;
    if (q.sig !== sig) { sig = q.sig; still = Date.now(); }
    if (Date.now() - still > 90000) { r.stuck = await ev(() => ({ round: S.round, turn: S.turn, hi: S.hi, busy, watching: EASY.watching })); await shot('stuck'); break; }
    for (const [k, n] of [['mid', Math.ceil(q.max / 2)], ['raid', q.max - 2], ['last', q.max]]) if (q.round === n && !shotRounds.has(k) && (mode === 'watch' || q.mine)) { shotRounds.add(k); await page.waitForTimeout(mode === 'watch' ? 0 : 1300); await shot(k); await aud(k); }
    if (mode === 'easy' && q.mine) {
      // a new player: press Hint, then click what it points at on the province card
      await page.click('#hintBtn'); r.hints++; await page.waitForTimeout(80);
      const did = await ev(() => {
        const h = HINT.pick(S.hi); if (h.end || h.p < 0) { $('#endBtn').click(); return 'end'; }
        const card = $('#card'), btn = s => [...card.querySelectorAll(s)].find(x => !x.disabled && x.offsetParent);
        const v = S.pv[h.p], trade = /^Trade /.test(h.t);
        let el;
        if (v.o === -1) el = btn(trade ? '[data-act=tclaim]' : '[data-act=claim]');
        else if (v.o !== S.hi) el = [...card.querySelectorAll('[data-act=attack]')].filter(x => !x.disabled).sort((a, b) => ready(+b.dataset.from) - ready(+a.dataset.from))[0];
        else if (/market/.test(h.t)) el = btn(trade ? '[data-act=tmarket]' : '[data-act=market]');
        else el = btn(trade ? '[data-act=trecruit]' : '[data-act=recruit]');
        if (!el) { const miss = `R${S.round} sel=${S.sel} p=${h.p} "${h.t.slice(0, 90)}" card="${card.innerText.replace(/\s+/g, ' ').slice(0, 160)}"`; $('#endBtn').click(); return 'miss:' + miss; }
        el.click(); return 'move';
      });
      if (did.startsWith('miss:')) { r.missing.push(did.slice(5)); if (r.missing.length === 1) await shot('miss'); }
      else if (did === 'move') r.moves++;
      if (r.hints === 2) { await shot('hint'); await aud('hint'); }
      await page.waitForTimeout(did === 'move' ? 120 : 400);
    } else await page.waitForTimeout(400);
  }
  r.secs = Math.round((Date.now() - t0) / 1000);
  await page.waitForTimeout(600); await shot('over'); await aud('over');
  r.result = await ev(() => ({ over: !!S.over, round: S.round, story: ($('#over .sub') || $('#over p') || {}).innerText || '', rank: ranking().map(x => `${S.f[x.i].name}${x.i === S.hi ? '*' : ''} ${x.s.total}`).join(', ') })).catch(e => String(e));
  await ctx.close();
  return r;
}

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const all = [];
  for (const map of MAPS) for (const mode of MODES) {
    const r = await run(b, map, mode); all.push(r);
    console.log(JSON.stringify(r));
  }
  fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(all, null, 1));
  await b.close();
})();
