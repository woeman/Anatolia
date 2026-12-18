// ---------- Phone layout ----------
// Turns the full game into a phone game without touching the desktop layout. It runs only on a touch screen whose
// short side is under 600px (Agora's test), or when forced with ?phone=1 or Settings > Phone layout. Then it sets
// body.mob (with .port or .land), and css/phone.css does the rest. Patterns borrowed from Agora's phone layer:
// a bottom dock in thumb reach, panels as sheets that swipe down to close, the back button closes the top-most
// thing, two-finger pinch for zoom, small haptic taps, and nothing that needs hover.
const PHONE = (() => {
  const KEY = 'vassalia.phone'; // 'auto' (default), 'on' or 'off'
  const q = new URLSearchParams(location.search).get('phone');
  const $p = s => document.querySelector(s);
  let pref = 'auto';
  try { pref = localStorage.getItem(KEY) || 'auto'; } catch (e) { }
  if (q === '1') pref = 'on'; else if (q === '0') pref = 'off';
  const touch = () => (matchMedia && matchMedia('(pointer: coarse)').matches) || 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const small = () => Math.min(innerWidth, innerHeight) < 600;
  const want = () => pref === 'on' || (pref === 'auto' && touch() && small());
  let on = false;

  function apply() {
    const was = on; on = want();
    const b = document.body, land = innerWidth > innerHeight && innerHeight < 520;
    b.classList.toggle('mob', on);
    b.classList.toggle('land', on && land);
    b.classList.toggle('port', on && !land);
    b.dataset.os = /iPhone|iPad|iPod/.test(navigator.userAgent) ? 'ios' : /Android/.test(navigator.userAgent) ? 'android' : 'other';
    if (on !== was) {
      if (typeof fitDock === 'function') fitDock();
      if (S && typeof renderAll === 'function' && $p('#title').hidden) { try { renderAll(); } catch (e) { } }
    }
    if (typeof resize === 'function' && S) { try { resize(); } catch (e) { } }
  }

  // ---- whose turn it is, inside the turn bar (the top bar has no room for it on a phone) ----
  const tc = $p('.turnctl'), who = document.createElement('div');
  who.className = 'mwho'; who.setAttribute('aria-hidden', 'true');
  if (tc) tc.insertBefore(who, tc.firstChild);
  function whoText() {
    if (!S) { who.innerHTML = ''; return; }
    const f = S.f[S.turn]; if (!f) return;
    const mine = S.turn === S.hi && !S.over;
    who.classList.toggle('mine', mine);
    who.innerHTML = `<i style="background:${f.col};color:${f.col}"></i><span>${S.over ? 'Game over' : mine ? (typeof busy !== 'undefined' && busy ? 'Rolling…' : 'Your turn') : f.human && f.uid ? 'Waiting…' : esc(f.name)}</span>${S.over ? '' : `<small>R${S.round}/${S.maxRounds}</small>`}`;
  }
  const _hdr = renderHeader;
  renderHeader = function () { const r = _hdr.apply(this, arguments); try { whoText(); } catch (e) { } return r; };

  // ---- Find: on a phone the list sits invisibly over a magnifier icon, so a tap opens the native picker ----
  const find = $p('#find');
  if (find) {
    const wrap = document.createElement('span');
    wrap.className = 'mfind'; wrap.innerHTML = uic('search', 22);
    find.parentNode.insertBefore(wrap, find); wrap.appendChild(find);
  }

  // ---- the dock and desktop placement code must not fight over the map controls ----
  const _fit = fitDock;
  fitDock = function () {
    if (on) { const mc = $p('.mapctl'); document.body.classList.remove('dock-nostrip', 'dock-lift'); if (mc) { mc.classList.remove('nofind', 'tight'); mc.style.left = mc.style.transform = mc.style.bottom = ''; } return; }
    return _fit.apply(this, arguments);
  };

  // ---- one sheet at a time: opening a panel puts the territory card away, and picking a territory closes the panel ----
  const scrim = document.createElement('div');
  scrim.className = 'mscrim'; scrim.setAttribute('aria-hidden', 'true');
  document.body.appendChild(scrim);
  scrim.addEventListener('click', () => closeDrawer());
  function closeDrawer() { if (!sideTab) return; sideTab = null; try { localStorage.setItem('anatolia81.drawer', 'null'); } catch (e) { } renderTabs(); }
  function closeCard() { if (!S || S.sel < 0) return; S.sel = -1; renderCard(); LBL.content(); paint(); }
  const _open = openTab;
  openTab = function (k) { const r = _open.apply(this, arguments); if (on && sideTab && S && S.sel >= 0) { S.sel = -1; renderCard(); LBL.content(); paint(); } $p('#drawer').classList.remove('tall'); return r; };
  const _card = renderCard;
  renderCard = function () {
    if (on && S && S.sel >= 0 && sideTab) { sideTab = null; renderTabs(); }
    const r = _card.apply(this, arguments);
    if (on) { const c = $p('#card'); if (c && c.hidden) c.classList.remove('tall'); }
    return r;
  };
  // a phone opens with every panel shut, whatever the desktop remembered
  try { if (want() && sideTab) { sideTab = null; } } catch (e) { }

  // ---- sheets: drag the top edge down to close, tap it to make the sheet taller ----
  function sheet(el, close) {
    let y0 = 0, x0 = 0, dy = 0, drag = false, t0 = 0;
    el.addEventListener('touchstart', e => {
      if (!on || document.body.classList.contains('land') || e.touches.length !== 1) return;
      const r = el.getBoundingClientRect(), t = e.touches[0];
      const nearTop = t.clientY - r.top < 44;
      if (!nearTop && el.scrollTop > 0) return; // scrolling the sheet's own content
      if (e.target.closest('button,select,input,a,[data-act]') && !nearTop) return;
      y0 = t.clientY; x0 = t.clientX; dy = 0; drag = true; t0 = Date.now();
    }, { passive: true });
    el.addEventListener('touchmove', e => {
      if (!drag) return;
      const t = e.touches[0]; dy = t.clientY - y0;
      if (Math.abs(t.clientX - x0) > Math.abs(dy) && Math.abs(dy) < 12) { drag = false; return; }
      if (dy > 0 && el.scrollTop <= 0) { el.classList.add('sheet-drag'); el.style.transform = `translateY(${dy}px)`; if (e.cancelable) e.preventDefault(); }
    }, { passive: false });
    const end = () => {
      if (!drag) return; drag = false;
      el.classList.remove('sheet-drag');
      const fast = dy > 40 && Date.now() - t0 < 300;
      if (dy > 90 || fast) { el.style.transform = `translateY(100%)`; setTimeout(() => { el.style.transform = ''; close(); }, 180); buzz(8); }
      else { el.style.transform = ''; }
    };
    el.addEventListener('touchend', e => {
      // a tap on the handle (no movement) toggles a taller sheet
      if (drag && Math.abs(dy) < 6 && Date.now() - t0 < 300) {
        const r = el.getBoundingClientRect(), t = e.changedTouches[0];
        if (t && t.clientY - r.top < 26 && !e.target.closest('button,select,input,a,[data-act]')) { el.classList.toggle('tall'); buzz(6); }
      }
      end();
    });
    el.addEventListener('touchcancel', () => { drag = false; el.classList.remove('sheet-drag'); el.style.transform = ''; });
  }
  sheet($p('#drawer'), closeDrawer);
  sheet($p('#card'), closeCard);

  // ---- back button (Android) and swipe-back (iPhone): close the top-most thing instead of leaving the game ----
  const openThings = () => [
    ['#confirmErase', () => { $p('#confirmErase').hidden = true; }], ['#confirmNew', () => { $p('#confirmNew').hidden = true; }],
    ['#settings', () => { $p('#settings').hidden = true; }], ['#qsetup', () => { $p('#qsetup').hidden = true; showTitle(); }],
    ['#setup', () => { if (typeof TITLE_PREVIEW !== 'undefined' && TITLE_PREVIEW) { $p('#setup').hidden = true; showTitle(); } }],
    ['#over', () => { $p('#over').hidden = true; }],
  ].filter(([s]) => { const el = $p(s); return el && !el.hidden; });
  const anyOpen = () => openThings().length || (S && S.sel >= 0) || !!sideTab || (typeof quiz !== 'undefined' && quiz);
  let guarded = false;
  function guard() { if (!on || guarded || !anyOpen()) return; try { history.pushState({ vassalia: 1 }, ''); guarded = true; } catch (e) { } }
  addEventListener('popstate', () => {
    if (!guarded) return; guarded = false;
    const o = openThings();
    if (o.length) o[0][1]();
    else if (typeof quiz !== 'undefined' && quiz) closeQuiz();
    else if (S && S.sel >= 0) closeCard();
    else if (sideTab) closeDrawer();
    setTimeout(guard, 0);
  });
  const mo = new MutationObserver(() => setTimeout(guard, 0));
  ['#drawer', '#card', '#settings', '#confirmErase', '#confirmNew', '#qsetup', '#setup', '#over'].forEach(s => { const el = $p(s); if (el) mo.observe(el, { attributes: true, attributeFilter: ['hidden'] }); });

  // ---- pinch to zoom the flat atlas (the 3D board pinches by itself) ----
  const ms = $p('.mapscroll');
  if (ms) {
    let d0 = 0;
    const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    ms.addEventListener('touchstart', e => { if (on && e.touches.length === 2) { d0 = dist(e.touches); try { drag2 = null; } catch (err) { } } }, { passive: true });
    addEventListener('pointercancel', () => { try { drag2 = null; } catch (err) { } });
    ms.addEventListener('touchmove', e => {
      if (!on || e.touches.length !== 2 || !d0 || (typeof V3 !== 'undefined' && V3.on)) return;
      const d = dist(e.touches);
      if (d / d0 > 1.3) { $p('#zIn').click(); d0 = d; buzz(5); } else if (d / d0 < 0.77) { $p('#zOut').click(); d0 = d; buzz(5); }
    }, { passive: true });
    ms.addEventListener('touchend', e => { if (e.touches.length < 2) d0 = 0; });
  }
  // iPhone Safari zooms the whole page on a pinch or a double tap: the board handles its own zoom instead
  document.addEventListener('gesturestart', e => { if (on) e.preventDefault(); });

  // ---- a small tap you can feel on the moments that matter (Android; iPhones have no vibration for web pages) ----
  function buzz(p) { try { if (on && CFG.sound !== false && navigator.vibrate) navigator.vibrate(p); } catch (e) { } }
  if (typeof SFX !== 'undefined' && SFX.play) {
    const _play = SFX.play, H = { battle: 28, victory: [30, 60, 30, 60, 60], defeat: [80], deny: [12, 40, 12], turn: 14, coin: 6, march: 10 };
    SFX.play = function (n) { if (H[n]) buzz(H[n]); return _play.apply(this, arguments); };
  }

  // ---- Settings: a choice of layout, so anyone can switch it on or off ----
  const _set = renderSettings;
  renderSettings = function () {
    const r = _set.apply(this, arguments);
    const box = $p('#settings .box'), play = box && [...box.querySelectorAll('h3')].find(h => /Play/.test(h.textContent));
    if (play) {
      const row = document.createElement('label'); row.className = 'srow';
      row.innerHTML = `<span>Phone layout</span><span class="seg">${[['auto', `Auto (${touch() && small() ? 'on here' : 'off here'})`], ['on', 'On'], ['off', 'Off']].map(([v, l]) => `<button class="chip" data-act="phonelay" data-v="${v}" aria-pressed="${pref === v}">${l}</button>`).join('')}</span>`;
      play.insertAdjacentElement('afterend', row);
    }
    return r;
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act="phonelay"]'); if (!b) return;
    pref = b.dataset.v; try { localStorage.setItem(KEY, pref); } catch (err) { }
    apply(); renderSettings();
  });

  // ---- keep the layout right through rotation and the address bar sliding away ----
  let rt = 0;
  const later = () => { clearTimeout(rt); rt = setTimeout(apply, 120); };
  addEventListener('resize', later);
  addEventListener('orientationchange', later);
  if (window.visualViewport) visualViewport.addEventListener('resize', later);
  document.addEventListener('visibilitychange', () => { if (document.hidden && typeof save === 'function' && S && !S.over && typeof TITLE_PREVIEW !== 'undefined' && !TITLE_PREVIEW) { try { save(); } catch (e) { } } });

  apply(); whoText();
  return { on: () => on, apply, buzz };
})();
