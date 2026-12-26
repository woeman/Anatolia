// Vassalia (formerly Anatolia 81) · enhanced build
// prelude.js: tiny helpers and player settings, loaded before the rules so every later file can use them.
// The rules (engine.js) are the original game's code, unchanged; they call $ and esc from here.
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ?watch=1 is the long Watch mode (js/watch-tv.js), a show that plays itself. While it runs the page keeps its storage in
// memory, so nothing it does can reach your saved games or settings. (?watch=irq, one Easy game, is a different thing.)
const WATCH_TV = /[?&]watch=1(&|$)/.test(location.search);
if (WATCH_TV) try {
  const m = new Map(), shadow = { getItem: k => m.has(String(k)) ? m.get(String(k)) : null, setItem: (k, v) => { m.set(String(k), String(v)); }, removeItem: k => { m.delete(String(k)); }, clear: () => m.clear(), key: i => [...m.keys()][i] ?? null, get length() { return m.size; } };
  Object.defineProperty(window, 'localStorage', { configurable: true, get: () => shadow });
} catch (e) { }

// ---------- settings (stored separately from saves, so original saves still load) ----------
const CFG_KEY = 'anatolia81.settings';  // the storage keys keep the old name so existing saves and settings still load
const CFG_DEFAULT = {
  quality: 'auto',      // auto | low | medium | high
  view: 'immersive',    // immersive | political
  motion: 'system',     // system | reduce | full
  sound: true, volume: 0.6, ambience: false,
  music: true, musicVolume: 0.35, // the recorded soundtrack, with its own volume
  labels: 'auto',       // auto | all | few
  minimap: true, chronicle: true,
  counsel: true, counselOpen: true, counselFlat: false, counselWhy: false, // the strategy panel (js/counsel.js): shown at all, and unfolded on the 3D board and on the flat atlas (where it would cover provinces)
  intro: true,          // show the campaign introduction card
  guide: true,          // open the 3D guided tour on the first campaign in each country (js/guide.js)
};
const CFG = (() => {
  let c = {}; try { c = JSON.parse(localStorage.getItem(CFG_KEY) || '{}') || {}; } catch (e) { c = {}; }
  const o = { ...CFG_DEFAULT };
  for (const k in CFG_DEFAULT) if (typeof c[k] === typeof CFG_DEFAULT[k]) o[k] = c[k];
  return o;
})();
if (WATCH_TV) CFG.sound = CFG.music = CFG.ambience = false; // silent from the first moment
function cfgSave() { try { localStorage.setItem(CFG_KEY, JSON.stringify(CFG)); } catch (e) { } }
const sysReduce = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();
// `reduce` is read by the renderer and the UI; it follows the setting, or the system when set to "system"
let reduce = CFG.motion === 'reduce' || (CFG.motion === 'system' && sysReduce);
function applyMotion() { reduce = CFG.motion === 'reduce' || (CFG.motion === 'system' && sysReduce); document.documentElement.classList.toggle('reduce', reduce); }
// a quality guess for "auto": small or low-power screens get medium, everything else high
function autoQuality() {
  const big = Math.max(screen.width || 0, screen.height || 0) >= 1200, cores = navigator.hardwareConcurrency || 4;
  return big && cores >= 4 ? 'high' : 'medium';
}
const qualityNow = () => CFG.quality === 'auto' ? autoQuality() : CFG.quality;
