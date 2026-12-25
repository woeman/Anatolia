// audio.js: every sound is synthesised in the browser with the Web Audio API (no sound files).
// Audio starts only after the first click or key press, follows the mute and volume settings,
// and the optional ambience (wind and distant surf) is off by default.
const SFX = (() => {
  let ac = null, master = null, amb = null, noiseBuf = null;
  const ok = !!(window.AudioContext || window.webkitAudioContext);
  function ctx() {
    if (!ok) return null;
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value = CFG.sound ? CFG.volume : 0; master.connect(ac.destination);
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume().catch(() => { });
    return ac;
  }
  // unlock on the first gesture (browsers block audio before one)
  const unlock = () => { if (CFG.sound) { ctx(); if (CFG.ambience) ambience(true); } };
  addEventListener('pointerdown', unlock, { once: true, capture: true });
  addEventListener('keydown', unlock, { once: true, capture: true });

  const now = () => ac.currentTime;
  function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function tone(f, t, { type = 'sine', a = 0.005, d = 0.3, v = 0.3, to = null, filt = 0 } = {}) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + a + d);
    let n = o; if (filt) { const bq = ac.createBiquadFilter(); bq.type = 'lowpass'; bq.frequency.value = filt; o.connect(bq); n = bq; }
    n.connect(g); g.connect(master); env(g, t, a, v, d); o.start(t); o.stop(t + a + d + 0.05);
  }
  function noise(t, { d = 0.1, v = 0.3, f = 2000, q = 1, type = 'bandpass', a = 0.002 } = {}) {
    const s = ac.createBufferSource(), bq = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; s.loop = true; bq.type = type; bq.frequency.value = f; bq.Q.value = q;
    s.connect(bq); bq.connect(g); g.connect(master); env(g, t, a, v, d); s.start(t, Math.random()); s.stop(t + a + d + 0.05);
  }
  const bell = (f, t, v = 0.18, d = 1.4) => { tone(f, t, { d, v, a: 0.003 }); tone(f * 2.76, t, { d: d * 0.5, v: v * 0.35, a: 0.003 }); tone(f * 5.4, t, { d: d * 0.25, v: v * 0.12, a: 0.002 }); };
  const CUES = {
    click: t => noise(t, { d: 0.03, v: 0.12, f: 3200, q: 2 }),
    dice: t => { for (let i = 0; i < 7; i++) { const tt = t + i * 0.055 + Math.random() * 0.02; noise(tt, { d: 0.035, v: 0.22 - i * 0.02, f: 1800 + Math.random() * 1600, q: 4 }); tone(180 + Math.random() * 120, tt, { type: 'triangle', d: 0.04, v: 0.05 }); } },
    coin: t => { bell(1318, t, 0.12, 0.5); bell(1760, t + 0.07, 0.1, 0.6); },
    settle: t => { tone(196, t, { type: 'triangle', d: 0.35, v: 0.18, filt: 1200 }); bell(784, t + 0.06, 0.08, 0.7); },
    build: t => { for (let i = 0; i < 3; i++) { noise(t + i * 0.12, { d: 0.05, v: 0.25, f: 900, q: 3 }); tone(140, t + i * 0.12, { type: 'square', d: 0.06, v: 0.05, filt: 600 }); } },
    recruit: t => { tone(147, t, { type: 'sawtooth', d: 0.18, v: 0.08, filt: 900 }); tone(220, t + 0.16, { type: 'sawtooth', d: 0.28, v: 0.08, filt: 1100 }); },
    march: t => { for (let i = 0; i < 4; i++) noise(t + i * 0.13, { d: 0.06, v: 0.16, f: 300, q: 1, type: 'lowpass' }); },
    battle: t => { for (let i = 0; i < 5; i++) { const tt = t + i * 0.07 + Math.random() * 0.03; noise(tt, { d: 0.08, v: 0.25, f: 2600 + Math.random() * 2000, q: 6 }); } tone(70, t, { d: 0.5, v: 0.4, to: 45 }); },
    conquer: t => { tone(65, t, { d: 0.6, v: 0.5, to: 40 }); [262, 330, 392, 523].forEach((f, i) => tone(f, t + 0.12 + i * 0.09, { type: 'sawtooth', d: 0.35, v: 0.07, filt: 1600 })); },
    lose: t => { tone(110, t, { type: 'sawtooth', d: 0.5, v: 0.1, to: 70, filt: 700 }); tone(70, t, { d: 0.6, v: 0.35, to: 45 }); },
    revolt: t => { noise(t, { d: 0.6, v: 0.2, f: 500, q: 0.7 }); tone(98, t, { type: 'sawtooth', d: 0.5, v: 0.06, to: 82, filt: 500 }); },
    research: t => { [523, 659, 784, 1047].forEach((f, i) => bell(f, t + i * 0.11, 0.09, 1.1)); },
    appoint: t => { bell(392, t, 0.12, 1.2); bell(587, t + 0.18, 0.1, 1.3); },
    trade: t => { bell(988, t, 0.09, 0.4); bell(1175, t + 0.08, 0.09, 0.4); bell(1480, t + 0.16, 0.08, 0.5); },
    pact: t => { [294, 370, 440].forEach((f, i) => tone(f, t + i * 0.02, { type: 'triangle', d: 1.0, v: 0.07, filt: 1800 })); },
    deny: t => { tone(220, t, { type: 'triangle', d: 0.12, v: 0.12 }); tone(185, t + 0.1, { type: 'triangle', d: 0.18, v: 0.1 }); },
    // an easy game's last rounds (js/easy-fx.js): the crown is raised, and the last round begins
    crown: t => { tone(65, t, { d: 1.6, v: 0.45, to: 48 }); [392, 523, 659, 784, 1047].forEach((f, i) => { tone(f, t + 0.25 + i * 0.1, { type: 'sawtooth', d: 0.8, v: 0.055, filt: 2400 }); bell(f * 2, t + 0.25 + i * 0.1, 0.05, 1.6); }); },
    last: t => { for (let i = 0; i < 4; i++) { tone(62, t + i * 0.42, { d: 0.4, v: 0.5, to: 44 }); noise(t + i * 0.42, { d: 0.09, v: 0.12, f: 240, q: 1, type: 'lowpass' }); } [196, 247, 294].forEach(f => tone(f, t + 1.26, { type: 'sawtooth', d: 1.1, v: 0.06, filt: 1400 })); },
    turn: t => { bell(523, t, 0.1, 0.9); },
    victory: t => { [262, 330, 392, 523, 659, 784].forEach((f, i) => { tone(f, t + i * 0.12, { type: 'sawtooth', d: 0.9, v: 0.06, filt: 2200 }); bell(f * 2, t + i * 0.12, 0.05, 1.2); }); tone(65, t, { d: 1.5, v: 0.4 }); },
    defeat: t => { [220, 196, 175, 147].forEach((f, i) => tone(f, t + i * 0.3, { type: 'sawtooth', d: 0.8, v: 0.07, filt: 900 })); },
    quizright: t => { bell(880, t, 0.1, 0.6); bell(1320, t + 0.09, 0.09, 0.7); },
    quizwrong: t => { tone(196, t, { type: 'triangle', d: 0.25, v: 0.1 }); },
  };
  let last = {};
  function play(name) {
    if (!CFG.sound || !ok) return;
    const c = ctx(); if (!c || !CUES[name]) return;
    const t = now(); if (last[name] && t - last[name] < 0.06) return; last[name] = t; // no machine-gunning
    try { CUES[name](t + 0.01); } catch (e) { }
  }
  // ambience: soft filtered noise for wind and surf, swelling slowly
  function ambience(on) {
    if (!ok) return;
    if (on && CFG.sound) {
      const c = ctx(); if (!c || amb) return;
      const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
      const g = ac.createGain(); g.gain.value = 0.0;
      const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 0.025; lfo.connect(lg); lg.connect(g.gain);
      s.connect(lp); lp.connect(g); g.connect(master); s.start(); lfo.start();
      g.gain.linearRampToValueAtTime(0.05, now() + 3);
      amb = { s, g, lfo };
    } else if (amb) { const a = amb; amb = null; try { a.g.gain.linearRampToValueAtTime(0, now() + 0.6); setTimeout(() => { a.s.stop(); a.lfo.stop(); }, 700); } catch (e) { } }
  }
  function setVolume() { if (master) master.gain.setTargetAtTime(CFG.sound ? CFG.volume : 0, now(), 0.05); if (!CFG.sound) ambience(false); else if (CFG.ambience && ac) ambience(true); }
  return { play, ambience, setVolume, ok };
})();
