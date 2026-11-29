// 3D board cost per campaign (Chromium, laptop viewport). Software WebGL says nothing about real frame rates,
// so this measures what does carry over to real hardware: WebGL draw calls and triangles per frame, the time
// to build each board, and the JS heap after switching campaigns (to catch leaks when a board is rebuilt).
// Usage: node tests/board-perf.js [maps=tur,irq,...]
'use strict';
const { chromium } = require('playwright'); const path = require('path');
const URL = 'file://' + path.resolve(__dirname, '..') + '/' + (process.env.PAGE || 'index.html');
const MAPS = (process.argv[2] || 'tur,irq,chn,usa,jpn,irl,gbr,pak').split(',');
const COUNT = () => {
  window.__gl = { calls: 0, tris: 0 };
  for (const C of [WebGLRenderingContext, WebGL2RenderingContext]) {
    const P = C.prototype;
    for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
      const o = P[k]; if (!o) continue;
      P[k] = function (...a) {
        window.__gl.calls++;
        const n = k.startsWith('drawElements') ? a[1] : a[2], inst = k.endsWith('Instanced') ? a[a.length - 1] : 1;
        if (a[0] === 4) window.__gl.tris += (n / 3) * inst; // TRIANGLES
        return o.apply(this, a);
      };
    }
  }
};
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  const page = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); page.setDefaultTimeout(120000);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.addInitScript(COUNT); await page.addInitScript(() => { try { localStorage.clear(); } catch (e) { } });
  await page.goto(URL); await page.waitForTimeout(2500);
  const ev = (f, a) => page.evaluate(f, a);
  const frame = async () => ev(() => new Promise(res => { requestAnimationFrame(() => { const c = __gl.calls, t = __gl.tris, t0 = performance.now(); requestAnimationFrame(() => res({ calls: __gl.calls - c, tris: Math.round(__gl.tris - t), ms: Math.round(performance.now() - t0) })); }); }));
  console.log('title', JSON.stringify(await frame()));
  await ev(() => { scholarOn = false; fast = true; CFG.intro = false; $('#title [data-act=newgame]').click(); });
  for (const m of MAPS) {
    const t0 = Date.now();
    await ev(m => { document.querySelector(`[data-act=pmap][data-id=${m}]`).click(); }, m);
    await ev(() => { sideTab = null; $('#setup').hidden = true; $('#title').hidden = true; S.sel = -1; renderAll(); if (V3.on) { V3.reset(); V3.zoomBy(0.62); } });
    await page.waitForTimeout(1500);
    const build = Date.now() - t0;
    const f = await frame();
    const heap = await ev(() => { if (window.gc) gc(); return performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : -1; });
    console.log(m, JSON.stringify({ buildMs: build, ...f, heapMB: heap }));
    await ev(() => { $('#setup').hidden = false; });
  }
  console.log('errors', JSON.stringify(errs));
  await b.close();
})();
