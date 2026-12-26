// ---------- Watch, the long version: a show that plays itself ----------
// index.html?watch=1            a different show each time
//            &style=grand       the long one: six countries, six games, about half an hour
//            &style=sword|coin|quill|crown   one game played one way: conquest, markets, statecraft, a last-minute crown
//            &style=postcards   a slow flight over the landmarks of all eight countries
//            &style=ages        eight whole histories, one after another, in fast-forward
//            &style=irq|jpn...  one game in that country (&how=sword picks the way it is played)
//            &tv=1              inside the channel page: ignores input
//            &seed=7            the same show again, for testing
// The games are real: js/watch-play.js plays them by the ordinary rules. This file is the director. It looks at each game
// before showing it (WATCHPLAY.rehearse), decides which moments deserve time, then plays the same game on the 3D board with
// its own camera, light and captions. Nothing here saves anything: js/prelude.js keeps the page's storage in memory.
const WATCHTV = (() => {
  if (typeof WATCH_TV === 'undefined' || !WATCH_TV) return { on: false };
  const Q = new URLSearchParams(location.search), TV = Q.get('tv') === '1', HOME = 'https://woeman.github.io';
  const T = window.THREE, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
  let SPEED = clamp(+Q.get('speed') || 1, 0.1, 60);
  const GAMES = ['sword', 'coin', 'quill', 'crown'], ALL = Object.keys(MAPS), STYLES = ['grand', 'postcards', 'sword', 'ages', 'coin', 'crown', 'quill'];

  // ---------- the style and the dice behind it ----------
  let style = Q.get('style') || '', seed = Q.has('seed') ? +Q.get('seed') : (Date.now() ^ (Math.random() * 1e9)) >>> 0;
  if (!STYLES.includes(style) && !ALL.includes(style)) {
    let last = ''; try { last = sessionStorage.getItem('vassalia.watch.last') || ''; } catch (e) { }
    style = STYLES[(STYLES.indexOf(last) + 1) % STYLES.length]; try { sessionStorage.setItem('vassalia.watch.last', style); } catch (e) { }
  }
  const rnd = WATCHPLAY.rng(seed), any = a => a[Math.floor(rnd() * a.length)], mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // the countries come round in a new order each lap, and never the same one twice until all have been seen
  const deck = (() => { let d = []; return () => { if (!d.length) { let seen = []; try { seen = JSON.parse(sessionStorage.getItem('vassalia.watch.maps') || '[]'); } catch (e) { } d = mix(ALL.filter(m => !seen.includes(m))).concat(mix(ALL.filter(m => seen.includes(m)))); } const m = d.shift(); try { const s = JSON.parse(sessionStorage.getItem('vassalia.watch.maps') || '[]').filter(x => x !== m).concat(m).slice(-5); sessionStorage.setItem('vassalia.watch.maps', JSON.stringify(s)); } catch (e) { } return m; }; })();
  const game = (map, how, secs) => { const l = WATCH_SEEDS[map + '-' + how], [h, s] = any(l); return { type: 'game', map, how, seed: s, fid: MAPS[map].houses[h].id, secs }; };
  function programme() {
    if (style === 'grand') {
      const order = mix(['sword', 'quill', 'coin']), hows = [order[0], 'crown', order[1], 'sword', order[2], order[0] === 'sword' ? 'quill' : 'sword'];
      return [{ type: 'sea' }].concat(hows.map(h => game(deck(), h, h === 'crown' ? 215 : 275)));
    }
    if (style === 'postcards') return mix(ALL).map(map => ({ type: 'cards', map, seed: Math.floor(rnd() * 1e6) }));
    if (style === 'ages') return mix(ALL).map(map => ({ type: 'ages', map, seed: Math.floor(rnd() * 1e6) }));
    if (GAMES.includes(style)) return [game(deck(), style, style === 'crown' ? 180 : 270)];
    return [game(style, GAMES.includes(Q.get('how')) ? Q.get('how') : any(GAMES), 260)];
  }

  // ---------- talking to the channel page ----------
  const OK = [HOME, location.origin].filter(o => /^https?:/.test(o));
  function say(event, more) {
    const m = { app: 'watch', event, ...more }; log(event, more); if (parent === window) return;
    let to = OK; try { const r = new URL(document.referrer).origin; if (OK.includes(r)) to = [r]; } catch (e) { }
    for (const o of new Set(to)) try { parent.postMessage(m, o); } catch (e) { }
  }
  const LOG = []; const log = (e, x) => { LOG.push([Math.round(clock), e, x]); if (LOG.length > 3000) LOG.shift(); };
  addEventListener('message', e => { if (!OK.includes(e.origin) || !e.data || e.data.app !== 'watch') return; if (e.data.do === 'pause') paused = true; if (e.data.do === 'play') paused = false; });

  // ---------- one clock for everything: waits, fades and the camera ----------
  let clock = 0, paused = false, dead = false, waits = [], fades = [], lastT = 0, held = false;
  const sleep = ms => new Promise(r => waits.push({ at: clock + ms, r }));
  // a value moved over time: tween(ms, k => ...) with k from 0 to 1
  const tween = (ms, f, id) => new Promise(r => { if (id) fades = fades.filter(x => x.id !== id || (x.r(), false)); f(0); fades.push({ t0: clock, ms: Math.max(1, ms), f, r, id }); });
  function tick(dt) {
    clock += dt;
    for (const x of fades.slice()) { const k = Math.min(1, (clock - x.t0) / x.ms); x.f(k); if (k >= 1) { fades.splice(fades.indexOf(x), 1); x.r(); } }
    if (waits.length) { const due = waits.filter(w => w.at <= clock); if (due.length) { waits = waits.filter(w => w.at > clock); due.sort((a, b) => a.at - b.at).forEach(w => w.r()); } }
    fly(dt / 1000); art(); 
  }
  function beat(t, dry) { // one frame of the show
    const dt = Math.min(250, Math.max(0, t - (lastT || t))); lastT = t; if (paused || dead) return;
    tick(dt * SPEED); if (V3.on && V3.film) V3.shoot(t, dry || cover);
  }
  function loop(t) { if (!held) { requestAnimationFrame(loop); try { beat(t); } catch (e) { fail(e); } } }

  // ---------- the screen ----------
  const el = document.createElement('div'); el.id = 'wtv'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<div class="wt-art"><div></div><div></div></div><div class="wt-vig"></div><div class="wt-top"></div><div class="wt-race"><i class="wt-time"><b></b></i></div><div class="wt-cap"></div><div class="wt-open"></div><div class="wt-black"></div>';
  document.body.appendChild(el); document.body.classList.add('wtv'); if (TV) document.body.classList.add('wtv-in');
  const $e = c => el.querySelector(c), ART = [...el.querySelectorAll('.wt-art>div')], CAP = $e('.wt-cap'), OPEN = $e('.wt-open'), BLACK = $e('.wt-black'), RACE = $e('.wt-race'), TOP = $e('.wt-top');
  let cover = true, artN = 0, kb = [null, null];
  const show = (e, on, ms = 500, id = e) => { const a = +(e.style.opacity || 0), b = on ? 1 : 0; return tween(ms, k => { e.style.opacity = lerp(a, b, ease(k)); }, id); };
  const black = (on, ms) => show(BLACK, on, ms);
  // a painting, full screen, moving slowly: in on its subject, or out from it
  async function paint3(a, ms = 1400, dir = 1) {
    if (!a) return false; const im = new Image(); im.decoding = 'async'; im.alt = ''; im.src = a.src; if (a.srcset) { im.srcset = a.srcset; im.sizes = '100vw'; }
    try { await im.decode(); } catch (e) { return false; }
    const n = artN = 1 - artN, d = ART[n]; d.textContent = ''; const [fx, fy] = ((a.focus || '50% 45%').match(/[\d.]+/g) || [50, 45]).map(Number); im.style.objectPosition = `${fx}% ${fy}%`; d.appendChild(im);
    kb[n] = { im, t0: clock, fx, fy, dir }; d.style.zIndex = 2; ART[1 - n].style.zIndex = 1; d.style.opacity = 0; art();
    show(d, true, ms).then(() => { if (artN === n) { ART[1 - n].style.opacity = 0; ART[1 - n].textContent = ''; kb[1 - n] = null; } }); return true;
  }
  function unpaint(ms = 1800) { cover = false; return Promise.all(ART.map((d, i) => +d.style.opacity ? show(d, false, ms).then(() => { d.textContent = ''; kb[i] = null; }) : 0)); }
  function art() { for (const k of kb) if (k) { const s = (clock - k.t0) / 1000, z = k.dir > 0 ? 1.03 + s * 0.0085 : 1.13 - s * 0.0085; k.im.style.transformOrigin = `${k.fx}% ${k.fy}%`; k.im.style.transform = `scale(${Math.max(1.01, z).toFixed(5)}) translate(${(k.dir * s * 0.05).toFixed(3)}%, 0)`; } }
  // the one caption: a house's arms and a few words
  let capT = 0;
  function cap(text, fi = -1, ms = 2600) {
    const id = ++capT; CAP.innerHTML = `${fi >= 0 && S.f[fi] ? `<span class="wt-arms">${crest(S.f[fi], 40)}</span>` : ''}<span>${esc(text)}</span>`; CAP.style.setProperty('--c', fi >= 0 && S.f[fi] ? S.f[fi].col : '#c9a65b');
    show(CAP, true, 260); sleep(ms).then(() => { if (id === capT) show(CAP, false, 500); });
  }
  const uncap = () => { capT++; if (+CAP.style.opacity) show(CAP, false, 400); };
  // the race: each house's arms and points, the leader first
  let raceOn = false, chips = [];
  function race(on) {
    if (on && !chips.length) { S.f.forEach((f, i) => { const d = document.createElement('span'); d.className = 'wt-chip' + (i === S.hi ? ' us' : ''); d.style.setProperty('--c', f.col); d.innerHTML = `${crest(f, 30)}<b></b>`; RACE.appendChild(d); chips.push(d); }); }
    if (on) { const rk = ranking(), n = S.f.length; rk.forEach((r, k) => { const d = chips[r.i]; d.style.transform = `translateX(${(k - (n - 1) / 2) * 100}%)`; d.classList.toggle('out', !S.f[r.i].alive); d.classList.toggle('first', k === 0); const b = d.lastChild; if (b.textContent !== String(r.s.total)) b.textContent = r.s.total; });
      $e('.wt-time b').style.transform = `scaleX(${clamp((S.round - 1 + S.turn / n) / S.maxRounds, 0, 1).toFixed(3)})`; }
    if (on !== raceOn) { raceOn = on; show(RACE, on, 700); show(TOP, on, 700); }
  }
  function norace() { raceOn = false; chips.forEach(c => c.remove()); chips = []; RACE.style.opacity = TOP.style.opacity = 0; }

  // ---------- the camera ----------
  // It holds a target on the ground, a distance, a tilt and a bearing, and every one of them is pulled towards its goal by a
  // damped spring, so it can be sent somewhere new at any moment and never jerks.
  const film = { wash: 0.13, glaze: 0, mini: 0.4, tone: null, light: 1, eye(camera, target) { if (E.v.d === undefined) return; camera.position.set(E.px, E.py, E.pz); target.set(E.v.x, E.v.y, E.v.z); camera.lookAt(E.v.x, E.v.y, E.v.z); } };
  const KEYS = ['x', 'z', 'y', 'd', 'p', 'w'], E = { v: {}, s: {}, g: {}, t: {}, drift: 0, push: 0, sway: 0, px: 0, py: 60, pz: 60, lift: 0, ls: 0 };
  // how high the built and planted things stand, cell by cell (redwoods, towers, walls): read once per country from the scenery
  let HG = null; const tall = (x, z) => { x |= 0; z |= 0; return HG && x >= 0 && z >= 0 && x < W && z < H && HG.length === W * H ? HG[z * W + x] : 0; };
  let washed = 0.13, washT = 0;
  let U = 1.5, HB = null, peaks = [], WASH = 0.13;
  function jump(g) { for (const k of KEYS) { E.v[k] = E.g[k] = g[k] ?? E.g[k] ?? 0; E.s[k] = 0; } E.drift = g.drift || 0; E.push = g.push || 0; E.lift = 0; fly(0); }
  // send the camera to a new shot, arriving in about `secs`
  function go(g, secs = 3) { for (const k of KEYS) if (g[k] !== undefined) { E.g[k] = g[k]; E.t[k] = secs / 2.6; } E.drift = g.drift ?? E.drift * 0.6; E.push = g.push ?? 0; }
  function fly(dt) {
    if (E.v.d === undefined) return;
    E.g.w += E.drift * dt; E.g.d *= 1 - E.push * dt;
    for (let left = dt; left > 0; left -= 0.034) { const h = Math.min(left, 0.034); for (const k of KEYS) { const o = 2 / Math.max(0.12, E.t[k] || 1), x = o * h, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), c = E.v[k] - E.g[k], q = (E.s[k] + o * c) * h; E.s[k] = (E.s[k] - o * q) * e; E.v[k] = E.g[k] + (c + q) * e; } }
    const { x, z, y, d, p, w } = E.v, sw = Math.sin(clock / 5200) * 0.012, sp = Math.sin(clock / 6900 + 1) * 0.007, P2 = p + sp, W2 = w + sw, r = Math.sin(P2) * d;
    E.px = x + Math.sin(W2) * r; E.pz = z + Math.cos(W2) * r; let Y = y + Math.cos(P2) * d;
    // stay well clear of the mountains: the ground's height under the camera, and a little way ahead of it
    let need = 3.2 * U + 1; for (const m of peaks) { const q = Math.hypot(m.x - E.px, m.y - E.pz); if (q < m.r + 2.4 * U) need = Math.max(need, m.h + 2 * U); }
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const h = tall(E.px + i * 1.3 * U, E.pz + j * 1.3 * U); if (h > 2.6) need = Math.max(need, h + 0.9 * U); }
    const want = Math.max(0, need - Y); E.lift += (want - E.lift) * Math.min(1, dt * 1.6); E.py = Y + Math.max(E.lift, need * 0.62 - Y);
    film.wash += (WASH - film.wash) * Math.min(1, dt * 0.9); film.glaze = Math.max(0, film.wash - 0.16) * 0.42;
    if (Math.abs(film.wash - washed) > 0.03 && clock - washT > 200 && V3.on && S && !cover) { washed = film.wash; washT = clock; lay(); }
    const f = d > 44 * U; if (f !== far) { far = f; document.body.classList.toggle('wt-far', f); if (V3.on && S) clear(); }
    film.mini = clamp(1.05 - d / (34 * U), 0, 1) * 0.62;
  }
  const info = p => window.__v3().info[p], aspect = () => innerWidth / Math.max(1, innerHeight);
  const tanV = Math.tan(17 * Math.PI / 180), near = () => aspect() < 1 ? 1.35 : 1; // a phone held upright stands a little further back
  // the distance that fits a patch of land rx by rz cells
  const fit = (rx, rz, p) => Math.max(rx / (tanV * aspect()), rz * Math.cos(p * 0.75) / tanV);
  // the patch of land some territories cover
  function patch(ps) { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const p of ps) { const I = info(p); a = Math.min(a, I.ax); b = Math.max(b, I.ax); c = Math.min(c, I.ay); d = Math.max(d, I.ay); } return { x: (a + b) / 2, z: (c + d) / 2, rx: (b - a) / 2, rz: (d - c) / 2 }; }
  // how much stands between the camera and what it looks at, from one bearing
  function hidden(x, z, d, p, w) { let s = 0; const y0 = 2; for (let i = 1; i < 14; i++) { const q = d * i / 14, X = x + Math.sin(w) * Math.sin(p) * q, Z = z + Math.cos(w) * Math.sin(p) * q, Y = y0 + Math.cos(p) * q; for (const m of peaks) if (m.h > Y && Math.hypot(m.x - X, m.y - Z) < m.r * (1 - Y / m.h * 0.6)) s++; if (i > 1 && tall(X, Z) > Y) s += 0.7; } return s; }
  // the clearest bearing near the one we want. The towns are laid out to be seen from the south, so it never strays far round
  function bearing(x, z, d, p, want) { let b = want, bs = 1e9; for (const o of [0, 0.2, -0.2, 0.4, -0.4, 0.6, -0.6]) { const w = want + o; if (Math.abs(w) > 1.05) continue; const s = hidden(x, z, d, p, w) + Math.abs(o) * 1.6; if (s < bs) { bs = s; b = w; } } return b; }
  let side = 1;
  // a shot of one or more territories
  function shot(ps, { d = 20, p = 1.0, w, secs = 3, drift = 0.02, push = 0, pad = 5, y = 1 } = {}) {
    const a = patch(ps), D = Math.max(d * U * near(), fit(a.rx + pad * U, a.rz + pad * U, p)), W2 = bearing(a.x, a.z, D, p, w ?? clamp(E.v.w + side * 0.16, -0.75, 0.75));
    if (Math.abs(W2) > 0.6) side = -Math.sign(W2); go({ x: a.x, z: a.z, y, d: D, p, w: W2, drift: drift * side, push }, secs);
  }
  // the whole country, its near shore included: the near side needs more room than the far one
  const wholeD = p => Math.max((HB.rx + 6) / (tanV * aspect()) + HB.rz * Math.sin(p) * 0.35, (HB.rz + 6) * (Math.cos(p) / tanV + Math.sin(p) * 0.72));
  function whole(secs = 6, o = {}) { const p = o.p ?? 0.72; go({ x: HB.x, z: HB.z + HB.rz * 0.14, y: 0, d: wholeD(p) * (o.k || 1), p, w: o.w ?? clamp(E.v.w * 0.4, -0.3, 0.3), drift: o.drift ?? 0.008 * side, push: o.push || 0 }, secs); }

  // ---------- light: the hour a game is played at ----------
  const HOURS = {
    noon: { tone: [1, 1, 1], sun: '#ffe2b8', k: 2.4, light: 1 },
    morning: { tone: [1.04, 1.0, 0.93], sun: '#ffd9a0', k: 2.6, light: 1.02 },
    gold: { tone: [1.1, 0.96, 0.8], sun: '#ffb866', k: 2.9, light: 1.0 },
    rose: { tone: [1.06, 0.93, 0.97], sun: '#ffb09a', k: 2.5, light: 0.98 },
    dusk: { tone: [0.86, 0.9, 1.12], sun: '#ffb27a', k: 1.9, light: 0.95 },
  };
  let hour = 'noon';
  function setHour(h, ms = 0) {
    const a = HOURS[hour], b = HOURS[h], sun = window.__v3().scene.children.find(o => o.isDirectionalLight && o.castShadow !== undefined && o.target && o.intensity > 1), c0 = new T.Color(a.sun).convertSRGBToLinear(), c1 = new T.Color(b.sun).convertSRGBToLinear(); hour = h;
    const f = k => { film.tone = a.tone.map((x, i) => lerp(x, b.tone[i], ease(k))); film.light = lerp(a.light, b.light, ease(k)); if (sun) { sun.color.copy(c0).lerp(c1, ease(k)); sun.intensity = lerp(a.k, b.k, ease(k)); } };
    if (!ms) { f(1); return; } tween(ms, f, 'hour');
  }

  // ---------- the board ----------
  function lay() { if (V3.on) { V3.sync(); clear(); } } // redraw the board after a move
  let far = false; // from high up only the capitals' arms and names show; close in, only the armies in play
  function clear() { // hide the counters nobody on a couch needs
    const v = window.__v3(); if (!v.tiles.length || v.tiles.length !== S.pv.length) return;
    v.tiles.forEach((t, i) => { const free = S.pv[i].o < 0; for (const o of t.mk.children) if (o.isSprite) { if (o === t.arms) continue; o.visible = !far && !free && (S.pv[i].a > 2 || i === spot || i === from); } else if (free && o.geometry && o.geometry.type === 'CylinderGeometry') o.visible = false; });
  }
  let spot = -1, from = -1;
  function point(p, f = -1) { spot = p; from = f; botFlash = p; S.sel = f; hoverP = p; }
  const flash3 = (p, col, k = 1.3) => { V3.burst(p, col); };
  // a stroke of light in a house's colour, from the land that attacks to the land attacked
  const strokes = [];
  function stroke(a, b, col, ms = 900, fade = 900) {
    const A = info(a), B = info(b), n = 40, L = Math.hypot(B.ax - A.ax, B.ay - A.ay), h = 2.2 * U + L * 0.3, wd = 0.34 * U, pos = [], uv = [], nx = -(B.ay - A.ay) / L, nz = (B.ax - A.ax) / L, at = t => [lerp(A.ax, B.ax, t), 2 + h * 4 * t * (1 - t) * 0.5, lerp(A.ay, B.ay, t)];
    for (let i = 0; i <= n; i++) { const t = i / n, q = at(t), k = wd * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.08))); pos.push(q[0] - nx * k, q[1], q[2] - nz * k, q[0] + nx * k, q[1], q[2] + nz * k); uv.push(t, 0, t, 1); }
    const ix = []; for (let i = 0; i < n; i++) { const o = i * 2; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uC: { value: new T.Color(col).convertSRGBToLinear() }, uK: { value: 0 }, uA: { value: 1 } },
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 uC; uniform float uK, uA; varying vec2 vU; void main(){ float e = 1.0 - abs(vU.y * 2.0 - 1.0), h = smoothstep(uK, uK - 0.03, vU.x), t = exp(-(uK - vU.x) * 2.2), c = smoothstep(0.35, 1.0, e); gl_FragColor = vec4(mix(uC * 2.6, vec3(3.4, 2.9, 2.0), c * t * 0.8), h * (0.25 + 0.75 * t) * smoothstep(0.0, 0.5, e) * uA); }' });
    const o = new T.Mesh(g, m); o.renderOrder = 9; o.frustumCulled = false; const sc = window.__v3().scene; sc.add(o); strokes.push(o);
    const gone = () => { sc.remove(o); g.dispose(); m.dispose(); const i = strokes.indexOf(o); if (i >= 0) strokes.splice(i, 1); };
    tween(ms, k => { m.uniforms.uK.value = ease(k) * 1.02; }).then(() => tween(fade, k => { m.uniforms.uA.value = 1 - k; })).then(gone);
  }

  // ---------- words ----------
  const many = i => isPeople(S.f[i].name), verb = (i, one, some) => `${theName(i)} ${many(i) ? some : one}`;
  const HOW = { sword: 'By the sword', coin: 'By coin and market', quill: 'By word and law', crown: 'For the crown' };

  // ---------- the running order of one game ----------
  // Every move gets its screen time before the game is shown, so a chapter's length is known from the start. Rounds where
  // least happens are gathered into one stretch that goes by in a wide shot, like years passing.
  const TIME = { claim: 1250, market: 1150, army: 700, march: 420, tech: 1100, pnap: 1200, ptrade: 1200, accept: 1200, other: 60 };
  function schedule(R, secs) {
    const me = R.me, Ts = R.turns.filter(t => t.moves), fights = Ts.flatMap(t => t.moves).filter(m => m.kind === 'attack').sort((a, b) => b.big - a.big);
    const lim = Math.round(secs / 19), star = new Set(fights.slice(0, lim)), N = R.rounds;
    let mom = Ts.filter(t => t.moment && t.moment.c && artFor('event', `${R.map}-${t.moment.id}`, 'image', R.map)).slice(0, 2); for (const t of mom) t.shown = true;
    const cost = (t, swift) => {
      const own = t.fi === me; let ms = own ? (swift ? 260 : 1100) : 130, lastP = -1;
      for (const m of t.moves) {
        m.star = !swift && star.has(m); m.ms = m.star ? (m.big >= 6 ? 6200 : 4700) : m.kind === 'attack' ? (swift ? 380 : own ? 1500 : 620) : own ? (swift ? 190 : m.p === lastP && m.kind === 'army' ? 300 : TIME[m.kind] || 500) : swift ? 60 : { claim: 210, market: 170, army: 90, march: 70 }[m.kind] || 40;
        lastP = m.p; ms += m.ms;
      }
      if (t.shown) ms += 5600; if (t.crown) ms += 4200; t.swift = swift; t.ms = ms; return ms;
    };
    const total = (a, b) => Ts.reduce((s, t) => s + cost(t, t.round >= a && t.round <= b), 0), want = secs * 1000 - 34000, heat = r => Ts.filter(t => t.round === r).flatMap(t => t.moves).reduce((s, m) => s + (star.has(m) ? m.big : 0), 0) + (Ts.some(t => t.round === r && (t.shown || t.crown)) ? 9 : 0);
    let best = [0, -1], sum = total(0, -1);
    for (let len = 1; sum > want && len <= N - 5; len++) { let b = null; for (let a = 3; a + len - 1 <= N - 3; a++) { let h = 0; for (let r = a; r < a + len; r++) h += heat(r); if (!b || h < b.h) b = { h, a }; } if (!b) break; best = [b.a, b.a + len - 1]; sum = total(...best); }
    return { swift: best, ms: total(...best) + 34000, turns: Ts };
  }

  // ---------- a chapter that is a game ----------
  async function curtain(c) { // behind the dark: lay out the next country
    cover = true; norace(); uncap(); setMap(c.map); strokes.slice().forEach(o => o.parent && o.parent.remove(o)); flash = null;
  }
  async function raise() { // the board for S, built and warmed up while the screen is still covered
    V3.film = film; if (!V3.on) { V3.enable(true); if (!V3.on) throw new Error('no 3D'); }
    const v = () => window.__v3(); spot = from = -1; lay();
    if (typeof MODELS3D !== 'undefined') await Promise.race([MODELS3D.need(c0.map), new Promise(r => setTimeout(r, 9000))]);
    await new Promise(r => setTimeout(r, 30)); V3.tidy(c0.map); lay(); measure(); v().controls.enabled = false;
  }
  let c0 = null;
  function measure() {
    const I = window.__v3().info, land = I.reduce((s, x) => s + x.n, 0) / I.length, ms = clamp(Math.sqrt(land) * 0.27, 1.1, 3); U = Math.max(1.25, ms * 0.5);
    HB = patch(P.map((_, i) => i)); if (MAPD.id === 'usa') { const main = P.map((_, i) => i).filter(i => !/Alaska|Hawaii/.test(P[i].n)); HB = patch(main); }
    HG = new Float32Array(W * H); for (const t of window.__v3().tiles) if (t.deco) { const a = t.deco.geometry.attributes.position.array; for (let k = 0; k < a.length; k += 9) { const x = a[k] | 0, z = a[k + 2] | 0; if (x >= 0 && z >= 0 && x < W && z < H && HG[z * W + x] < a[k + 1]) HG[z * W + x] = a[k + 1]; } }
    peaks = []; for (const x of I) { for (const m of x.mts) peaks.push({ x: m.x, y: m.y, r: m.r, h: 1.5 + m.h * 1.75 }); for (const m of x.hills) peaks.push({ x: m.x, y: m.y, r: m.r, h: 1.6 + m.h * 1.4 }); }
    S.f.forEach(f => { const J = I[f.cap]; peaks.push({ x: J.ax, y: J.ay, r: 1.2 * U, h: 2 + 2 * U }); });
  }
  async function gameChapter(c, first) {
    c0 = c; await curtain(c);
    const R = WATCHPLAY.rehearse(c); R.map = c.map; const plan = schedule(R, c.secs); c.ms = plan.ms;
    WATCHPLAY.start(c); busy = true; TITLE_PREVIEW = false; const me = S.hi, F = S.f[me], col = F.col;
    if (S.easy) S.eid = 'watch' + c.seed;
    WASH = film.wash = 0.13; await raise(); setHour(any(c.how === 'crown' ? ['gold', 'rose'] : c.how === 'coin' ? ['morning', 'gold'] : ['noon', 'morning', 'rose']));
    side = rnd() < 0.5 ? 1 : -1;
    // open: the country's painting, then the house's own
    const house = houseScene(F.fid, c.map), t1 = campaignArt(c.map, 'title');
    OPEN.innerHTML = `<h1>${esc(MAPD.name)}</h1>`; OPEN.style.opacity = 0;
    await paint3(t1 || house, 1, 1); await black(false, 1300); if (first) ready();
    say('chapter', { title: `${MAPD.name}: ${F.name}` });
    await sleep(300); show(OPEN, true, 900); await sleep(3300);
    if (house && t1) { await show(OPEN, false, 500); paint3(house, 1300, -1); OPEN.innerHTML = `<div class="wt-house">${crest(F, 92)}<div><h2>${esc(F.name)}</h2><p>${HOW[c.how]}</p></div></div>`; await sleep(500); show(OPEN, true, 800); await sleep(3300); }
    // down out of the sky to the capital
    const C = info(F.cap), ox = clamp(HB.x - C.ax, -26 * U, 26 * U), oz = clamp(HB.z - C.ay, -14 * U, 14 * U);
    jump({ x: C.ax + ox, z: C.ay + oz, y: 0, d: Math.min(wholeD(0.9) * 0.8, 78 * U), p: 0.96, w: -0.42 * side }); shot([F.cap], { d: 19, p: 1.1, w: 0.16 * side, secs: 8.5, drift: 0.025 });
    show(OPEN, false, 900); await unpaint(1900); await sleep(2600); cap(`${P[F.cap].n}, seat of ${theName(me, 1)}`, me, 3200); await sleep(3200);
    race(true);
    await playGame(c, R, plan, me); await finale(c, R, me);
  }

  async function playGame(c, R, plan, me) {
    let k = 0, inSwift = false;
    for (let g = 0; g < 900 && !S.over; g++) {
      const pt = plan.turns[k++]; if (!pt || pt.fi !== S.turn || pt.round !== S.round) throw new Error('the game went another way');
      const own = pt.fi === me, sw = pt.swift;
      if (sw && !inSwift) { inSwift = true; uncap(); WASH = 0.3; whole(5, { p: 0.86, k: 0.86, drift: 0.03 * side }); sleep(900).then(() => cap('The years pass', -1, 3200)); }
      if (!sw && inSwift) { inSwift = false; WASH = 0.13; }
      const o = WATCHPLAY.open(); race(true); if (S.over) break;
      if (o.crown) await crowning(o.crown, me);
      if (own) {
        const x = WATCHPLAY.moment(); if (x && x.c && pt.shown) await moment(x, me);
        if (!sw) { frameTurn(pt, me); if (o.t !== 7) flash = { t: o.t, until: Date.now() + 1200 }; lay(); flash = null; await sleep(1100); } else await sleep(260);
        for (let n = 0; n < pt.moves.length && !S.over; n++) { const m = WATCHPLAY.next(c), pm = pt.moves[n]; if (!m || m.kind !== pm.kind || m.p !== pm.p) throw new Error('the game went another way'); m.star = pm.star; m.ms = pm.ms; m.big = pm.big; await ourMove(m, me, sw, n); }
        if (!S.over) { const m = WATCHPLAY.next(c); if (m) WATCHPLAY.make(m); } // our house looks once more and finds nothing left to do
      } else {
        point(-1); await sleep(130);
        for (let n = 0; n < pt.moves.length && !S.over; n++) {
          const pm = pt.moves[n];
          if (pm.star) await warn(pm, pt.fi);
          const m = WATCHPLAY.rival(); if (!m) throw new Error('the game went another way'); m.star = pm.star; m.ms = pm.ms; m.big = pm.big;
          await rivalMove(m, pt.fi, me, sw);
        }
        if (!S.over) while (WATCHPLAY.rival()) { }
      }
      point(-1); race(true);
      if (S.over || !nextTurn()) break;
    }
  }
  // our turn: one framing that holds everything we are about to do, so the camera is already there when we do it
  function frameTurn(t, me) {
    const ps = [...new Set(t.moves.filter(m => m.p >= 0 && !m.star && m.kind !== 'tech').map(m => m.p))].slice(0, 7), l = ps.length ? ps : [S.f[me].cap];
    // land far apart is shown a part at a time: keep to what lies near the first move
    const a = info(l[0]), close = l.filter(p => Math.hypot(info(p).ax - a.ax, info(p).ay - a.ay) < 15 * U);
    shot(close, { d: 18.5, p: 1.04 + (S.round % 3) * 0.045, secs: 3.1, drift: 0.022, push: 0.012, pad: 6 });
  }
  function offscreen(p) { const q = V3.project(p); return !q || q[0] < innerWidth * 0.12 || q[0] > innerWidth * 0.88 || q[1] < innerHeight * 0.16 || q[1] > innerHeight * 0.84; }
  async function ourMove(m, me, sw, n) {
    const f = S.f[me], nm = m.p >= 0 ? P[m.p].n : '';
    if (m.kind === 'attack') { if (m.star) await warn(m, me); else if (!sw && offscreen(m.p)) shot([m.from, m.p], { d: 21, secs: 1.6 }); return strike(m, me, me, sw, () => WATCHPLAY.make(m)); }
    if (!sw && m.p >= 0 && m.kind !== 'tech' && offscreen(m.p)) shot([m.p], { d: 22, secs: 1.8 });
    if (!WATCHPLAY.make(m)) throw new Error('the game went another way');
    if (m.kind === 'claim') { point(m.p); if (!sw) cap(`${nm} · ${P[m.p].pr}`, me, 1900); }
    else if (m.kind === 'market') { point(m.p); flash3(m.p, '#e6c983'); if (!sw) cap(`A market in ${nm}`, me, 1700); }
    else if (m.kind === 'army' || m.kind === 'march') point(m.p, m.kind === 'march' ? m.from : -1);
    else if (m.kind === 'tech') { point(-1); if (!sw) { cap(TECH.find(t => t.id === m.id).n, me, 1700); V3.ring(f.cap, '#7fb0d8', 1.8, 1.4); } }
    else if (m.kind === 'pnap' || m.kind === 'ptrade' || m.kind === 'accept') { point(-1); const yes = m.kind === 'accept' || m.ok; if (!sw && yes) { cap(`Peace with ${theName(m.j, 1)}`, m.j, 2000); V3.ring(f.cap, '#4fb3d9', 1.8, 1.4); } else m.ms *= 0.25; }
    if (m.kind === 'march' && !sw && m.from !== undefined) stroke(m.from, m.p, f.col, 380, 380);
    lay(); race(true); await sleep(m.ms);
  }
  async function rivalMove(m, fi, me, sw) {
    if (m.kind === 'attack') return strike(m, fi, me, sw, null);
    if (m.p >= 0 && m.kind !== 'other') point(m.p); lay(); await sleep(m.ms);
  }
  // before a battle that matters: name it and bring the camera down beside it
  let warned = null;
  async function warn(m, fi) {
    const a = info(m.from), b = info(m.p), side2 = Math.atan2(b.ax - a.ax, b.ay - a.ay), w = (side *= -1) * clamp(0.18 + Math.abs(Math.sin(side2 + Math.PI / 2)) * 0.46, 0, 0.7);
    point(m.p, m.from); lay(); shot([m.from, m.p], { d: m.big >= 6 ? 13.5 : 15.5, p: 1.14, w, secs: 2.1, drift: 0.03, push: 0.03, pad: 3.4, y: 2 });
    cap(`${verb(fi, 'marches', 'march')} on ${P[m.p].n}`, fi, 2600); warned = m; await sleep(m.big >= 6 ? 2100 : 1500);
  }
  async function strike(m, fi, me, sw, make) {
    const col = S.f[fi].col, was = warned !== null; warned = null;
    if (make) { // ours: the blow is seen before it is known whether it lands
      if (m.star) { stroke(m.from, m.p, col, 900, 900); V3.ring(m.p, '#ff5a3c', 1.2, 0.9); await sleep(820); V3.ring(m.p, '#ffd9a0', 1.5, 0.8); await sleep(260); } else if (!sw) { point(m.p, m.from); lay(); stroke(m.from, m.p, col, 460, 500); await sleep(440); }
      if (!make()) throw new Error('the game went another way');
    } else if (m.star) { stroke(m.from, m.p, col, 700, 900); V3.ring(m.p, '#ff5a3c', 1.2, 0.9); await sleep(640); }
    else stroke(m.from, m.p, col, 300, 420);
    point(m.p); lay(); race(true); if (m.won) flash3(m.p, col);
    if (m.star) {
      const now = m.won ? isCap(m.p) && S.f[capOf(m.p)] && capOf(m.p) !== fi ? `The capital of ${theName(capOf(m.p), 1)} falls` : `${P[m.p].n} falls` : `${P[m.p].n} holds`;
      cap(now, m.won ? fi : m.o, 2500); if (m.won && m.big >= 6) { go({ d: E.g.d * 1.35, p: 1.04, drift: 0.05 * side }, 3.4); setTimeout0(() => V3.ring(m.p, col, 2.6, 1.8), 380); }
      await sleep(m.ms - (m.big >= 6 ? 2100 : 1500) - (make ? 1080 : 640));
    } else await sleep(sw ? m.ms : Math.max(120, m.ms - (make ? 440 : 0)));
  }
  const setTimeout0 = (f, ms) => { sleep(ms).then(f); };
  // a moment of history: its painting, and what our house chose
  async function moment(x, me) {
    const a = artFor('event', `${MAPD.id}-${x.c.id}`, 'image', MAPD.id); if (!a) return; race(false); uncap();
    if (!(await paint3(a, 900, 1))) return; await sleep(700); cap(x.c.n, -1, 2100); await sleep(2350); const o = x.k !== undefined && x.c.o[x.k]; if (o) cap(o.t, me, 1800); await sleep(1500); race(true); unpaint(900); await sleep(300);
  }
  // a short game's crown: raised over the land that both sides want
  async function crowning(cr, me) {
    uncap(); point(cr.p); lay(); shot([cr.p], { d: 15, p: 1.12, secs: 3, drift: 0.05, push: 0.02 }); if (typeof EASY_FX !== 'undefined') EASY_FX.watch(); setHour('dusk', 9000);
    V3.ring(cr.p, '#ffd76a', 3, 1.8); cap(`A crown is raised in ${P[cr.p].n}`, -1, 3600); await sleep(1500); V3.ring(cr.p, '#ffd76a', 2, 1.6); await sleep(2700);
  }
  async function finale(c, R, me) {
    const dom = S.over && S.over.type === 'domination', w = dom ? S.over.fi : ranking()[0].i, f = S.f[w];
    point(-1); lay(); uncap(); race(true); WASH = 0.8; setHour('noon', 2500); whole(6.5, { p: 0.74, w: 0.12 * side, drift: 0.012 * side }); await sleep(3600);
    ownList(w).forEach((p, i) => sleep(i * 55).then(() => V3.ring(p, f.col, 1.1, 1.3)));
    cap(`${verb(w, 'rules', 'rule')} ${MAPD.id === 'tur' ? 'Anatolia' : MAPD.id === 'gbr' ? 'Britain' : MAPD.id === 'usa' ? 'America' : MAPD.name}`, w, 7500); await sleep(4200);
    race(false); WASH = 0.18; setHour('gold', 6000); shot([f.cap], { d: 15.5, p: 1.13, w: -0.3 * side, secs: 8, drift: 0.035 }); await sleep(9400);
  }

  // ---------- a chapter that is a flight ----------
  // A country in the middle of an ordinary game, seen from low down. The rivals play on underneath, slowly.
  async function board(c, rounds, how = 'quill') { c0 = c; await curtain(c); const h = MAPS[c.map].houses[c.seed % 8]; Object.assign(c, { how, fid: h.id, rounds: 20 }); WATCHPLAY.start(c); busy = true; TITLE_PREVIEW = false; for (let r = 0; r < rounds * S.f.length && !S.over; r++) { WATCHPLAY.open(); auto(); if (S.over || !nextTurn()) break; } film.wash = WASH = 0.13; }
  function auto() { if (S.turn === S.hi) { WATCHPLAY.moment(); for (let n = 0; n < 40; n++) { const m = WATCHPLAY.next(c0); if (!m || !WATCHPLAY.make(m)) break; } } else while (WATCHPLAY.rival()) { } }
  async function cardsChapter(c, first, n, N) {
    await board(c, 8); await raise(); const hrs = ['morning', 'noon', 'gold', 'rose', 'dusk']; setHour(hrs[Math.min(4, Math.floor(n / N * 5))]);
    side = n % 2 ? 1 : -1; const I = i => info(i), bits = i => { const x = I(i); return (isKey(i) ? 9 : 0) + (isCap(i) ? 7 : 0) + Math.min(4, x.mts.length) * 0.8 + (x.fx.has('port') ? 2 : 0) + (x.fx.has('paddy') || x.fx.has('flowers') || x.fx.has('tea') || x.fx.has('vine') ? 2 : 0) + WATCHPLAY.rng(c.seed + i)() * 3; };
    const all = P.map((_, i) => i).filter(i => !/Alaska|Hawaii|Okinawa/.test(P[i].n)).sort((a, b) => bits(b) - bits(a)), stops = [];
    for (const p of all) { if (stops.length >= 4) break; if (stops.every(q => Math.hypot(I(p).ax - I(q).ax, I(p).ay - I(q).ay) > 9 * U)) stops.push(p); }
    // fly them in the order that makes the shortest path, west to east or back
    let path = [stops[0]], left = stops.slice(1); while (left.length) { const L = path[path.length - 1], j = left.reduce((b, p) => Math.hypot(I(p).ax - I(L).ax, I(p).ay - I(L).ay) < Math.hypot(I(b).ax - I(L).ax, I(b).ay - I(L).ay) ? p : b); path.push(j); left = left.filter(x => x !== j); }
    const a = I(path[0]); jump({ x: a.ax - 16 * U * side, z: a.ay + 5 * U, y: 1.5, d: 30 * U * near(), p: 1.12, w: 0.5 * side });
    OPEN.innerHTML = `<h1>${esc(MAPD.name)}</h1>`; OPEN.style.opacity = 0; ART.forEach(d => { d.style.opacity = 0; }); cover = false; await sleep(200);
    let live = true; (async () => { while (live) { await sleep(1500); if (!live || S.over) break; WATCHPLAY.open(); auto(); lay(); if (S.over || !nextTurn()) break; } })();
    for (let i = 0; i < path.length; i++) {
      const p = path[i], cap2 = isCap(p); shot([p], { d: 12.5 + (i % 2) * 3, p: i % 2 ? 1.17 : 1.12, w: (i % 2 ? -0.42 : 0.36) * side, secs: i ? 8 : 9, drift: 0.045, push: 0.012, y: 1.8 });
      if (!i) { black(false, 1600).then(() => { if (first) ready(); say('chapter', { title: MAPD.name }); }); await sleep(1700); show(OPEN, true, 900); await sleep(3000); show(OPEN, false, 900); await sleep(1200); } else await sleep(3600);
      cap(cap2 ? `${P[p].n}, ${S.f[capOf(p)].name}` : `${P[p].n} · ${P[p].pr}`, cap2 ? capOf(p) : -1, 3800); await sleep(5400);
    }
    WASH = 0.2; whole(8, { p: 0.95, k: 0.8, w: 0.1 * side, drift: 0.02 * side }); await sleep(5600); live = false; await sleep(300);
  }

  // ---------- the harbour: the long show opens on the main menu's living port, from golden hour into dusk ----------
  async function harbour(first) {
    if (!TITLE3D.available()) return; const host = document.createElement('div'); host.className = 'wt-sea'; el.insertBefore(host, el.firstChild);
    $('#title').className = 'screen see-through'; $('#title').hidden = false; // the port only runs while the menu counts as open (it stays invisible)
    TITLE3D.at = 14; const eyes = k => { const q = ease(k); TITLE3D.at = 14 + k * 46; TITLE3D.cam = { p: [lerp(-62, -20, q), lerp(9, 30, q), lerp(96, 46, q)], l: [lerp(-8, 34, q), lerp(20, 17, q), -230] }; }; eyes(0);
    try {
      if (!TITLE3D.mount(host)) return; await sleep(500); tween(25000, eyes, 'sea'); OPEN.innerHTML = '<h1>Vassalia</h1>'; OPEN.style.opacity = 0;
      await black(false, 1800); if (first) ready(); say('chapter', { title: 'The harbour' }); await sleep(2200); show(OPEN, true, 1600); await sleep(6500); show(OPEN, false, 1500); await sleep(9500); await black(true, 1600);
    } finally { TITLE3D.stop(); $('#title').hidden = true; const cv3 = host.querySelector('canvas'); host.remove(); if (cv3) { TITLE3D.failed = true; const gl = cv3.getContext('webgl2') || cv3.getContext('webgl'), x = gl && gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } }
  }

  // ---------- a chapter that is a whole history in fast-forward ----------
  async function agesChapter(c, first, n) {
    await board(c, 0, any(['quill', 'sword', 'coin'])); await raise(); setHour('noon'); film.wash = WASH = 0.42; side = n % 2 ? 1 : -1;
    jump({ x: HB.x, z: HB.z + HB.rz * 0.14, y: 0, d: wholeD(0.8) * 1.12, p: 0.62, w: -0.32 * side }); whole(26, { p: 0.86, k: 0.86, w: 0.3 * side, drift: 0 }); OPEN.innerHTML = `<h1>${esc(MAPD.name)}</h1>`; OPEN.style.opacity = 0; ART.forEach(d => { d.style.opacity = 0; }); cover = false; await sleep(200);
    black(false, 1200).then(() => { if (first) ready(); say('chapter', { title: MAPD.name }); }); await sleep(1300); show(OPEN, true, 700); await sleep(1900); show(OPEN, false, 700); await sleep(500); race(true);
    const per = 27000 / S.maxRounds / S.f.length;
    for (let g = 0; g < 900 && !S.over; g++) { const t0 = clock, l0 = S.log[0]; WATCHPLAY.open(); auto(); const l = S.log.slice(0, S.log.indexOf(l0) < 0 ? 12 : S.log.indexOf(l0)).map(x => /The capital of §f(\d+)§/.exec(x.s)).find(Boolean); if (l) { cap(`The capital of ${theName(+l[1], 1)} falls`, +l[1], 1700); V3.ring(S.f[+l[1]].cap, S.f[+l[1]].col, 3, 1.5); } lay(); race(true); await sleep(Math.max(90, per - (clock - t0))); if (S.over || !nextTurn()) break; }
    const w = S.over && S.over.type === 'domination' ? S.over.fi : ranking()[0].i; WASH = 0.55; whole(5, { p: 0.7, w: 0.1 * side }); await sleep(700); ownList(w).forEach((p, i) => sleep(i * 45).then(() => V3.ring(p, S.f[w].col, 1.1, 1.2))); cap(verb(w, 'prevails', 'prevail'), w, 4200); await sleep(4800); race(false);
  }

  // ---------- the show ----------
  let told = false, seconds = 0;
  function ready() { if (told) return; told = true; say('ready', { game: 'vassalia', style, seconds }); }
  // the running time, worked out by reading every game on the programme first (with a little over for camera moves that wait)
  function runtime(list) { let ms = 0; for (const c of list) { if (c.type === 'game') { const R = WATCHPLAY.rehearse(c); R.map = c.map; ms += schedule(R, c.secs).ms * 1.035 + 2500; } else ms += c.type === 'sea' ? (TITLE3D.available() ? 24000 : 0) : c.type === 'cards' ? 46500 : 41000; } return Math.round(ms / 1000); }
  async function run() {
    CFG.sound = CFG.music = CFG.ambience = false; CFG.labels = 'few'; CFG.view = 'immersive'; CFG.minimap = false; V3.setView('immersive'); BLACK.style.opacity = 1;
    $('#setup').hidden = true; $('#title').hidden = true;
    if (!V3.ok) return fail(new Error('no WebGL'));
    if (document.fonts) await Promise.race([Promise.all([document.fonts.load('600 40px "Cinzel"'), document.fonts.load('500 24px "Alegreya Sans"')]), new Promise(r => setTimeout(r, 2500))]).catch(() => { });
    let list = programme(); seconds = runtime(list); let good = 0;
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      try { await (c.type === 'game' ? gameChapter(c, !told) : c.type === 'sea' ? harbour(!told) : c.type === 'cards' ? cardsChapter(c, !told, i, list.length) : agesChapter(c, !told, i)); good++; }
      catch (e) { console.error(e); log('error', String(e && e.message)); if (c.again || !V3.on) { if (!V3.on || !good) return fail(e); continue; } await black(true, 500); if (c.type === 'sea') continue; const d = c.type === 'game' ? game(c.map, c.how, c.secs) : { ...c, seed: c.seed + 1 }; d.again = 1; list.splice(i + 1, 0, d); continue; }
      if (i < list.length - 1) { await black(true, 1500); uncap(); await sleep(250); }
    }
    // the last picture stays
    CAP.style.opacity = 0; E.drift *= 0.5; say('ended', {}); over = true;
    if (!TV && !Q.has('style')) { await sleep(9000); await black(true, 1500); location.reload(); }
  }
  let over = false;
  function fail(e) { if (dead) return; dead = true; console.error(e); say('failed', { reason: String(e && e.message || e).slice(0, 120) }); if (!TV) location.replace(location.pathname); }

  // ---------- somebody is there: hand the game back ----------
  // Outside the channel any key, tap or stick leaves the show. The page starts afresh, with the player's own saves and settings.
  const leave = () => { if (!TV && !dead) { dead = true; location.replace(location.pathname); } };
  for (const ev of ['keydown', 'pointerdown', 'wheel', 'touchstart', 'click', 'contextmenu']) addEventListener(ev, e => { if (ev === 'keydown' && /^(Shift|Control|Alt|Meta|F\d+)$/.test(e.key)) return; e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); if (ev !== 'contextmenu') leave(); }, { capture: true, passive: false });
  if (!TV) setInterval(() => { const g = navigator.getGamepads ? [...navigator.getGamepads()] : []; if (g.some(x => x && (x.buttons.some(b => b.pressed) || x.axes.slice(0, 4).some(a => Math.abs(a) > 0.6)))) leave(); }, 250);
  document.addEventListener('webglcontextlost', e => e.target.id === 'map3' && fail(new Error('the graphics card dropped the board')), true);

  requestAnimationFrame(loop); setTimeout(() => run().catch(fail), 60);
  // for tests: hold() stops the page's own frames, and beat(ms, dry) then makes one at a chosen time, drawn or not
  return { on: true, style, hold: () => { held = true; }, beat, log: LOG, get clock() { return clock; }, get over() { return over; }, get dead() { return dead; }, get seconds() { return seconds; }, get eye() { return E; }, get cover() { return cover; }, set speed(v) { SPEED = v; }, film };
})();
