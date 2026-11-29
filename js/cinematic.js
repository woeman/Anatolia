// cinematic.js: the opening film, played over the title screen before the menu appears.
//
// The film (in assets/video, made by tools/make-intro.py from the game's paintings) is silent; the menu
// music plays with it from the top, so its cuts land on the music. Browsers keep pages silent until the first click,
// so the film waits behind a "click to begin" card on its first frame; that click starts both together.
// Once it plays: any click, Escape, Enter or Space, or the Skip button, ends it. When it ends the picture fades out
// over the title screen underneath.
// Settings > Opening film: first visit only (default), every start, or off; "Watch it now" replays it any time.
// Reduced motion skips the automatic showing (it can still be watched from Settings). If the video can't load or
// play, the film is skipped silently.
const CINE = (() => {
  const SRC = 'assets/video/intro.webm', POSTER = 'assets/video/intro-poster.webp', SEEN = 'vassalia.filmSeen';
  let el = null, vid = null, playing = false, closing = false, ready = null;
  const seen = () => { try { return localStorage.getItem(SEEN) === '1'; } catch (e) { return false; } };
  const markSeen = () => { try { localStorage.setItem(SEEN, '1'); } catch (e) { } };
  const shouldAutoplay = () => CFG.film !== 'off' && !(CFG.film === 'once' && seen()) && !reduce && !navigator.webdriver;

  // decoded by hand: fetch() of a data: URL this large can stall in some browsers
  function blobURL(d) {
    const i = d.indexOf(','), bin = atob(d.slice(i + 1)), u8 = new Uint8Array(bin.length);
    for (let k = 0; k < bin.length; k++) u8[k] = bin.charCodeAt(k);
    return URL.createObjectURL(new Blob([u8], { type: d.slice(5, d.indexOf(';')) }));
  }
  function close() {
    if (!el || closing) return;
    closing = true; playing = false; markSeen();
    el.classList.add('out');
    const done = () => { if (!el) return; try { const u = vid.src; vid.pause(); vid.removeAttribute('src'); vid.load(); if (u.startsWith('blob:')) URL.revokeObjectURL(u); } catch (e) { } el.remove(); el = vid = null; closing = false; };
    setTimeout(done, reduce ? 0 : 1300);
  }
  function begin() {
    if (!el || playing) return;
    playing = true; el.classList.add('playing');
    MUSIC.fromTop();
    ready.then(() => { if (!vid) return; vid.currentTime = 0; return vid.play(); }).catch(close);
  }
  function key(e) {
    if (!el) return;
    if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); playing || e.key === 'Escape' ? close() : begin(); }
    e.stopImmediatePropagation(); // no game shortcuts while the film is up
  }
  function show() {
    if (el) return;
    el = document.createElement('div');
    el.id = 'cine'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Opening film');
    el.innerHTML = `<video muted playsinline preload="auto" poster="${POSTER}" aria-hidden="true"></video>
      <button class="cgate" type="button"><span class="cplay" aria-hidden="true"></span><span>Click to begin</span></button>
      <button class="cskip ghost" type="button">Skip ›</button>`;
    vid = el.querySelector('video');
    // the single-file build carries the film as a data: URL; a blob URL plays and seeks more reliably than that
    ready = new Promise(ok => setTimeout(() => { if (vid) vid.src = SRC.startsWith('data:') ? blobURL(SRC) : SRC; ok(); }, 0));
    vid.addEventListener('ended', close);
    vid.addEventListener('timeupdate', () => { if (playing && vid.duration && vid.currentTime > vid.duration - 0.25) close(); }); // in case 'ended' is missed
    vid.addEventListener('error', close);
    el.addEventListener('click', e => { if (e.target.closest('.cskip')) return close(); playing ? close() : begin(); });
    document.body.appendChild(el);
    el.querySelector('.cgate').focus({ preventScroll: true });
  }
  addEventListener('keydown', key, { capture: true });
  return { show, close, auto: () => { if (shouldAutoplay()) show(); }, get open() { return !!el; } };
})();
