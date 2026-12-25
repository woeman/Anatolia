// Layout audit injected into the page by tests/laptop-layout.js and tests/webkit-layout.js: window.__audit() returns a list of problems.
window.__audit = function (label) {
  const out = [], W = innerWidth, H = innerHeight;
  const vis = e => { if (!e || e.hidden) return false; const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) return false; const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && !e.closest('[hidden]'); };
  const de = document.scrollingElement;
  if (de.scrollWidth > W + 1) out.push(`page h-scroll ${de.scrollWidth}>${W}`);
  if (de.scrollHeight > H + 1) out.push(`page v-scroll ${de.scrollHeight}>${H}`);
  // fixed chrome must be fully on screen
  const chrome = ['.topbar', '.rail', '#drawer', '#card', '#councilStrip', '#events', '#counsel', '#minimap', '.mapctl', '.turnctl', '#endBtn', '#herald', '#toast'];
  const rects = {};
  for (const s of chrome) { const e = document.querySelector(s); if (!vis(e)) continue; const r = e.getBoundingClientRect(); rects[s] = r;
    if (r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1) out.push(`${s} off-screen [${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}]`); }
  const ov = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  const ks = Object.keys(rects).filter(k => k !== '#endBtn' && k !== '#toast' && k !== '#herald');
  for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) { const a = ov(rects[ks[i]], rects[ks[j]]); if (a > 40) out.push(`overlap ${ks[i]} & ${ks[j]} (${Math.round(a)}px²)`); }
  // topbar children overlapping each other
  const tb = document.querySelector('.topbar'); if (vis(tb)) { const kids = [...tb.children].filter(vis).map(e => [e.id || e.className, e.getBoundingClientRect()]);
    for (let i = 0; i < kids.length; i++) for (let j = i + 1; j < kids.length; j++) if (ov(kids[i][1], kids[j][1]) > 4) out.push(`topbar overlap ${kids[i][0]} & ${kids[j][0]}`);
    for (const [n, r] of kids) if (r.bottom > tb.getBoundingClientRect().bottom + 2) out.push(`topbar child wraps/overflows: ${n}`); }
  // open modal boxes: must fit or scroll
  for (const m of document.querySelectorAll('.modal:not([hidden]), .screen:not([hidden])')) { const box = m.querySelector('.box') || m; const r = box.getBoundingClientRect(); const s = getComputedStyle(box);
    if (r.top < -1 || r.bottom > H + 1 || r.left < -1 || r.right > W + 1) { const ps = getComputedStyle(m); if (!(/(auto|scroll)/.test(ps.overflowY) && m.scrollHeight > m.clientHeight)) out.push(`${m.id} box off-screen and parent not scrollable [${Math.round(r.top)}..${Math.round(r.bottom)}]`); }
    if (box.scrollHeight > box.clientHeight + (getComputedStyle(box, '::before').borderImageSource !== 'none' ? 24 : 2) /* the gilded frame stands 20 px proud of the box */ && !/(auto|scroll)/.test(s.overflowY)) out.push(`${m.id} box content clipped (${box.scrollHeight}>${box.clientHeight})`);
  }
  // clipped text in buttons / labels
  for (const e of document.querySelectorAll('button, .opt b, .hud .res, h1, h2, h3, .status span')) { if (!vis(e)) continue; const s = getComputedStyle(e); if (s.overflow === 'visible' && s.textOverflow !== 'ellipsis') continue;
    if (e.scrollWidth > e.clientWidth + 2 && s.textOverflow !== 'ellipsis') out.push(`text clipped: ${(e.id || e.className || e.tagName)} "${e.textContent.trim().slice(0, 30)}"`); }
  // anything visible outside viewport inside a fixed, non-scrolling container
  for (const e of document.querySelectorAll('.drawer:not([hidden]) .page:not([hidden]), #card:not([hidden])')) { if (e.scrollHeight > e.clientHeight + 2) { const s = getComputedStyle(e); if (!/(auto|scroll)/.test(s.overflowY)) out.push(`${e.id || e.dataset.page} content clipped, no scroll`); } }
  return [...new Set(out)];
};
