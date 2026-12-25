// Plays whole games in a real browser by following the strategy panel and nothing else: press "Show me", then press the button
// that glows. Checks that every piece of advice can be carried out, reads well and stays clear of the other panels.
// Usage: node tests/counsel-tests.js [url]   (MAPS=tur,irq  SHOTS=dir  VIEW=1366x768  BOARD=3d  ROUNDS=12  SAY=1)
'use strict';
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const URL_ = process.argv[2] || 'file://' + path.resolve(__dirname, '..') + '/index.html', SHOTS = process.env.SHOTS, D3 = process.env.BOARD === '3d', ROUNDS = +process.env.ROUNDS || 12;
const MAPS_ = (process.env.MAPS || 'tur,irq,chn,jpn,pak,gbr,irl,usa').split(','), [VW, VH] = (process.env.VIEW || '1366x768').split('x').map(Number);
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
  await Promise.all(MAPS_.map(async map => {
    const page = await (await b.newContext({ viewport: { width: VW, height: VH } })).newPage(), errs = []; page.setDefaultTimeout(60000); page.on('pageerror', e => errs.push(e.message));
    const ev = (f, a) => page.evaluate(f, a), wait = ms => page.waitForTimeout(ms), shot = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${map}-${n}.png` }); };
    await page.addInitScript(d3 => { const st = window.setTimeout; window.setTimeout = (f, ms, ...a) => st(f, (ms || 0) * 0.04, ...a); if (sessionStorage.t) return; sessionStorage.t = 1; localStorage.clear(); localStorage.setItem('anatolia81.scholarOn', '0'); localStorage.setItem('anatolia81.settings', JSON.stringify({ counselFlat: true, board: d3 ? '3d' : '2d', intro: false, guide: false, music: false, sound: false, motion: 'reduce' })); }, D3);
    await page.goto(URL_, { timeout: 240000 }); await wait(800);
    await ev(([m, d3]) => { if (!d3) set3d(false); fast = true; scholarOn = false; opt.rules = Object.fromEntries(RULES.map(k => [k, true])); $('#title [data-act=newgame]').click(); document.querySelector(`[data-act=pmap][data-id=${m}]`).click(); }, [map, D3]);
    ok(await ev(() => { const C = COACH.council(opt.map, opt.fid), n = document.querySelectorAll('#setup .cs-seat').length; return n === (C.win - C.any >= 4 ? 3 : 0); }), `${map}: setup marks the council that tested best`); await shot('setup');
    await ev(r => { opt.rounds = r; begin(false); }, ROUNDS); await wait(500);
    // looking never counts, trading alone never counts, ending the turn on unfinished advice does
    const op = () => ev(() => JSON.stringify(MIND.SEATS.map(s => MIND.mood(S.hi, s)))); const settle = () => page.waitForFunction(() => { const c = $('#crisis'); if (!c.hidden) { const x = c.querySelector('[data-act=crisisok]') || c.querySelector('.cs-tag'); if (x) (x.closest('.copt') || x).click(); } return myTurn() && c.hidden; }); await settle();
    if (map === 'tur' || map === 'irq') {
      const a = await op(), seat = await ev(() => { $('#counsel [data-cs=why]').click(); $('#counsel [data-cs=why]').click(); $('#counsel [data-cs=go]').click(); COUNSEL.sync(); renderAll(); return MIND.seatOf(COACH.pick(S.hi)); }), c = await op();
      ok(a === '[0,0,0]' && c === a, `${map}: opening "Why?" and "Show me" changes no opinion`);
      await ev(() => endTurn()); await page.waitForFunction(() => S.round > 1); await settle(); const d = await ev(s => MIND.mood(S.hi, s), seat);
      ok(await ev(s => $('#treasury').textContent.includes('(−1)') && $('#councilStrip').textContent.includes('−1'), seat), `${map}: the House page and the portraits show the same opinion`);
      ok(d === -1, `${map}: ending the turn against the advice costs that counsellor's good opinion (${d})`);
    }
    await ev(() => { CFG.counselWhy = true; COUNSEL.sync(); });
    const odd = [], stages = new Set(), kinds = {}, said = new Set(); let steps = 0, tags = 0, ms = 0, key = '', same = 0;
    for (let n = 0; n < 1500; n++) {
      const g = await ev(() => {
        if (S.over) return { over: 1 };
        const c = $('#crisis'); if (!c.hidden) { const t = c.querySelector('.cs-tag'), x = c.querySelector('[data-act=crisisok]') || (t && t.closest('.copt')); return { crisis: x ? (t ? 'tag' : 'ok') : 'none' }; }
        if (!myTurn()) return { busy: 1, txt: $('#counsel').textContent };
        const el = $('#counsel'), r = el.getBoundingClientRect(), hit = id => { const o = $(id); if (!o || o.hidden || getComputedStyle(o).display === 'none') return false; const q = o.getBoundingClientRect(); return q.width > 0 && r.left < q.right - 1 && q.left < r.right - 1 && r.top < q.bottom - 1 && q.top < r.bottom - 1; };
        const t0 = performance.now(); COACH.turnPlan(S.hi); const ms = performance.now() - t0, m = COACH.pick(S.hi);
        return { vis: !el.hidden && r.height > 60, txt: el.innerText, stage: el.querySelector('.on') && el.querySelector('.on').textContent, kind: m.kind, key: JSON.stringify(m) + total(S.hi), hits: ['#events', '#card', '#drawer', '#councilStrip', '.rail', '.mapctl', '.turnctl'].filter(hit), scroll: el.scrollHeight > el.clientHeight + 2, ms, round: S.round, go: !!el.querySelector('[data-cs=go]'), why: el.querySelectorAll('.cs-why .cs-say').length, line: (el.querySelector('.cs-say') || {}).textContent || '' };
      });
      if (g.over) break;
      if (g.crisis) { if (g.crisis === 'none') odd.push('no best answer marked'); if (g.crisis === 'tag') { if (!tags++) await shot('moment'); await ev(() => $('#crisis .cs-tag').closest('.copt').click()); } else await ev(() => { const x = $('#crisis [data-act=crisisok]'); if (x) x.click(); }); continue; }
      if (g.busy) { if (/undefined|NaN|\*/.test(g.txt)) odd.push(g.txt); await wait(15); continue; }
      ms = Math.max(ms, g.ms); if (!stages.has(g.stage)) { stages.add(g.stage); await shot('stage-' + g.stage.replace(/\W+/g, '-').toLowerCase()); }
      if (!g.vis || !g.go || /undefined|NaN|null|\*/.test(g.txt) || g.hits.length) odd.push(JSON.stringify({ vis: g.vis, hits: g.hits, kind: g.kind, round: g.round, txt: g.txt.slice(-160) }));
      if (g.why !== 1 || g.line.length < 12) odd.push('no counsellor explains ' + g.kind); if (g.scroll) said.add('(scrolls) ' + g.txt.replace(/\s+/g, ' ')); if (process.env.SAY) said.add(`R${g.round} ${g.txt.replace(/\s+/g, ' ')}`);
      if (g.key === key) { if (++same > 3) { odd.push('stuck on ' + g.key); break; } } else { same = 0; key = g.key; }
      kinds[g.kind] = (kinds[g.kind] || 0) + 1; steps++;
      await ev(() => $('#counsel [data-cs=go]').click());
      if (g.kind === 'end') { await wait(20); continue; }
      const lit = await ev(() => { const l = [...document.querySelectorAll('.cs-best')]; if (l.length !== 1) return `lit ${l.length}: ${$('#counsel .cs-t') && $('#counsel .cs-t').textContent}`; const c = $('#counsel').getBoundingClientRect(), q = l[0].getBoundingClientRect(); return !$('#counsel').hidden && c.width && c.left < q.right && q.left < c.right && c.top < q.bottom && q.top < c.bottom ? 'panel covers the button' : ''; });
      if (lit) odd.push(lit); if (kinds[g.kind] === 1) await shot('do-' + g.kind);
      await ev(() => { const x = $('.cs-best'); if (x) x.click(); });
    }
    const end = await ev(() => ({ over: !!S.over, place: ranking().findIndex(x => x.i === S.hi) + 1, sc: scoreOf(S.hi).total, gone: $('#counsel').hidden }));
    ok(end.over && end.gone, `${map}: a whole game played from the panel alone, place ${end.place} with ${end.sc} points (${steps} moves: ${Object.entries(kinds).map(x => x.join(' ')).join(', ')}; ${tags} moments; slowest plan ${ms.toFixed(0)} ms)`);
    const moods = await ev(() => MIND.SEATS.map(s => MIND.nameOf(MIND.who(S.hi, s)) + ' ' + MIND.mood(S.hi, s))); ok(moods.some(m => !/ 0$/.test(m)) && moods.every(m => Math.abs(+m.split(' ').pop()) <= 10), `${map}: opinions at the end: ${moods.join(', ')}`);
    ok(!odd.length, `${map}: every piece of advice can be done and stays clear of other panels ${[...new Set(odd)].slice(0, 4).join(' | ')}`);
    ok(stages.size >= 3 && stages.has('Last rounds'), `${map}: stages seen: ${[...stages].join(', ')}`);
    ok(!errs.length, `${map}: no page errors ${errs.slice(0, 3).join(' | ')}`); if (said.size) console.log([...said].slice(0, 400).map(s => '   ' + s).join('\n'));
    await page.close();
  }));
  await b.close(); console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
