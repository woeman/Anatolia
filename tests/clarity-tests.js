// Checks the Market tab, Standings strengths, the timed question and the "how to win" tour in a real browser (Chromium).
// Usage: node tests/clarity-tests.js [url]   (MAPS=tur,irq  BOARD=3d  SHOTS=dir  TURNS=6; one process per map is fine)
'use strict';
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const URL_ = process.argv[2] || 'file://' + path.resolve(__dirname, '..') + '/index.html', SHOTS = process.env.SHOTS, D3 = process.env.BOARD === '3d';
const MAPS_ = (process.env.MAPS || 'tur,irq,chn,jpn,pak,gbr,irl,usa').split(','), TURNS = +process.env.TURNS || 6;
const [VW, VH] = (process.env.VIEW || '1366x768').split('x').map(Number);
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
  for (const map of MAPS_) {
    const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: SHOTS ? +process.env.DPR || 1 : 1 }), page = await ctx.newPage(), errs = [];
    page.setDefaultTimeout(60000); page.on('pageerror', e => errs.push(e.message)); const ev = (f, a) => page.evaluate(f, a), wait = ms => page.waitForTimeout(ms);
    const shot = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${map}-${n}.png` }); };
    await page.addInitScript(d3 => { if (sessionStorage.t) return; sessionStorage.t = 1; localStorage.clear(); localStorage.setItem('anatolia81.settings', JSON.stringify({ board: d3 ? '3d' : '2d', intro: false, music: false, sound: false, motion: 'reduce' })); }, D3);
    await page.goto(URL_, { timeout: 240000 }); await wait(1500);
    // ---- part 1 of "how to win", over the setup screen, for every house of the map
    await ev(m => { fast = true; if (V3.on && !window.keep3d) { } opt.rules = Object.fromEntries(RULES.map(k => [k, true])); $('#title [data-act=newgame]').click(); document.querySelector(`[data-act=pmap][data-id=${m}]`).click(); }, map);
    if (!D3) await ev(() => set3d(false)); await wait(300);
    const houses = await ev(() => MAPS[opt.map].houses.map(h => h.id)); const bad = [];
    for (const [hi, h] of houses.entries()) {
      await ev(h => { document.querySelector(`#oF [data-id=${h}]`).click(); }, h); await wait(50); await ev(() => { GUIDE.close(); document.querySelector('[data-act=howto]').click(); }); await wait(200);
      for (let i = 0; i < 5; i++) {
        await wait(hi ? 60 : 450);
        const g = await ev(() => { const s = GUIDE.state(), c = $('#guide .gbody').getBoundingClientRect(), r = $('#guideRing'), rr = r.getBoundingClientRect(), ov = Math.max(0, Math.min(c.right, rr.right) - Math.max(c.left, rr.left)) * Math.max(0, Math.min(c.bottom, rr.bottom) - Math.max(c.top, rr.top)); return { open: s.open, mode: s.mode, step: s.step, at: s.at, txt: $('#guide .gtext').textContent + ' ' + $('#guide .gsub').textContent, ring: !r.hidden, cover: ov / Math.max(1, rr.width * rr.height), vis: getComputedStyle($('#guide')).visibility }; });
        if (!g.open || g.mode !== 'council' || g.step !== i || g.at !== 'shown' || !g.ring || g.vis !== 'visible' || /undefined|NaN|null/.test(g.txt) || (!hi && g.cover > 0.35)) bad.push(`${h} step ${i}: ${JSON.stringify(g)}`);
        if (hi === 0) await shot(`council-${i}`);
        if (i < 4) await page.click('#guide [data-g=next]');
      }
      const c = await ev(() => { const C = COACH.council(opt.map, opt.fid); return C && opt.treas === C.treas.k && opt.marsh === C.marsh.id && opt.chan === C.ch.k; }); if (!c) bad.push(h + ': council not seated');
    }
    ok(!bad.length, `${map}: how-to-win council steps for ${houses.length} houses ${bad.slice(0, 3).join(' | ')}`);
    // ---- part 2, on the board: press the main button until the tour asks whether to carry on, then a few turns more
    await page.click('#guide [data-g=next]');
    await page.waitForFunction(() => { const c = $('#crisis'); if (!c.hidden) { const x = c.querySelector('[data-act=crisisok], .copt:not(:disabled)'); if (x) x.click(); } return GUIDE.state().open && GUIDE.state().mode === 'win'; }, null, { timeout: 60000 }).catch(() => { });
    ok(await ev(() => GUIDE.state().mode === 'win' && GUIDE.state().open), `${map}: the board part follows after Begin`);
    const seen = [], odd = []; let stay = 0, stuck = 0, last = -1, n = 0;
    for (; n < 260 && !stay; n++) {
      await wait(D3 ? 900 : 260);
      const g = await ev(() => { const c = $('#crisis'); if (!c.hidden) { const x = c.querySelector('[data-act=crisisok], .copt:not(:disabled)'); if (x) x.click(); return { crisis: 1 }; } const s = GUIDE.state(), q = $('#guide .gbody').getBoundingClientRect(), rr = $('#guideRing').getBoundingClientRect(), ov = $('#guideRing').hidden ? 0 : Math.max(0, Math.min(q.right, rr.right) - Math.max(q.left, rr.left)) * Math.max(0, Math.min(q.bottom, rr.bottom) - Math.max(q.top, rr.top)) / Math.max(1, rr.width * rr.height); return { open: s.open, step: s.step, at: s.at, over: !!S.over, busy: !myTurn() || $('#guide').classList.contains('gbusy'), t: $('#guide .gtext').textContent, sub: $('#guide .gsub').textContent, btn: $('#guide [data-g=next]').textContent, more: $('#guide [data-g=more]').hidden ? '' : $('#guide [data-g=more]').textContent, off: q.top < 0 || q.bottom > innerHeight || q.right > innerWidth, ov }; });
      if (g.crisis) continue; if (g.over || !g.open) break; if (g.busy) continue;
      if (g.step === last) { if (++stuck > 25) { odd.push('stuck at ' + g.t); break; } } else { stuck = 0; last = g.step; seen.push(g.t + ' — ' + g.sub);
        if (/undefined|NaN|null|\*/.test(g.t + g.sub) || g.off || g.ov > 0.3) odd.push(JSON.stringify(g)); if (g.at === 'missing') odd.push('no target: ' + g.t);
        if (seen.length <= 7 || g.more === 'Keep advising me') { await wait(400); await shot('win-' + String(seen.length).padStart(2, '0')); } }
      if (g.more === 'Keep advising me') { await page.click('#guide [data-g=more]'); stay = 1; } else await ev(k => { if (GUIDE.state().step === k) $('#guide [data-g=next]').click(); }, g.step); // only the step just read
    }
    await wait(500);
    ok(stay && !odd.length, `${map}: ${seen.length} advice steps over 4 turns ${odd.slice(0, 3).join(' | ')}`); if (process.env.SAY) console.log(seen.map(s => '   ' + s).join('\n'));
    ok(await ev(() => GUIDE.state().open && !$('#guide [data-g=next]').hidden), `${map}: "Keep advising me" carries on`);
    await ev(() => GUIDE.close()); await page.waitForFunction(() => { const c = $('#crisis'); if (!c.hidden) { const x = c.querySelector('[data-act=crisisok], .copt:not(:disabled)'); if (x) x.click(); } return myTurn(); }, null, { timeout: 60000 });
    // ---- Market
    await ev(() => { Object.assign(S.f[S.hi].res, { F: 7, M: 0, G: 1 }); S.sel = -1; sideTab = null; openTab('market'); renderAll(); }); await wait(400); await shot('market');
    const rate = await ev(() => tradeRate(S.hi)); await page.click('#trade [data-act=give][data-r=F]'); await page.click('#trade [data-act=get][data-r=M]'); await page.click('#trade [data-act=tqty][data-n="1"]'); await page.click('#trade [data-act=trade]');
    ok(await ev(r => S.f[S.hi].res.F === 7 - 2 * r && S.f[S.hi].res.M === 2, rate), `${map}: two bank trades in one go at ${rate} for 1`);
    await ev(() => { Object.assign(S.f[S.hi].res, { F: 9, M: 0, G: 0 }); renderAll(); }); const mv = await page.$('#trade [data-act=mktfor]:not(:disabled)'); if (mv) await mv.click(); ok(mv && await ev(() => MOVES.some(m => has(S.hi, m[3](S.hi)))), `${map}: one press trades for a move`);
    ok(await ev(() => { const j = S.f.findIndex((f, i) => i !== S.hi && f.alive); swapF = { to: j, gn: 2, gr: 'F', wn: 1, wr: 'M' }; S.f[S.hi].dis = 0; Object.assign(S.f[S.hi].res, { F: 6 }); S.f[j].res.M = 5; renderTrade(); const v = judgeSwap(S.hi, j, { F: 2 }, { M: 1 }); const w = $('.mkverdict').classList.contains('good'); const m = S.f[S.hi].res.M; if (!v.ok) return !w; document.querySelector('[data-act=pswap]').click(); return w && S.f[S.hi].res.M === m + 1; }), `${map}: swap verdict matches what the rival does`);
    // ---- Standings and Diplomacy
    await ev(() => { sideTab = null; openTab('stand'); }); await wait(700); await shot('standings');
    ok(await ev(() => document.querySelectorAll('.rv').length === S.f.length && [...document.querySelectorAll('.rv')].every(r => r.scrollWidth <= r.clientWidth + 1) && !/undefined|NaN/.test($('#rivals').textContent)), `${map}: a strength card for every house`);
    await ev(() => { sideTab = null; openTab('diplo'); }); await wait(300); await shot('diplomacy'); ok(await ev(() => !/undefined|NaN/.test($('#diplo').textContent) && $('#drawer').scrollWidth <= $('#drawer').clientWidth + 1), `${map}: Diplomacy fits`);
    // ---- the timed question: in time and unaided, looked up, and too late
    const ask = async how => { await ev(() => { sideTab = null; renderTabs(); quizKey = ''; if (quiz) closeQuiz(); scholarOn = true; Object.assign(S.f[S.hi].res, { F: 5, M: 3, G: 5 }); quizBeforeEnd(() => { }); }); await wait(200);
      const hid = await ev(() => $('#labels').children[quiz.p].textContent.includes('?')); if (how === 'fast') await shot('quiz');
      if (how === 'look') { await page.focus('#find'); await page.keyboard.press('ArrowDown'); await wait(100); await shot('quiz-looked'); } if (how === 'late') { await ev(() => { quiz.t0 -= 21000; }); await wait(400); await shot('quiz-late'); }
      return ev(hid => { const i = quiz.opts.findIndex(o => o.ok); document.querySelectorAll('#quiz [data-act=qans]')[i].click(); const r = S.f[S.hi].res, o = [r.G - 5, r.M - 3, hid, $('#labels').children[quiz.p].textContent.includes('?')]; closeQuiz(); return o.join(); }, hid); };
    const q1 = await ask('fast'), q2 = await ask('look'), q3 = await ask('late');
    ok(q1 === '1,1,true,false' && q2 === '1,0,true,false' && q3 === '0,0,true,false', `${map}: question pays 1 Gold + 1 scarce unaided, 1 Gold looked up, nothing late (${q1} / ${q2} / ${q3})`);
    await ev(() => { S.sel = -1; renderAll(); HINT.show(); }); await wait(300); ok(await ev(() => $('#toast').textContent.length > 20 && !/undefined|\*/.test($('#toast').textContent)), `${map}: Hint gives the coach's advice: ${await ev(() => $('#toast').textContent)}`);
    ok(!errs.length, `${map}: no page errors ${errs.slice(0, 3).join(' | ')}`); await ctx.close();
  }
  await b.close(); console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
