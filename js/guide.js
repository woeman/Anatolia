// guide.js: a short guided tour for new players, led by an animated 3D philosopher who differs per country.
// The models come from Will's AGORA game (Meshy-made, rigged and animated). tools/guide-compress.mjs shrinks each
// one to a 768 px texture, meshopt geometry and just the five clips used here, then gzips it into assets/guides/.
// The tour floats over the board and never blocks it: every step only points at a part of the screen.
// It is presentation only; nothing here touches the rules. If WebGL or the model is unavailable, the guide's
// painted portrait (or a drawn crest) stands in, so the tour always works.
const GUIDE = (() => {
  // one guide per campaign. `line`: their greeting. `end`: the clip for the farewell.
  const WHO = {
    tur: { id: 'heraclitus', name: 'Heraclitus', of: 'of Ephesus', dates: 'about 535–475 BC', line: 'No one steps in the same river twice, and no two campaigns here are alike. Let me show you how to rule Anatolia.' },
    irq: { id: 'avicenna', name: 'Avicenna', of: 'Ibn Sina', dates: '980–1037', line: 'I wrote a great Canon of Medicine. For you, a much shorter canon: how to rule between the two rivers.' },
    chn: { id: 'confucius', name: 'Confucius', of: 'Master Kong', dates: '551–479 BC', line: 'Real knowledge is knowing the extent of your ignorance. So let us fix that, one step at a time.' },
    jpn: { id: 'zhuangzi', name: 'Zhuangzi', of: 'the Daoist sage', dates: 'about 369–286 BC', line: 'I once dreamt I was a butterfly. Now I dream I am your guide to the islands. Let me show you around.' },
    pak: { id: 'buddha', name: 'The Buddha', of: 'teacher of Gandhara', dates: 'about the 400s BC', line: 'My teaching travelled through Gandhara and Taxila. Walk the middle way with me for a minute, and I will show you how to rule here.', end: 'bow' },
    gbr: { id: 'hobbes', name: 'Thomas Hobbes', of: 'of Malmesbury', dates: '1588–1679', line: 'Without a strong ruler, life is nasty, brutish and short. Let me make sure yours is neither.' },
    irl: { id: 'berkeley', name: 'George Berkeley', of: 'of Kilkenny', dates: '1685–1753', line: 'To be is to be perceived. So let me make sure you can see everything you need.' },
    usa: { id: 'locke', name: 'John Locke', of: 'of Somerset', dates: '1632–1704', line: 'My words on life, liberty and property crossed the Atlantic. Here is how to win yours.' },
  };
  // every model file is named once here, so the single-file build embeds each exactly once
  const FILES = { heraclitus: 'assets/guides/heraclitus.glb.gz', avicenna: 'assets/guides/avicenna.glb.gz', confucius: 'assets/guides/confucius.glb.gz', zhuangzi: 'assets/guides/zhuangzi.glb.gz', buddha: 'assets/guides/buddha.glb.gz', hobbes: 'assets/guides/hobbes.glb.gz', berkeley: 'assets/guides/berkeley.glb.gz', locke: 'assets/guides/locke.glb.gz' };
  const SEEN_KEY = 'vassalia.guideSeen';
  const st = { open: false, i: 0, steps: [], who: null, map: null, three: null, loaded: null, failed: null };

  // ---------- the steps, written for the current map and rules ----------
  function steps() {
    const f = S.f[S.hi], cap = P[f.cap].n, u = MAPD.unit, us = MAPD.units, w = st.who;
    // prices in words, from the same rules the buttons use, so a council member's discount shows here too
    const price = c => { const p = RES.filter(r => c[r] > 0).map(r => `${c[r]} ${RN[r]}`); return p.length > 1 ? p.slice(0, -1).join(', ') + ' and ' + p[p.length - 1] : p[0] || 'nothing'; };
    const list = [
      { a: 'bow', t: `${w.line} You can skip me at any time.` },
      { a: 'point', at: '#card', go: () => { centreOn(f.cap); if (S.sel !== f.cap) pickTerr(f.cap); }, t: `This is your capital, <b>${esc(cap)}</b>, marked with a crown. Click any ${esc(u)} on the map and its details appear in this card.` },
      { a: 'talk', at: '#card', t: `On your turn, empty ${esc(us)} next to your land glow <b class="g-green">green</b>. Settle one for ${price(claimCost(S.hi))}. Every ${esc(u)} you hold is worth points, and settled land is loyal.` },
      { a: 'point', at: '#dice', t: `Every turn opens with two dice. Each ${esc(u)} showing that number pays its owner one of its goods.${R('events') ? ' A 7 pays nobody and brings an event instead.' : ''}` },
      { a: 'point', at: '#hud', t: 'These are your Food, Materials and Gold, with what next turn will bring. Spend them freely: goods sitting in the store win nothing.' },
      { a: 'talk', at: '#card', t: `Raise an army for ${price(recruitCost(S.hi))}. Armies march or attack a neighbouring ${esc(u)} that glows <b class="g-red">red</b>, but one always stays home. Battles are dice duels, and defenders win ties.` },
      { a: 'point', at: '#councilStrip', t: 'This is your council: a Treasurer, a Marshal and a Chancellor. Each one bends a rule in your favour. Click a portrait to read what they do.' },
      { a: 'point', at: '.rail', t: `These buttons open your house and markets${R('research') ? ', research' : ''}${R('diplo') ? ', diplomacy' : ''} and the standings. "How to play" is here too, and so am I.` },
      { a: 'point', at: '#endBtn', t: `When you have done all you want, end your turn here, or press E. Win by holding every capital on the map once each one has settled, or by leading on points after round ${S.maxRounds}.` },
      { a: w.end || 'cheer', t: 'That is all you need. Good luck! Open "How to play" whenever you want me again.' },
    ];
    return list;
  }

  // ---------- the panel ----------
  function el() {
    let g = $('#guide');
    if (g) return g;
    g = document.createElement('section'); g.id = 'guide'; g.className = 'guide'; g.hidden = true;
    g.setAttribute('role', 'dialog'); g.setAttribute('aria-label', 'Guided tour');
    g.innerHTML = `<div class="gfig"><canvas aria-hidden="true"></canvas><div class="gport" hidden></div><div class="gload" hidden>…</div></div>
      <div class="gbody"><div class="ghead"><span class="kicker"></span><b class="gname"></b><small class="mut gdates"></small><button class="ghost x" data-g="close" aria-label="Close the tour" title="Close (Esc)">${typeof uic === 'function' ? uic('close', 18) : '×'}</button></div>
      <p class="gtext" aria-live="polite"></p>
      <div class="gnav"><span class="gdots" aria-hidden="true"></span><label class="chk small"><input type="checkbox" id="guideOff"> Don't show again</label><button class="ghost" data-g="back">Back</button><button data-g="next">Next</button></div></div>`;
    document.body.appendChild(g);
    const ring = document.createElement('div'); ring.id = 'guideRing'; ring.className = 'guide-ring'; ring.hidden = true; document.body.appendChild(ring);
    g.addEventListener('click', e => {
      const b = e.target.closest('[data-g]'); if (!b) return;
      const k = b.dataset.g;
      if (k === 'next') st.i < st.steps.length - 1 ? show(st.i + 1) : close();
      else if (k === 'back') show(Math.max(0, st.i - 1));
      else if (k === 'close') close();
    });
    g.querySelector('#guideOff').addEventListener('change', e => { CFG.guide = !e.target.checked; cfgSave(); });
    addEventListener('resize', () => st.open && ring_());
    document.addEventListener('keydown', e => {
      if (!st.open || e.target.closest('input,select,textarea')) return;
      if (e.key === 'Escape' && !document.querySelector('.modal:not([hidden])')) { close(); e.stopImmediatePropagation(); }
    }, true);
    return g;
  }
  function ring_() {
    const ring = $('#guideRing'), s = st.steps[st.i], t = s && s.at ? $(s.at) : null;
    const r = t && !t.hidden && t.getClientRects().length ? t.getBoundingClientRect() : null; // fixed panels have no offsetParent
    if (!r || !r.width) { ring.hidden = true; return; }
    const pad = 6; ring.hidden = false;
    Object.assign(ring.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
  }
  function show(i) {
    st.i = i; const s = st.steps[i], g = el();
    if (s.go) try { s.go(); } catch (e) { }
    g.querySelector('.gtext').innerHTML = s.t;
    g.querySelector('.gdots').innerHTML = st.steps.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('');
    g.querySelector('[data-g="back"]').disabled = i === 0;
    g.querySelector('[data-g="next"]').textContent = i === st.steps.length - 1 ? 'Let\'s play' : 'Next';
    // the card can open a moment after a click, so place the ring once now and once after it settles
    ring_(); setTimeout(ring_, 260);
    play(s.a);
  }

  // ---------- open and close ----------
  function seen() { try { return JSON.parse(localStorage.getItem(SEEN_KEY) || '{}') || {}; } catch (e) { return {}; } }
  function start() {
    if (!S || !MAPD || !WHO[MAPD.id]) return false;
    st.who = WHO[MAPD.id]; st.steps = steps(); const g = el();
    g.querySelector('.kicker').textContent = 'Your guide';
    g.querySelector('.gname').textContent = st.who.name + ' ';
    g.querySelector('.gdates').textContent = `${st.who.of} · ${st.who.dates}`;
    g.querySelector('#guideOff').checked = !CFG.guide;
    g.hidden = false; st.open = true; document.body.classList.add('guiding');
    const sv = seen(); sv[MAPD.id] = 1; try { localStorage.setItem(SEEN_KEY, JSON.stringify(sv)); } catch (e) { }
    figure(MAPD.id);
    show(0);
    setTimeout(() => { const b = g.querySelector('[data-g="next"]'); if (b) b.focus({ preventScroll: true }); }, 40);
    return true;
  }
  // the first campaign in each country opens the tour once, unless the player turned it off
  // if the opening roll brings a historical moment, its card comes first and the tour waits until it is answered
  function auto() {
    if (!(CFG.guide && MAPD && !seen()[MAPD.id] && !ONLINE)) return;
    const go = () => { const c = $('#crisis'); if (typeof busy !== 'undefined' && busy || (c && !c.hidden)) return setTimeout(go, 600); start(); };
    setTimeout(go, 700);
  }
  function close() {
    const g = $('#guide'); if (g) g.hidden = true; const ring = $('#guideRing'); if (ring) ring.hidden = true;
    st.open = false; document.body.classList.remove('guiding'); if (st.three) st.three.stop();
  }

  // ---------- the 3D figure ----------
  function portrait() {
    const g = el(), box = g.querySelector('.gport'), a = typeof portraitFor === 'function' ? portraitFor(st.who.name, 'card') : null;
    box.innerHTML = a ? artImg(a, { cls: 'face', eager: true }) : `<span class="gmono">${esc(st.who.name.replace(/^The /, '')[0])}</span>`;
    box.hidden = false; g.querySelector('canvas').hidden = true;
  }
  function figure(mid) {
    const g = el(), cv = g.querySelector('canvas'), w = WHO[mid];
    g.querySelector('.gport').hidden = true; cv.hidden = false;
    if (!window.THREE || !THREE.GLTFLoader || !window.MeshoptDecoder || typeof DecompressionStream === 'undefined') { st.failed = 'no loader'; return portrait(); }
    if (!st.three) { try { st.three = viewer(cv); } catch (e) { st.failed = 'webgl'; return portrait(); } }
    st.three.run();
    if (st.loaded === w.id) return;
    // a different country's guide: hide the old figure until the new one is ready
    const ld = g.querySelector('.gload'); ld.hidden = false; cv.style.visibility = 'hidden'; st.loaded = null; st.want = w.id;
    st.three.load(FILES[w.id]).then(() => { if (st.want !== w.id) return; st.loaded = w.id; st.failed = null; ld.hidden = true; cv.style.visibility = ''; if (st.open) play(st.steps[st.i].a); })
      .catch(e => { if (st.want !== w.id) return; console.warn('Guide model could not load; showing the portrait.', e); st.failed = String(e && e.message || e); ld.hidden = true; cv.style.visibility = ''; portrait(); });
  }
  function play(a) { if (st.three && st.loaded) st.three.act(a); }

  // one small renderer of its own, drawn only while the tour is open
  function viewer(cv) {
    const T = THREE, W = 200, H = 280;
    const rd = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'low-power' });
    rd.setPixelRatio(Math.min(2, devicePixelRatio || 1)); rd.setSize(W, H, false); rd.outputEncoding = T.sRGBEncoding;
    const sc = new T.Scene(), cam = new T.PerspectiveCamera(26, W / H, 0.05, 50);
    sc.add(new T.HemisphereLight(0xfff4e0, 0x3a3020, 1.05));
    const key = new T.DirectionalLight(0xffe7c4, 1.25); key.position.set(1.6, 2.6, 2.4); sc.add(key);
    const rim = new T.DirectionalLight(0x9fc8ff, 0.7); rim.position.set(-2, 1.8, -1.6); sc.add(rim);
    const loader = new T.GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
    const clock = new T.Clock();
    let root = null, mixer = null, acts = {}, cur = null, raf = 0, back = 0, seq = 0;
    async function load(url) {
      const my = ++seq;
      const r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status);
      // a web server may already have unzipped it (Content-Encoding: gzip), so only unzip what still starts with gzip's magic bytes
      let buf = await r.arrayBuffer(); const u8 = new Uint8Array(buf, 0, 2);
      if (u8[0] === 0x1f && u8[1] === 0x8b) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      const gl = await new Promise((ok, no) => loader.parse(buf, '', ok, no));
      if (my !== seq) return; // a newer guide was asked for meanwhile
      if (root) { sc.remove(root); root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); }
      root = gl.scene;
      root.traverse(o => { if (o.isMesh) { o.frustumCulled = false; const m = o.material; if (m) { m.metalness = 0; m.roughness = 0.78; m.side = T.FrontSide; } } });
      // stand the figure on the floor and frame it whole, a little turned towards the speech bubble
      // a skinned figure is drawn where its bones are, so measure the bones (the mesh box is in the armature's units)
      const bones = () => { root.updateMatrixWorld(true); const b = new T.Box3(), v = new T.Vector3(); root.traverse(o => { if (o.isBone) b.expandByPoint(o.getWorldPosition(v)); }); return b; };
      let bb = bones(); const h = (bb.max.y - bb.min.y) * 1.1;
      if (h > 0.01 && (h < 1.2 || h > 2.4)) { root.scale.multiplyScalar(1.7 / h); bb = bones(); }
      const hip = root.getObjectByName('Hips'), c = hip ? hip.getWorldPosition(new T.Vector3()) : bb.getCenter(new T.Vector3());
      root.position.x -= c.x; root.position.z -= c.z; root.position.y -= Math.min(0, bb.min.y); root.rotation.y = 0.35;
      sc.add(root);
      cam.position.set(0, 1.0, 4.5); cam.lookAt(0, 0.84, 0);
      mixer = new T.AnimationMixer(root); acts = {};
      for (const clip of gl.animations) acts[clip.name] = mixer.clipAction(clip);
      mixer.addEventListener('finished', () => fade('idle'));
      cur = null; fade('idle');
    }
    function fade(name) {
      const n = acts[name] ? name : 'idle', a = acts[n]; if (!a) return;
      const once = n === 'bow' || n === 'cheer' || n === 'point';
      a.reset(); a.setLoop(once ? T.LoopOnce : T.LoopRepeat, once ? 1 : Infinity); a.clampWhenFinished = once;
      if (cur && cur !== a) { a.crossFadeFrom(cur, 0.35, false); }
      a.play(); cur = a;
      clearTimeout(back); if (n === 'talk') back = setTimeout(() => fade('idle'), 4200);
    }
    function frame() {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, clock.getDelta());
      if (mixer) mixer.update(reduce ? dt * 0.6 : dt);
      rd.render(sc, cam);
    }
    return {
      load, act: n => fade(n),
      run() { if (!raf) { clock.getDelta(); frame(); } },
      stop() { cancelAnimationFrame(raf); raf = 0; clearTimeout(back); },
      draw: () => rd.render(sc, cam),
      info: () => ({ lost: rd.getContext().isContextLost(), raf: !!raf, loaded: !!root, clips: Object.keys(acts), calls: rd.info.render.calls, tris: rd.info.render.triangles }),
    };
  }

  return { start, auto, close, WHO, FILES, _draw: () => st.three && st.three.draw(), _act: n => play(n), state: () => ({ open: st.open, step: st.i, at: st.open && st.steps[st.i] ? st.steps[st.i].at || null : null, steps: st.steps.length, guide: st.who && st.who.id, loaded: st.loaded, failed: st.failed, view: st.three ? st.three.info() : null }) };
})();
