// flourish.js: gold dust, lantern light and the odd glint of a jewel. Decoration only: nothing here takes a click or touches the
// game, and nothing runs with reduced motion or while the page is hidden.
const FLOURISH = (() => {
  const cv = document.createElement('canvas'); cv.id = 'flourish'; cv.setAttribute('aria-hidden', 'true');
  const cx = cv.getContext('2d'), DUST = 46; let motes = [], last = 0, nextGlint = 0;
  // the open dialog or the main menu, if there is one; the friends' handover doors keep their own scene
  const hall = () => [...document.querySelectorAll('.modal:not([hidden]):not(.handover)')].pop() || document.querySelector('#title:not([hidden])');
  const sprite = (r, stops) => { const c = document.createElement('canvas'); c.width = c.height = r * 2; const g = c.getContext('2d'), q = g.createRadialGradient(r, r, 0, r, r, r); stops.forEach(([o, k]) => q.addColorStop(o, k)); g.fillStyle = q; g.fillRect(0, 0, r * 2, r * 2); return c; };
  const MOTE = sprite(16, [[0, 'rgba(255,248,214,1)'], [.18, 'rgba(255,214,120,.85)'], [.5, 'rgba(255,180,70,.16)'], [1, 'rgba(255,170,60,0)']]);
  const LIGHT = sprite(128, [[0, 'rgba(255,190,96,.6)'], [.3, 'rgba(255,160,64,.26)'], [1, 'rgba(255,140,40,0)']]);
  const mote = any => ({ x: Math.random() * innerWidth, y: any ? Math.random() * innerHeight : innerHeight + 12, r: 1.5 + Math.random() * 4.5, v: 7 + Math.random() * 17, p: Math.random() * 6.3, w: .4 + Math.random() });
  function draw(t, dt, lamps) {
    if (cv.width !== innerWidth || cv.height !== innerHeight) { cv.width = innerWidth; cv.height = innerHeight; }
    cx.clearRect(0, 0, cv.width, cv.height); cx.globalCompositeOperation = 'lighter';
    // the lanterns (the menu covers one of its two), whose flames sit 148 px in and 108 px down (see the hall in regalia.css)
    (lamps === 1 ? [innerWidth - 148] : [148, innerWidth - 148]).forEach((x, i) => { const f = .72 + .16 * Math.sin(t * 2.3 + i * 2) + .12 * Math.sin(t * 7.1 + i * 5) * Math.sin(t * 1.3), r = 130 * (.92 + f * .1); cx.globalAlpha = f; cx.drawImage(LIGHT, x - r, 108 - r, r * 2, r * 2); });
    motes.forEach((m, i) => { m.y -= m.v * dt; m.x += Math.sin(t * m.w + m.p) * 9 * dt; if (m.y < -12) motes[i] = mote(); cx.globalAlpha = (.3 + .7 * Math.abs(Math.sin(t * m.w * 1.4 + m.p))) * .8; cx.drawImage(MOTE, m.x - m.r * 2, m.y - m.r * 2, m.r * 4, m.r * 4); });
  }
  // jewels that can catch the light: the frame's own around a dialog, or the metalwork around the board
  function spots(h) {
    if (h) { const b = h.querySelector('.box, .tcontent'); if (!b) return []; const r = b.getBoundingClientRect(), l = r.left - 13, t = r.top - 13, R = r.right + 13, B = r.bottom + 13, mx = (l + R) / 2; return [[l + 18, t + 18], [R - 18, t + 18], [l + 18, B - 18], [R - 18, B - 18], [mx, r.top - 2 - 38], [mx - 38, r.top - 2], [mx + 38, r.top - 2], [58, 10], [innerWidth - 58, 10]]; }
    return [...document.querySelectorAll('.endturn, .cm .medal, .council-strip, .turnctl, .mapctl, .brandemb, .inspector .plate')].map(e => { const r = e.getBoundingClientRect(); return r.width ? [r.left + r.width / 2, r.top - (/council-strip|turnctl|mapctl/.test(e.className) ? 16 : 0)] : null; }).filter(Boolean);
  }
  function glint(h) {
    const on = spots(h).filter(([x, y]) => x > 0 && y > 0 && x < innerWidth && y < innerHeight); if (!on.length) return;
    const [x, y] = on[Math.floor(Math.random() * on.length)], g = document.createElement('i'); g.className = 'glint'; g.setAttribute('aria-hidden', 'true'); g.style.left = x + 'px'; g.style.top = y + 'px'; if (h) g.style.zIndex = 21;
    g.addEventListener('animationend', () => g.remove()); document.body.appendChild(g);
  }
  function tick(ms) {
    requestAnimationFrame(tick); if (ms - last < 33) return; // 30 frames a second is plenty for dust
    const dt = Math.min(.1, (ms - last) / 1000); last = ms;
    if (reduce) { cv.hidden = true; return; }
    const h = hall(); cv.hidden = !h;
    if (h) { if (!motes.length) motes = Array.from({ length: DUST }, () => mote(true)); draw(ms / 1000, dt, h.id === 'title' ? 1 : 2); }
    if (ms > nextGlint) { nextGlint = ms + (h ? 700 : 2200) + Math.random() * 900; glint(h); }
  }
  document.body.appendChild(cv); requestAnimationFrame(tick);
  return { glint };
})();
