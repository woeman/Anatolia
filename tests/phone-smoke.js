// Phone smoke test with no real browser: loads the whole game in jsdom at a phone size with touch, forces the phone
// layout, starts a Crown Race from the title screen and plays it to the end, ending every turn at once.
// It checks the game logic and the screens' scripts, not how anything looks (jsdom draws nothing).
// Needs jsdom: npm install --no-save jsdom   Run: node tests/phone-smoke.js [rounds to play, default all]
const path = require('path'); let JSDOM, VirtualConsole;
try { ({ JSDOM, VirtualConsole } = require('jsdom')); } catch (e) { try { ({ JSDOM, VirtualConsole } = require(process.env.JSDOM || 'jsdom')); } catch (e2) { console.log('This test needs jsdom: npm install --no-save jsdom'); process.exit(2); } }
const ROOT = path.resolve(__dirname, '..');
const errors = [], notes = [];
let main;
const vc = new VirtualConsole();
vc.on('error', m => { if (!/Not implemented|Could not load (img|link|audio)/.test(String(m))) errors.push('console.error: ' + String(m).slice(0, 300)); });
vc.on('jsdomError', e => { const m = String(e && (e.stack || e.message) || e); if (!/Not implemented|Could not load|fetch/.test(m)) errors.push('page error: ' + m.slice(0, 400)); });
const W = +(process.env.W || 390), H = +(process.env.H || 844);
const stub = () => new Proxy(function () { }, { get: (t, k) => k === 'canvas' ? { width: 1, height: 1 } : k === 'measureText' ? () => ({ width: 10 }) : (k === 'getImageData' || k === 'createImageData') ? (w, h) => ({ data: new Uint8ClampedArray(Math.max(4, (w | 0) * (h | 0) * 4)), width: w, height: h }) : k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern' ? () => ({ addColorStop() { } }) : stub(), apply: () => undefined, set: () => true });
main = async () => {
  const dom = await JSDOM.fromFile(path.join(ROOT, 'index.html'), {
    url: 'file://' + ROOT + '/index.html?phone=1', runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) {
      Object.defineProperty(w, 'innerWidth', { value: W, configurable: true }); Object.defineProperty(w, 'innerHeight', { value: H, configurable: true });
      Object.defineProperty(w.navigator, 'maxTouchPoints', { value: 5 }); w.ontouchstart = null;
      w.matchMedia = q => ({ matches: /coarse|hover: ?none/.test(q), media: q, addEventListener() { }, removeEventListener() { }, addListener() { }, removeListener() { } });
      w.HTMLCanvasElement.prototype.getContext = function (k) { return /webgl/.test(k) ? null : stub(); };
      w.HTMLCanvasElement.prototype.toDataURL = () => 'data:,';
      w.ResizeObserver = class { observe() { } unobserve() { } disconnect() { } }; w.IntersectionObserver = class { observe() { } unobserve() { } disconnect() { } };
      w.fetch = () => Promise.reject(new Error('no network in the test'));
      w.HTMLMediaElement.prototype.play = () => Promise.resolve(); w.HTMLMediaElement.prototype.pause = () => { }; w.HTMLMediaElement.prototype.load = () => { };
      w.AudioContext = w.webkitAudioContext = undefined; w.scrollTo = () => { }; w.Element.prototype.scrollIntoView = () => { };
      w.navigator.vibrate = () => true;
      const mem = {}; Object.defineProperty(w, 'localStorage', { configurable: true, value: { getItem: k => k in mem ? mem[k] : null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; }, clear: () => { for (const k in mem) delete mem[k]; }, key: i => Object.keys(mem)[i] || null, get length() { return Object.keys(mem).length; } } });
    }
  });
  const w = dom.window, d = w.document, ev = s => w.eval(s);
  await new Promise(r => { if (d.readyState === 'complete') r(); else w.addEventListener('load', r); });
  await new Promise(r => setTimeout(r, 1500));
  const check = (ok, what) => { if (!ok) errors.push('check failed: ' + what); else notes.push('ok: ' + what); };
  const click = sel => { const el = d.querySelector(sel); if (!el) { errors.push('missing ' + sel); return; } el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); };
  check(d.body.classList.contains('mob') && d.body.classList.contains('port'), 'phone layout is on (body.mob.port)');
  check(!!d.querySelector('.turnctl .mwho'), 'turn bar shows whose turn it is');
  check(!!d.querySelector('.mapctl .mfind #find'), 'Find sits under the magnifier button');
  check(!d.querySelector('#title').hidden, 'title screen is up');
  check(!!d.querySelector('#title .quickbtn[data-act=quick]'), 'title screen offers the quick game');
  ev('scholarOn = false; CFG.intro = false;');
  click('#title .quickbtn');
  check(!d.querySelector('#qsetup').hidden, 'quick setup opens');
  check(d.querySelectorAll('#qsetup .qmap').length === 4, 'quick setup offers four small lands');
  click('#qsetup [data-act=qmap][data-id=chn]'); click('#qsetup [data-act=qdeal]');
  click('#qsetup [data-act=qgo]');
  await new Promise(r => setTimeout(r, 200));
  check(ev('!!(S && S.quick && S.map === "chn" && S.maxRounds === 8)'), 'a Crown Race starts on China with 8 rounds');
  check(ev('S.quick.target') === 26, 'target score is 26 on China');
  check(ev('S.laddered === 1 && S.rules.research === false && S.rules.diplo === false'), 'core rules only, ladder untouched');
  check(d.body.classList.contains('quick') && !d.querySelector('#race').hidden, 'race strip is showing');
  check(ev('S.quick.prize >= 0 && P[S.quick.prize].adj.some(q => S.pv[q].o === S.hi)'), 'the Crown is next to your land');
  check(ev('localStorage.getItem("anatolia81.v1")') === null, 'the campaign save slot is untouched');
  const limit = +(process.argv[2] || 99); let turns = 0, t0 = Date.now(), triedSheets = false;
  while (!ev('!!S.over') && turns < 200 && Date.now() - t0 < 240000) {
    await new Promise(r => setTimeout(r, 80));
    if (!ev('myTurn()')) continue;
    if (!triedSheets) {
      triedSheets = true;
      click('#stabs [data-tab=realm]'); check(!d.querySelector('#drawer').hidden && d.body.classList.contains('drawer-open'), 'House panel opens as a sheet');
      ev('pickTerr(S.f[S.hi].cap)'); check(d.querySelector('#drawer').hidden && !d.querySelector('#card').hidden, 'picking a territory swaps the panel for the territory card');
      click('#stabs [data-tab=stand]'); check(d.querySelector('#card').hidden, 'opening a panel puts the card away');
      click('.mscrim'); check(d.querySelector('#drawer').hidden, 'tapping outside closes the panel');
      check(ev('localStorage.getItem("vassalia.quick.v1")') !== null, 'the race saved to its own slot');
      // a player move: settle anything settleable
      ev(`(() => { for (let p = 0; p < NP; p++) if (S.pv[p].o === -1 && adjOwned(S.hi, p) && has(S.hi, claimCost(S.hi))) { act(() => doClaim(S.hi, p)); break; } })()`);
    }
    if (ev('S.round') > limit) break;
    // try for the Crown when it is cheap: settle it if it is free and next to us
    ev(`(() => { const p = S.quick.prize; if (p >= 0 && S.pv[p].o === -1 && adjOwned(S.hi, p) && has(S.hi, claimCost(S.hi))) act(() => doClaim(S.hi, p)); })()`);
    if (ev('S.over')) break;
    click('#endBtn'); turns++;
  }
  await new Promise(r => setTimeout(r, 500));
  const res = ev('JSON.stringify({over: S.over, round: S.round, crowns: S.quick.crowns, scores: S.f.map((f,i)=>scoreOf(i).total), hi: S.hi})');
  notes.push('result: ' + res + ` after ${turns} of your turns, ${Math.round((Date.now() - t0) / 1000)}s`);
  if (limit >= 8) {
    check(ev('!!S.over'), 'the race ended');
    check(!d.querySelector('#over').hidden && /Race again/.test(d.querySelector('#over').textContent), 'result screen offers Race again');
    check(ev('localStorage.getItem("vassalia.quick.v1")') === null, 'a finished race clears its save');
    click('#over [data-act=qagain]'); await new Promise(r => setTimeout(r, 300));
    check(ev('!!(S.quick && !S.over && S.round === 1)'), 'Race again starts a fresh race');
  }
  // a normal campaign still plays as before on a phone, in its own save slot, with no race
  ev('S.over = { type: "rounds" }; document.querySelector("#over").hidden = true; TITLE_PREVIEW = true; opt.map = "irq"; opt.fid = "irq1"; begin();');
  for (let k = 0; k < 400 && !ev('myTurn()'); k++) await new Promise(r => setTimeout(r, 50));
  check(ev('!S.quick && S.maxRounds === opt.rounds && myTurn()'), 'a normal campaign starts with no race');
  check(d.querySelector('#race').hidden && !d.body.classList.contains('quick'), 'the race strip is gone in a campaign');
  click('#endBtn'); for (let k = 0; k < 600 && !ev('myTurn()'); k++) await new Promise(r => setTimeout(r, 50));
  check(ev('localStorage.getItem("anatolia81.v1")') !== null, 'the campaign saves to its usual slot');
  // landscape
  Object.defineProperty(w, 'innerWidth', { value: H, configurable: true }); Object.defineProperty(w, 'innerHeight', { value: W, configurable: true });
  w.dispatchEvent(new w.Event('resize')); await new Promise(r => setTimeout(r, 300));
  check(d.body.classList.contains('land'), 'turning the phone gives the landscape layout');
  // settings row
  click('#setBtn'); check(!!d.querySelector('#settings [data-act=phonelay]'), 'Settings has the Phone layout choice');
  for (const n of notes) console.log(n);
  if (errors.length) { console.log('\nPROBLEMS:'); for (const e of [...new Set(errors)].slice(0, 30)) console.log(' - ' + e); process.exit(1); }
  console.log('\nNo errors.'); process.exit(0);
};
main().catch(e => { console.log('The test itself stopped: ' + (e.stack || e)); for (const n of notes) console.log(n); for (const x of [...new Set(errors)].slice(0, 30)) console.log(' - ' + x); process.exit(1); });
