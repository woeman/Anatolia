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
// Campaign soundtracks: every campaign has its own set in MUSIC_SETS.<map id>. MUSIC_SETS.default is the Turkey
// (Anatolian) set, used for Turkey and for any cue a campaign leaves out or whose files fail to load.
const MUSIC_TRACKS = {
  // gain: dB to bring every piece to about -17 LUFS (measured with ffmpeg ebur128), so none is suddenly louder
  'tur-menu': { title: 'Crossroads of Anatolia', src: 'audio/music/tur-menu.mp3', gain: -0.8 },
  'tur-peace': { title: 'Caravan Routes', src: 'audio/music/tur-peace.mp3', gain: -0.8 },
  'tur-peace-02': { title: 'Anatolian Dawn', src: 'audio/music/tur-peace-02.mp3', gain: 0 },
  'tur-peace-03': { title: 'Candlelit Academies', src: 'audio/music/tur-peace-03.mp3', gain: -3.1 },
  'tur-war': { title: 'Imperial Advance', src: 'audio/music/tur-war.mp3', gain: -2.2 },
  'tur-victory': { title: 'The Anatolian Triumph', src: 'audio/music/tur-victory.mp3', gain: -1.1 },
  'tur-defeat': { title: 'The Last Banner', src: 'audio/music/tur-defeat.mp3', gain: 0 },
  // campaign soundtracks (audio/campaign-music.json; imported with tools/import-music.py, which prints these gains)
  'irq-menu': { title: "Between the Two Rivers", src: 'audio/music/irq-menu.mp3', gain: -0.3 },
  'irq-peace': { title: "Gardens of Babylon", src: 'audio/music/irq-peace.mp3', gain: -0.4 },
  'irq-peace-02': { title: "House of Wisdom", src: 'audio/music/irq-peace-02.mp3', gain: -0.1 },
  'irq-peace-03': { title: "Reeds of the Marshes", src: 'audio/music/irq-peace-03.mp3', gain: -0.6 },
  'irq-war': { title: "Gates of Ishtar", src: 'audio/music/irq-war.mp3', gain: -1.1 },
  'irq-victory': { title: "The Rivers Crowned", src: 'audio/music/irq-victory.mp3', gain: -0.7 },
  'irq-defeat': { title: "Ashes of Uruk", src: 'audio/music/irq-defeat.mp3', gain: -0.5 },
  'chn-menu': { title: "Gates of the Middle Kingdom", src: 'audio/music/chn-menu.mp3', gain: -0.7 },
  'chn-peace': { title: "Lanterns on the Silk Road", src: 'audio/music/chn-peace.mp3', gain: -0.7 },
  'chn-peace-02': { title: "Mist Over the Li River", src: 'audio/music/chn-peace-02.mp3', gain: -0.1 },
  'chn-peace-03': { title: "Scholars of the Imperial Academy", src: 'audio/music/chn-peace-03.mp3', gain: 0 },
  'chn-war': { title: "Thunder on the Great Wall", src: 'audio/music/chn-war.mp3', gain: 0 },
  'chn-victory': { title: "Mandate of Heaven", src: 'audio/music/chn-victory.mp3', gain: 0 },
  'chn-defeat': { title: "The Fallen Dynasty", src: 'audio/music/chn-defeat.mp3', gain: 0 },
  'usa-menu': { title: "Fifty Stars Rising", src: 'audio/music/usa-menu.mp3', gain: 0 },
  'usa-peace': { title: "Prairie Morning", src: 'audio/music/usa-peace.mp3', gain: 0 },
  'usa-peace-02': { title: "Appalachian Hearth", src: 'audio/music/usa-peace-02.mp3', gain: 0 },
  'usa-peace-03': { title: "Halls of the Republic", src: 'audio/music/usa-peace-03.mp3', gain: 0 },
  'usa-war': { title: "Fife and Drum of the Union", src: 'audio/music/usa-war.mp3', gain: 0 },
  'usa-victory': { title: "From Sea to Shining Sea", src: 'audio/music/usa-victory.mp3', gain: 0 },
  'usa-defeat': { title: "Taps at Sundown", src: 'audio/music/usa-defeat.mp3', gain: 0 },
  'jpn-menu': { title: "Land of the Rising Sun", src: 'audio/music/jpn-menu.mp3', gain: 0 },
  'jpn-peace': { title: "Cherry Blossom Road", src: 'audio/music/jpn-peace.mp3', gain: 0 },
  'jpn-peace-02': { title: "Temple Garden Rain", src: 'audio/music/jpn-peace-02.mp3', gain: 0 },
  'jpn-peace-03': { title: "Temple Garden Rain II", src: 'audio/music/jpn-peace-03.mp3', gain: 0 },
  'jpn-war': { title: "Taiko of the Daimyo", src: 'audio/music/jpn-war.mp3', gain: 0 },
  'jpn-victory': { title: "The Shogun Ascendant", src: 'audio/music/jpn-victory.mp3', gain: 0 },
  'jpn-defeat': { title: "Falling Petals", src: 'audio/music/jpn-defeat.mp3', gain: 0 },
  'irl-menu': { title: "The Emerald Crossroads", src: 'audio/music/irl-menu.mp3', gain: 0 },
  'irl-peace': { title: "Morning on the Shannon", src: 'audio/music/irl-peace.mp3', gain: 0 },
  'irl-peace-02': { title: "Hearth and Harp", src: 'audio/music/irl-peace-02.mp3', gain: 0 },
  'irl-peace-03': { title: "Fair Day in Galway", src: 'audio/music/irl-peace-03.mp3', gain: 0 },
  'irl-war': { title: "Rising of the Clans", src: 'audio/music/irl-war.mp3', gain: 0 },
  'irl-victory': { title: "The High King's Return", src: 'audio/music/irl-victory.mp3', gain: 0 },
  'irl-defeat': { title: "Lament for the Lost", src: 'audio/music/irl-defeat.mp3', gain: 0 },
  'gbr-menu': { title: "Albion's Crown", src: 'audio/music/gbr-menu.mp3', gain: 0 },
  'gbr-peace': { title: "Green and Pleasant Fields", src: 'audio/music/gbr-peace.mp3', gain: 0 },
  'gbr-peace-02': { title: "Highland Mist", src: 'audio/music/gbr-peace-02.mp3', gain: 0 },
  'gbr-peace-03': { title: "Colleges of Oxford", src: 'audio/music/gbr-peace-03.mp3', gain: 0 },
  'gbr-war': { title: "Redcoats and Pipes", src: 'audio/music/gbr-war.mp3', gain: 0 },
  'gbr-victory': { title: "Rule of the Isles", src: 'audio/music/gbr-victory.mp3', gain: 0 },
  'gbr-defeat': { title: "Last Post at Dusk", src: 'audio/music/gbr-defeat.mp3', gain: 0 },
  'pak-menu': { title: "Gateway of the Indus", src: 'audio/music/pak-menu.mp3', gain: 0 },
  'pak-peace': { title: "Gardens of Lahore", src: 'audio/music/pak-peace.mp3', gain: 0 },
  'pak-peace-02': { title: "Karakoram Dawn", src: 'audio/music/pak-peace-02.mp3', gain: 0 },
  'pak-peace-03': { title: "Shrine of the Sufi Poets", src: 'audio/music/pak-peace-03.mp3', gain: 0 },
  'pak-war': { title: "Drums of the Khyber", src: 'audio/music/pak-war.mp3', gain: 0 },
  'pak-victory': { title: "Crescent Triumphant", src: 'audio/music/pak-victory.mp3', gain: 0 },
  'pak-defeat': { title: "Lament of the Five Rivers", src: 'audio/music/pak-defeat.mp3', gain: 0 },
};
const MUSIC_SETS = {
  default: { menu: ['tur-menu'], peace: ['tur-peace', 'tur-peace-02', 'tur-peace-03'], war: ['tur-war'], victory: ['tur-victory'], defeat: ['tur-defeat'] },
  irq: { menu: ['irq-menu'], peace: ['irq-peace', 'irq-peace-02', 'irq-peace-03'], war: ['irq-war'], victory: ['irq-victory'], defeat: ['irq-defeat'] },
  chn: { menu: ['chn-menu'], peace: ['chn-peace', 'chn-peace-02', 'chn-peace-03'], war: ['chn-war'], victory: ['chn-victory'], defeat: ['chn-defeat'] },
  usa: { menu: ['usa-menu'], peace: ['usa-peace', 'usa-peace-02', 'usa-peace-03'], war: ['usa-war'], victory: ['usa-victory'], defeat: ['usa-defeat'] },
  jpn: { menu: ['jpn-menu'], peace: ['jpn-peace', 'jpn-peace-02', 'jpn-peace-03'], war: ['jpn-war'], victory: ['jpn-victory'], defeat: ['jpn-defeat'] },
  irl: { menu: ['irl-menu'], peace: ['irl-peace', 'irl-peace-02', 'irl-peace-03'], war: ['irl-war'], victory: ['irl-victory'], defeat: ['irl-defeat'] },
  gbr: { menu: ['gbr-menu'], peace: ['gbr-peace', 'gbr-peace-02', 'gbr-peace-03'], war: ['gbr-war'], victory: ['gbr-victory'], defeat: ['gbr-defeat'] },
  pak: { menu: ['pak-menu'], peace: ['pak-peace', 'pak-peace-02', 'pak-peace-03'], war: ['pak-war'], victory: ['pak-victory'], defeat: ['pak-defeat'] },
};

const MUSIC = (() => {
  const FADE = 3000, ONCE = { victory: true, defeat: true }, WAR_ROUNDS = 2, MIN_WAR_MS = 40000;
  const bad = new Set(); // tracks that failed to load
  let unlocked = false, cue = null, set = 'default', voices = [], timer = null, lastPeace = null, result = null;
  let warUntil = -1, warSince = 0, game = null;
  const ok = typeof Audio !== 'undefined';

  const usable = l => (l || []).filter(id => MUSIC_TRACKS[id] && !bad.has(id));
  // a campaign's own pieces for a cue; if it has none (or none of its files load), the shared soundtrack's
  const tracksFor = (c, s) => { const own = usable(MUSIC_SETS[s] && MUSIC_SETS[s][c]); return own.length ? own : usable(MUSIC_SETS.default[c]); };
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
    if (unlocked && !document.hidden) el.play().catch(() => { });
    startFades();
  }
  // switch to a cue; a cue already playing is left alone
  function play(c) {
    if (!ok) return;
    // the same cue carries on, unless the campaign changed under it (choosing another campaign at setup
    // crossfades to that campaign's menu theme); a piece that belongs to the new campaign is never restarted
    const v = voices.find(x => x.to === 1);
    if (c === cue && !(c && v && v.cue === c && !tracksFor(c, set).includes(v.id))) return;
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
  const unlock = () => { if (unlocked) return; unlocked = true; for (const v of voices) v.el.play().catch(() => { }); update(); };
  addEventListener('pointerdown', unlock, { capture: true });
  addEventListener('keydown', unlock, { capture: true });
  document.addEventListener('visibilitychange', () => { for (const v of voices) { if (document.hidden) v.el.pause(); else if (unlocked) v.el.play().catch(() => { }); } });
  setInterval(update, 1000);

  const nowPlaying = () => { const v = voices.find(x => x.to === 1); return v ? MUSIC_TRACKS[v.id].title : ''; };
  const debug = () => ({ cue, set, unlocked, warUntil, voices: voices.map(v => ({ id: v.id, cue: v.cue, fade: +v.fade.toFixed(2), to: v.to, vol: +v.el.volume.toFixed(3), paused: v.el.paused, t: +v.el.currentTime.toFixed(1) })), bad: [...bad], history: history.slice() });
  // test hooks (tests/music-tests.js): jump near the end of the current piece, forget how long war has lasted, loop flag
  const cur = () => voices.find(v => v.to === 1);
  const __seekEnd = () => { const v = cur(); if (v && v.el.duration) v.el.currentTime = v.el.duration - 4; };
  const __dur = () => { const v = cur(); return v && v.el.duration || 0; };
  const __ageWar = () => { warSince = -1e9; };
  const __loop = () => { const v = cur(); return v ? v.el.loop : null; };
  return { update, combat, ended, setVolume, nowPlaying, debug, ok, __seekEnd, __ageWar, __loop, __dur, available: () => Object.keys(MUSIC_TRACKS).length - bad.size, total: Object.keys(MUSIC_TRACKS).length };
})();
