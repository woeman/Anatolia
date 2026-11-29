// music.js: the soundtrack. Seven recorded compositions (audio/music/*.mp3), played with crossfades.
//
// How it decides what to play (MUSIC.update runs once a second and after key moments):
//   main menu, campaign setup and introduction -> menu
//   a campaign in progress                     -> peace, rotating three pieces without repeating the last one
//   your house fights (you attack, or are attacked) -> war, held until two full rounds pass without a battle
//   the result screen                          -> victory or defeat, played once
// A cue that is already playing is never restarted, so repeated battles do not restart the war music.
// Only one piece sounds at a time, apart from the 3-second crossfade. Music starts after the first click or key
// press (browser autoplay rules), pauses while the tab is hidden, and has its own volume and mute settings.
//
// Campaign soundtracks: MUSIC_SETS.default is the shared (Anatolian) soundtrack. A campaign can get its own by
// adding MUSIC_SETS.<map id> = { peace: [...], war: [...], ... }; any cue it leaves out uses the default.
const MUSIC_TRACKS = {
  // gain: dB to bring every piece to about -17 LUFS (measured with ffmpeg ebur128), so none is suddenly louder
  'tur-menu': { title: 'Crossroads of Anatolia', src: 'audio/music/tur-menu.mp3', gain: -0.8 },
  'tur-peace': { title: 'Caravan Routes', src: 'audio/music/tur-peace.mp3', gain: -0.8 },
  'tur-peace-02': { title: 'Anatolian Dawn', src: 'audio/music/tur-peace-02.mp3', gain: 0 },
  'tur-peace-03': { title: 'Candlelit Academies', src: 'audio/music/tur-peace-03.mp3', gain: -3.1 },
  'tur-war': { title: 'Imperial Advance', src: 'audio/music/tur-war.mp3', gain: -2.2 },
  'tur-victory': { title: 'The Anatolian Triumph', src: 'audio/music/tur-victory.mp3', gain: -1.1 },
  'tur-defeat': { title: 'The Last Banner', src: 'audio/music/tur-defeat.mp3', gain: 0 },
};
const MUSIC_SETS = {
  default: { menu: ['tur-menu'], peace: ['tur-peace', 'tur-peace-02', 'tur-peace-03'], war: ['tur-war'], victory: ['tur-victory'], defeat: ['tur-defeat'] },
};

const MUSIC = (() => {
  const FADE = 3000, ONCE = { victory: true, defeat: true }, WAR_ROUNDS = 2, MIN_WAR_MS = 40000;
  const bad = new Set(); // tracks that failed to load
  let unlocked = false, cue = null, set = 'default', voices = [], timer = null, lastPeace = null, result = null;
  let warUntil = -1, warSince = 0, game = null;
  const ok = typeof Audio !== 'undefined';

  const tracksFor = (c, s) => ((MUSIC_SETS[s] && MUSIC_SETS[s][c]) || MUSIC_SETS.default[c] || []).filter(id => MUSIC_TRACKS[id] && !bad.has(id));
  const level = v => Math.max(0, Math.min(1, (CFG.music ? CFG.musicVolume : 0) * Math.pow(10, (MUSIC_TRACKS[v.id].gain || 0) / 20) * v.fade));

  function tickFades() {
    const t = performance.now();
    for (const v of voices) { v.fade = Math.max(0, Math.min(1, v.from + (v.to - v.from) * Math.min(1, (t - v.t0) / v.dur))); try { v.el.volume = level(v); } catch (e) { } }
    for (const v of voices.filter(v => v.to === 0 && v.fade === 0)) stopVoice(v);
    if (!voices.some(v => v.fade !== v.to)) { clearInterval(timer); timer = null; }
  }
  const startFades = () => { if (!timer) timer = setInterval(tickFades, 50); };
  function stopVoice(v) { try { v.el.pause(); v.el.removeAttribute('src'); v.el.load(); } catch (e) { } voices = voices.filter(x => x !== v); }
  function fadeTo(v, to, dur = FADE) { v.from = v.fade; v.to = to; v.t0 = performance.now(); v.dur = Math.max(1, dur); startFades(); }

  function pick(c) {
    let list = tracksFor(c, set); if (!list.length && c === 'war') { c = 'peace'; list = tracksFor('peace', set); } // no war music: keep the peace music going
    if (!list.length) return null;
    if (c !== 'peace' || list.length === 1) return list[0];
    const pool = list.filter(id => id !== lastPeace); return pool[Math.floor(Math.random() * pool.length)];
  }
  const history = [];
  function startTrack(id, c) {
    if (c === 'peace') lastPeace = id; history.push(id); if (history.length > 50) history.shift();
    const el = new Audio(); el.preload = 'auto'; el.loop = c !== 'peace' && !ONCE[c];
    const v = { id, cue: c, el, fade: 0, from: 0, to: 1, t0: performance.now(), dur: FADE };
    el.addEventListener('error', () => {
      if (!bad.has(id)) console.warn(`Music file missing or unreadable: ${MUSIC_TRACKS[id].src}; skipping it.`);
      bad.add(id); stopVoice(v); if (cue === c) { const n = pick(c); if (n) startTrack(n, c); }
    });
    el.addEventListener('ended', () => { if (cue === c && c === 'peace' && v.to === 1) { fadeTo(v, 0, 10); const n = pick('peace'); if (n) startTrack(n, 'peace'); } });
    // start the next peace piece a little before this one ends, so the rotation crossfades too
    if (c === 'peace') el.addEventListener('timeupdate', () => { if (cue === 'peace' && v.to === 1 && el.duration && el.duration - el.currentTime < FADE / 1000) { fadeTo(v, 0); const n = pick('peace'); if (n) startTrack(n, 'peace'); } });
    el.src = MUSIC_TRACKS[id].src; el.volume = 0;
    voices.push(v);
    // never more than one piece fading out alongside the new one
    for (const o of voices.slice(0, -2)) stopVoice(o);
    // try straight away: a browser that allows autoplay (or has seen this page before) starts the menu music on the
    // very first screen; one that refuses waits for the first click or key press below
    if (!document.hidden) el.play().then(() => { if (!unlocked) { unlocked = true; hint(); } }).catch(() => { });
    startFades();
  }
  // switch to a cue; a cue already playing is left alone
  function play(c) {
    if (!ok) return;
    if (c === cue) return;
    cue = c;
    for (const v of voices) if (v.to !== 0) fadeTo(v, 0);
    if (!c || !CFG.music) return;
    const id = pick(c); if (id) startTrack(id, c);
  }

  // what should be playing now, from what is on screen and the state of the game
  const shown = sel => { const e = document.querySelector(sel); return e && !e.hidden; };
  function update() {
    if (typeof S !== 'undefined' && S !== game) { game = S; warUntil = -1; result = null; } // a new, loaded or restarted campaign starts at peace
    set = (shown('#title') || shown('#setup')) ? (typeof opt !== 'undefined' && opt.map) || 'default' : (typeof MAPD !== 'undefined' && MAPD ? MAPD.id : 'default');
    if (!MUSIC_SETS[set]) set = 'default';
    let c;
    if (shown('#over')) c = result || 'defeat';
    else if (shown('#title') || shown('#setup') || shown('#intro') || !S) c = 'menu';
    else if (S.over) c = result || cue; // looking at the map after the result: the result piece carries on
    else if (warUntil >= S.round || (cue === 'war' && performance.now() - warSince < MIN_WAR_MS)) c = 'war';
    else c = 'peace';
    play(c);
  }
  // a battle involving the player's house: war music now, and for two full rounds after the last fight
  function combat() {
    if (!S || S.over) return;
    if (cue !== 'war') warSince = performance.now();
    warUntil = S.round + WAR_ROUNDS; update();
  }
  function ended(won) { result = won ? 'victory' : 'defeat'; update(); }
  function setVolume() {
    if (!CFG.music) { play(null); return; }
    for (const v of voices) try { v.el.volume = level(v); } catch (e) { }
    if (!cue || !voices.length) { cue = null; update(); }
  }
  const hint = () => { const h = document.getElementById('musicHint'); if (h) h.hidden = true; };
  const unlock = () => { if (unlocked) return; unlocked = true; hint(); for (const v of voices) v.el.play().catch(() => { }); update(); };
  for (const ev of ['pointerdown', 'pointerup', 'keydown', 'touchend', 'click']) addEventListener(ev, unlock, { capture: true });
  document.addEventListener('visibilitychange', () => { for (const v of voices) { if (document.hidden) v.el.pause(); else if (unlocked) v.el.play().catch(() => { }); } });
  setInterval(update, 1000); setTimeout(update, 0); // first try as soon as the menu is on screen

  const nowPlaying = () => { const v = voices.find(x => x.to === 1); return v ? MUSIC_TRACKS[v.id].title : ''; };
  const debug = () => ({ cue, set, unlocked, warUntil, voices: voices.map(v => ({ id: v.id, cue: v.cue, fade: +v.fade.toFixed(2), to: v.to, vol: +v.el.volume.toFixed(3), paused: v.el.paused, t: +v.el.currentTime.toFixed(1) })), bad: [...bad], history: history.slice() });
  // test hooks (tests/music-tests.js): jump near the end of the current piece, forget how long war has lasted, loop flag
  const cur = () => voices.find(v => v.to === 1);
  const __seekEnd = () => { const v = cur(); if (v && v.el.duration) v.el.currentTime = v.el.duration - 4; };
  const __dur = () => { const v = cur(); return v && v.el.duration || 0; };
  const __ageWar = () => { warSince = -1e9; };
  // the opening film starts the menu piece from its first bar, so the film's cuts land on the music
  const fromTop = () => { const v = cur(); if (v && cue === 'menu') try { v.el.currentTime = 0; } catch (e) { } };
  const __loop = () => { const v = cur(); return v ? v.el.loop : null; };
  return { update, fromTop, combat, ended, setVolume, nowPlaying, debug, ok, __seekEnd, __ageWar, __loop, __dur, available: () => Object.keys(MUSIC_TRACKS).length - bad.size, total: Object.keys(MUSIC_TRACKS).length };
})();
