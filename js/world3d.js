// world3d.js: the living tabletop world (Three.js r147, local copy in js/vendor).
// Each territory is still traced from the game's own grid into a bevelled tile, so boundaries,
// adjacency and picking are exactly the original's. What changes is how the tiles are dressed:
// natural painted ground, seeded mountains, forests, fields and towns, faction colour carried by
// border ribbons, flags and shields, and a coloured political view one click away.
// The flat map in ui.js stays as the low-power fallback; ui.js calls V3.sync() instead of painting when 3D is on.
const V3 = (() => {
  const ok = (() => { try { const c = document.createElement('canvas'); return !!(window.THREE && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { return false; } })();
  const noop = () => { };
  const st = { on: false, ok, built: null, view: CFG.view };
  if (!ok) { Object.assign(st, { sync: noop, resize: noop, zoomBy: noop, turn: noop, reset: noop, enable: noop, retext: noop, focus: noop, rebuild: noop, setView: noop, setQuality: noop, pan: noop, footprint: () => null, zoomFactor: () => 1, project: () => null, burst: noop }); return st; }
  const T = THREE, LIFT_SEL = 0.55, LIFT_HOV = 0.22;
  // quality presets: pixel ratio cap, shadow map, ground texture resolution (px per grid cell), scenery density
  const QUAL = {
    low: { dpr: 1, shadow: 0, tex: 4, deco: 0.35, ships: 0, smoke: 0, gap: 33, lens: 0 },
    medium: { dpr: 1.5, shadow: 2048, tex: 6, deco: 0.7, ships: 4, smoke: 1, gap: 22, lens: 1, msaa: 2 },
    high: { dpr: 1.75, shadow: 4096, tex: 10, deco: 1, ships: 7, smoke: 1, gap: 14, lens: 1, msaa: 4 },
  };
  let Q = QUAL[qualityNow()] || QUAL.medium;
  let renderer, scene, camera, controls, el, sun, hemi, fill, waterMat, root, linkG, home = null, ms = 1, landA = 100, top0 = 1.42;
  let tiles = [], fx = [], ships = [], smoke = [], lastFlash = null, down = null, hovered = -1, frameT = 0, info = [], TH = THEMES.tur;
  let skyEnv = null, terrainTex = null, groundKey = '', foreignMesh = null, fkeep = null, focusAnim = null, camSig = '', needLabels = true, hoverRaf = 0, lastMove = null;
  const C = h => new T.Color(h), lin = h => new T.Color(h).convertSRGBToLinear();
  const tex = {}, geo = {};
  const FX = BOARDFX; // the sea, the weather, the flags and the capitals' arms (js/boardfx.js)
  const LK = LOOK3D; // the sky's light, the lens, trees and mountains, the clouds (js/look3d.js)
  let lens = null, lensOn = false, bank = null;
  let flags = null, flagOf = {}, flagDirty = true, gusts = null, flock = null;

  // ---------- small seeded noise (shared by the ground painter and the scenery placer) ----------
  function h2(x, y, s) { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
  function vn(x, y, s) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); const a = h2(xi, yi, s), b = h2(xi + 1, yi, s), c = h2(xi, yi + 1, s), d = h2(xi + 1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  function fbm(x, y, s, o = 3) { let t = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < o; i++) { t += vn(x * f, y * f, s + i * 31) * a; n += a; a *= 0.5; f *= 2.03; } return t / n; }
  const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const rng = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

  // ---------- tracing: grid region -> smooth closed loops (outer loops and holes); unchanged from the original ----------
  function traceLoops(inside) {
    const VW = W + 1, out = new Map(), edges = [];
    const add = (x0, y0, x1, y1) => { const k = y0 * VW + x0, e = edges.length; edges.push([x0, y0, x1, y1, 0]); (out.get(k) || out.set(k, []).get(k)).push(e); };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!inside(x, y)) continue;
      if (y === 0 || !inside(x, y - 1)) add(x + 1, y, x, y);
      if (y === H - 1 || !inside(x, y + 1)) add(x, y + 1, x + 1, y + 1);
      if (x === 0 || !inside(x - 1, y)) add(x, y, x, y + 1);
      if (x === W - 1 || !inside(x + 1, y)) add(x + 1, y + 1, x + 1, y);
    }
    const loops = [];
    for (let s = 0; s < edges.length; s++) {
      if (edges[s][4]) continue;
      const pts = []; let e = s;
      while (!edges[e][4]) {
        const E = edges[e]; E[4] = 1; pts.push([(E[0] + E[2]) / 2, (E[1] + E[3]) / 2]);
        const dx = E[2] - E[0], dy = E[3] - E[1], cand = out.get(E[3] * VW + E[2]) || [];
        if (!cand.length) break;
        e = cand.length === 1 ? cand[0] : cand.find(n => { const F = edges[n]; return dx * (F[3] - F[1]) - dy * (F[2] - F[0]) < 0; }) ?? cand[0];
      }
      if (pts.length > 2) loops.push(smooth(dedupe(pts)));
    }
    return loops;
  }
  function dedupe(p) {
    const o = [];
    for (let i = 0; i < p.length; i++) { const a = p[(i - 1 + p.length) % p.length], b = p[i], c = p[(i + 1) % p.length]; if (Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) > 1e-6) o.push(b); }
    return o.length > 2 ? o : p;
  }
  function smooth(p) { const o = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } return o; }
  const area = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
  function inPoly(pt, p) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a[1] > pt[1]) !== (b[1] > pt[1]) && pt[0] < (b[0] - a[0]) * (pt[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  function shapes(loops) {
    const outer = loops.filter(l => area(l) < 0), holes = loops.filter(l => area(l) >= 0);
    const v2 = l => l.map(([x, y]) => new T.Vector2(x, -y));
    const sh = outer.map(l => { const s = new T.Shape(v2(l)); s._src = l; return s; });
    for (const h of holes) { const o = sh.find(s => inPoly(h[0], s._src)) || sh[0]; if (o) o.holes.push(new T.Path(v2(h))); }
    return sh;
  }
  function slab(loops, height, inset, bevel = 0.24) {
    const g = new T.ExtrudeGeometry(shapes(loops), { depth: height + 0.6, bevelEnabled: true, bevelThickness: 0.2, bevelSize: bevel, bevelOffset: -(bevel + inset), bevelSegments: 2, curveSegments: 1 });
    g.rotateX(-Math.PI / 2); g.translate(0, -0.6, 0); g.computeVertexNormals();
    return g;
  }
  // a flat strip running just inside a territory's outline: carries the owner's colour
  function ribbon(loops, v, y, d0, d1) {
    const pos = [], edge = [];
    const own = (x, z) => { const cx = Math.floor(x), cy = Math.floor(z); return cx >= 0 && cy >= 0 && cx < W && cy < H && G[cy * W + cx] === v; };
    for (const L of loops) {
      const n = L.length, N = [];
      for (let i = 0; i < n; i++) {
        const a = L[(i - 1 + n) % n], b = L[i], c = L[(i + 1) % n];
        let e1x = b[0] - a[0], e1y = b[1] - a[1], e2x = c[0] - b[0], e2y = c[1] - b[1];
        const l1 = Math.hypot(e1x, e1y) || 1, l2 = Math.hypot(e2x, e2y) || 1; e1x /= l1; e1y /= l1; e2x /= l2; e2y /= l2;
        let nx = -(e1y + e2y), ny = e1x + e2x; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
        const cosh = Math.max(0.45, nx * -e1y + ny * e1x); N.push([nx / cosh, ny / cosh]);
      }
      // which side is inside this territory? vote along the loop
      let vote = 0; for (let i = 0; i < n; i += Math.max(1, n >> 4)) { const b = L[i]; vote += own(b[0] + N[i][0] * 0.6, b[1] + N[i][1] * 0.6) ? 1 : -1; }
      const sg = vote >= 0 ? 1 : -1;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, a = L[i], b = L[j], na = N[i], nb = N[j];
        const a0 = [a[0] + na[0] * d0 * sg, a[1] + na[1] * d0 * sg], a1 = [a[0] + na[0] * d1 * sg, a[1] + na[1] * d1 * sg];
        const b0 = [b[0] + nb[0] * d0 * sg, b[1] + nb[1] * d0 * sg], b1 = [b[0] + nb[0] * d1 * sg, b[1] + nb[1] * d1 * sg];
        pos.push(a0[0], y, a0[1], b0[0], y, b0[1], b1[0], y, b1[1], a0[0], y, a0[1], b1[0], y, b1[1], a1[0], y, a1[1]); edge.push(0, 0, 1, 0, 1, 1);
      }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('edge', new T.Float32BufferAttribute(edge, 1)); return g;
  }

  // ---------- textures drawn in code ----------
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; }
  const DISP = '"Cinzel", Georgia, serif', SANS = '"Alegreya Sans", "Segoe UI", sans-serif';
  const PIPS = n => 6 - Math.abs(7 - n);
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function tokenTex(n) {
    return tex['tok' + n] || (tex['tok' + n] = canvasTex(128, 128, (g) => {
      const gr = g.createRadialGradient(56, 50, 10, 64, 64, 64); gr.addColorStop(0, '#fbf1da'); gr.addColorStop(1, '#e2cfa3');
      g.fillStyle = gr; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill();
      g.strokeStyle = '#9c7a3c'; g.lineWidth = 5; g.beginPath(); g.arc(64, 64, 57, 0, 7); g.stroke();
      g.strokeStyle = 'rgba(122,90,40,.45)'; g.lineWidth = 1.5; g.beginPath(); g.arc(64, 64, 50, 0, 7); g.stroke();
      g.fillStyle = n === 6 || n === 8 ? '#8f1f1f' : '#2a2418'; g.font = `700 60px ${DISP}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 64, 58);
      const k = PIPS(n); for (let i = 0; i < k; i++) { g.beginPath(); g.arc(64 + (i - (k - 1) / 2) * 10, 96, 3.4, 0, 7); g.fill(); }
    }));
  }
  function shieldPath(g, x, y, w, h, kind = 'heater') {
    g.beginPath();
    if (kind === 'round') { g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 7); }
    else if (kind === 'kalkan') { g.moveTo(x + w / 2, y); g.bezierCurveTo(x + w * 0.6, y + h * 0.09, x + w * 0.83, y + h * 0.09, x + w, y + h * 0.19); g.lineTo(x + w, y + h * 0.62); g.bezierCurveTo(x + w, y + h * 0.86, x + w * 0.77, y + h, x + w / 2, y + h); g.bezierCurveTo(x + w * 0.23, y + h, x, y + h * 0.86, x, y + h * 0.62); g.lineTo(x, y + h * 0.19); g.bezierCurveTo(x + w * 0.17, y + h * 0.09, x + w * 0.4, y + h * 0.09, x + w / 2, y); }
    else if (kind === 'plaque') { const r = w * 0.16; g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.arc(x + w, y, r, Math.PI, Math.PI / 2, true); g.lineTo(x + w, y + h - r); g.arc(x + w, y + h, r, -Math.PI / 2, Math.PI, true); g.lineTo(x + r, y + h); g.arc(x, y + h, r, 0, -Math.PI / 2, true); g.lineTo(x, y + r); g.arc(x, y, r, Math.PI / 2, 0, true); }
    else if (kind === 'arch') { g.moveTo(x, y + h); g.lineTo(x, y + h * 0.42); g.quadraticCurveTo(x, y + h * 0.3, x + w * 0.12, y + h * 0.27); g.quadraticCurveTo(x + w * 0.15, y + h * 0.15, x + w * 0.3, y + h * 0.12); g.quadraticCurveTo(x + w * 0.38, y + h * 0.03, x + w / 2, y); g.quadraticCurveTo(x + w * 0.62, y + h * 0.03, x + w * 0.7, y + h * 0.12); g.quadraticCurveTo(x + w * 0.85, y + h * 0.15, x + w * 0.88, y + h * 0.27); g.quadraticCurveTo(x + w, y + h * 0.3, x + w, y + h * 0.42); g.lineTo(x + w, y + h); }
    else { g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w, y + h * 0.55); g.quadraticCurveTo(x + w, y + h * 0.86, x + w / 2, y + h); g.quadraticCurveTo(x, y + h * 0.86, x, y + h * 0.55); }
    g.closePath();
  }
  // the army count on a small gilded shield in the house's colours, shaped like the country's own arms (see js/heraldry.js)
  const BADGE_W = 124, BADGE_H = 126;
  const BADGE_SHAPE = { tur: 'kalkan', irq: 'round', chn: 'plaque', jpn: 'round', pak: 'arch' };
  function badgeTex(n, col, dk) {
    const mid = typeof MAPD !== 'undefined' ? MAPD.id : 'tur', kind = BADGE_SHAPE[mid] || 'heater', k = 'b' + n + col + kind;
    return tex[k] || (tex[k] = canvasTex(BADGE_W, BADGE_H, g => {
      // two swallow-tailed ribbons in the house colours, the same pair that hangs below the arms on its capital
      g.translate((BADGE_W - 96) / 2, 0); g.lineJoin = 'round';
      for (const q of [-1, 1]) {
        g.beginPath(); g.moveTo(48 + q * 10, 88); g.lineTo(48 + q * 58, 92); g.lineTo(48 + q * 50, 106); g.lineTo(48 + q * 57, 122); g.lineTo(48 + q * 6, 116); g.closePath();
        g.lineWidth = 6; g.strokeStyle = '#1b1208'; g.stroke(); const l = g.createLinearGradient(48, 0, 48 + q * 56, 0); l.addColorStop(0, dk); l.addColorStop(0.55, col); l.addColorStop(1, col); g.fillStyle = l; g.fill();
        g.save(); g.clip(); g.lineWidth = 3.4; g.strokeStyle = '#f3d27a'; g.beginPath(); g.moveTo(48 + q * 6, 93); g.lineTo(48 + q * 58, 97); g.moveTo(48 + q * 6, 111); g.lineTo(48 + q * 58, 117); g.stroke(); g.restore();
      }
      const X = 10, Y = 16, W = 76, Hh = 92;
      const metal = (y0, y1) => { const m = g.createLinearGradient(X, y0, X + W * 0.4, y1); [[0, '#fff4c6'], [0.16, '#f3d27a'], [0.38, '#c08f31'], [0.52, '#8d5f18'], [0.66, '#e7c364'], [0.84, '#fbe8a6'], [1, '#9c6c1f']].forEach(([o, c]) => m.addColorStop(o, c)); return m; };
      // the crown: three points set with jewels, on a gold band
      g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 4; g.shadowOffsetY = 1;
      g.beginPath(); g.moveTo(28, 20); g.lineTo(26, 6); g.lineTo(37, 13); g.lineTo(48, 1); g.lineTo(59, 13); g.lineTo(70, 6); g.lineTo(68, 20); g.closePath(); g.fillStyle = metal(0, 22); g.fill(); g.lineWidth = 1.6; g.strokeStyle = '#2a1a06'; g.stroke(); g.restore();
      for (const [x, y, c] of [[26, 6, '#2fa36a'], [48, 2, '#d0283a'], [70, 6, '#2fa36a']]) { g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 1; g.strokeStyle = '#2a1a06'; g.stroke(); g.beginPath(); g.arc(x - 1, y - 1, 1, 0, 7); g.fillStyle = 'rgba(255,255,255,.8)'; g.fill(); }
      g.fillStyle = '#7a1420'; g.fillRect(33, 15, 30, 3.6);
      // dark outline, gold rim, beading, an inner band and the field
      g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 6; g.shadowOffsetY = 2;
      shieldPath(g, X - 3, Y - 3, W + 6, Hh + 6, kind); g.fillStyle = '#1b1208'; g.fill(); g.shadowColor = 'transparent';
      shieldPath(g, X, Y, W, Hh, kind); g.fillStyle = metal(Y, Y + Hh); g.fill();
      g.save(); g.setLineDash([0.1, 6]); g.lineCap = 'round'; g.lineWidth = 2.4; g.strokeStyle = '#fff3c4'; shieldPath(g, X + 2.6, Y + 2.6, W - 5.2, Hh - 5.2, kind); g.stroke(); g.restore();
      shieldPath(g, X + 6, Y + 6, W - 12, Hh - 12, kind); g.fillStyle = dk; g.fill(); g.lineWidth = 1.2; g.strokeStyle = '#1b1208'; g.stroke();
      shieldPath(g, X + 9, Y + 9, W - 18, Hh - 18, kind); const gr = g.createLinearGradient(0, Y + 9, 0, Y + Hh - 9); gr.addColorStop(0, col); gr.addColorStop(1, dk); g.fillStyle = gr; g.fill();
      g.save(); g.clip(); g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1.2; for (let i = -100; i < 120; i += 12) { g.beginPath(); g.moveTo(i, Y); g.lineTo(i + 100, Y + 100); g.moveTo(i + 100, Y); g.lineTo(i, Y + 100); g.stroke(); }
      const sh = g.createRadialGradient(36, 36, 4, 48, 60, 56); sh.addColorStop(0, 'rgba(255,255,255,.3)'); sh.addColorStop(0.5, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = sh; g.fillRect(0, 0, 96, 112); g.restore();
      shieldPath(g, X + 9, Y + 9, W - 18, Hh - 18, kind); g.lineWidth = 1.6; g.strokeStyle = '#f3d27a'; g.stroke();
      // the number, in gold-edged white
      g.font = `800 ${String(n).length > 2 ? 30 : 40}px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 7; g.strokeStyle = 'rgba(20,12,4,.85)'; g.strokeText(n, 48, 63); g.lineWidth = 3; g.strokeStyle = '#d9ae4f'; g.strokeText(n, 48, 63); g.fillStyle = '#fff8ea'; g.fillText(n, 48, 63);
    }));
  }
  // resource icons for the payout feedback: wheat sheaf, stone blocks, coin
  function resTex(r, n) {
    const k = 'r' + r + n;
    return tex[k] || (tex[k] = canvasTex(160, 96, g => {
      g.save(); g.translate(48, 48);
      g.fillStyle = 'rgba(20,16,8,.55)'; g.beginPath(); g.arc(0, 0, 40, 0, 7); g.fill();
      g.strokeStyle = '#c9a65b'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 38, 0, 7); g.stroke();
      if (r === 'F') { g.strokeStyle = '#e9c46a'; g.lineWidth = 4; for (const a of [-0.35, 0, 0.35]) { g.save(); g.rotate(a); g.beginPath(); g.moveTo(0, 26); g.lineTo(0, -12); g.stroke(); g.fillStyle = '#f2d27a'; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(-5, -14 + i * 7, 4, 7, -0.5, 0, 7); g.fill(); g.beginPath(); g.ellipse(5, -14 + i * 7, 4, 7, 0.5, 0, 7); g.fill(); } g.restore(); } }
      else if (r === 'M') { const bl = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.strokeRect(x, y, w, h); }; bl(-26, 4, 26, 18, '#b9b2a6'); bl(2, 4, 26, 18, '#a39b8e'); bl(-13, -16, 28, 19, '#cfc8bb'); }
      else { const gr = g.createRadialGradient(-8, -8, 4, 0, 0, 26); gr.addColorStop(0, '#fff0b8'); gr.addColorStop(1, '#c9932a'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 24, 0, 7); g.fill(); g.strokeStyle = '#8a6418'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 18, 0, 7); g.stroke(); }
      g.restore();
      g.font = `800 46px ${SANS}`; g.textBaseline = 'middle'; g.lineWidth = 6; g.strokeStyle = 'rgba(20,14,6,.8)'; g.fillStyle = '#fff3d0'; g.strokeText('+' + n, 92, 50); g.fillText('+' + n, 92, 50);
    }));
  }
  function softTex() { return tex.soft || (tex.soft = canvasTex(64, 64, g => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(0.5, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); })); }
  // every number token and army shield is the same size on screen, whatever the province's size, and small enough
  // that a little province beside a big one (Yalova beside Bursa) stays visible
  const TOK_H = 0.022;
  const sprite = (t, h, depth = true) => { const s = new T.Sprite(new T.SpriteMaterial({ map: t, sizeAttenuation: false, depthTest: depth, transparent: true })); const a = t.image.width / t.image.height; s.scale.set(h * a, h, 1); s.renderOrder = 5; s.layers.set(1); return s; };

  // ---------- a little geometry builder: merges many small parts into one mesh with vertex colours ----------
  const _m = new T.Matrix4(), _q = new T.Quaternion(), _s = new T.Vector3(), _p = new T.Vector3(), _e = new T.Euler(), _n3 = new T.Matrix3(), _v = new T.Vector3(), _c = new T.Color();
  const lc = {}; const LC = h => lc[h] || (lc[h] = lin(h)); // linear colour cache
  class GB {
    constructor() { this.p = []; this.n = []; this.c = []; this.w = []; }
    add(g, x, y, z, sx, sy, sz, col, ry = 0, wave = 0, rx = 0, rz = 0, vary = 0.06, seed = 0) {
      _e.set(rx, ry, rz); _q.setFromEuler(_e); _p.set(x, y, z); _s.set(sx, sy, sz); _m.compose(_p, _q, _s); _n3.getNormalMatrix(_m);
      const pa = g.attributes.position.array, na = g.attributes.normal.array, wa = g.attributes.uvw ? g.attributes.uvw.array : null;
      const base = LC(col), f = 1 + (h2(x * 13.1, z * 7.7, seed) - 0.5) * vary * 2;
      for (let i = 0; i < pa.length; i += 3) {
        _v.set(pa[i], pa[i + 1], pa[i + 2]).applyMatrix4(_m); this.p.push(_v.x, _v.y, _v.z);
        _v.set(na[i], na[i + 1], na[i + 2]).applyMatrix3(_n3).normalize(); this.n.push(_v.x, _v.y, _v.z);
        this.c.push(base.r * f, base.g * f, base.b * f); this.w.push(wave ? (wa ? wa[i / 3] : 1) * wave : 0);
      }
    }
    tri(a, b, c, col) { // a raw triangle with flat normal
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      const k = LC(col); for (const q of [a, b, c]) { this.p.push(q[0], q[1], q[2]); this.n.push(nx, ny, nz); this.c.push(k.r, k.g, k.b); this.w.push(0); }
    }
    get empty() { return !this.p.length; }
    build() {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('wave', new T.Float32BufferAttribute(this.w, 1));
      g.computeBoundingSphere(); return g;
    }
  }
  function parts() {
    if (geo.box) return;
    const ni = g => { const o = g.index ? g.toNonIndexed() : g; o.computeVertexNormals(); return o; };
    geo.box = ni(new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0));
    geo.cyl = ni(new T.CylinderGeometry(1, 1, 1, 8).translate(0, 0.5, 0));
    geo.cyl6 = ni(new T.CylinderGeometry(1, 1, 1, 6).translate(0, 0.5, 0));
    geo.taper = ni(new T.CylinderGeometry(0.72, 1, 1, 7).translate(0, 0.5, 0));
    geo.cone = ni(new T.ConeGeometry(1, 1, 7).translate(0, 0.5, 0));
    geo.cone8 = ni(new T.ConeGeometry(1, 1, 10).translate(0, 0.5, 0));
    geo.pyr = ni(new T.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0));
    geo.ico = ni(new T.IcosahedronGeometry(1, 0));
    geo.ball = ni(new T.IcosahedronGeometry(1, 1));
    geo.dome = ni(new T.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2));
    geo.wedge = (() => { const s = new T.Shape([new T.Vector2(-0.5, 0), new T.Vector2(0.5, 0), new T.Vector2(0, 0.5)]); return ni(new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5)); })();
    const fl = new T.PlaneGeometry(1, 1, 6, 2).translate(0.5, 0, 0); const flat = fl.toNonIndexed(); flat.computeVertexNormals();
    const pa = flat.attributes.position.array, w = new Float32Array(pa.length / 3); for (let i = 0; i < w.length; i++) w[i] = pa[i * 3]; flat.setAttribute('uvw', new T.BufferAttribute(w, 1)); geo.flag = flat;
    const sail = new T.PlaneGeometry(1, 1, 3, 3).toNonIndexed(); sail.computeVertexNormals(); const sp = sail.attributes.position.array, sw = new Float32Array(sp.length / 3); for (let i = 0; i < sw.length; i++) sw[i] = 0.5 - sp[i * 3 + 1] * 0.5; sail.setAttribute('uvw', new T.BufferAttribute(sw, 1)); geo.sail = sail;
    geo.disc = new T.CylinderGeometry(1, 1.04, 0.2, 40);
    geo.ring = new T.RingGeometry(0.82, 1, 48).rotateX(-Math.PI / 2);
    geo.seal = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    geo.flame = new T.ConeGeometry(0.34, 0.95, 9).translate(0, 0.47, 0);
    geo.flame2 = new T.ConeGeometry(0.19, 0.55, 9).translate(0, 0.3, 0);
  }
  const MAT = {};
  function materials() {
    if (MAT.deco) return;
    MAT.deco = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.88, metalness: 0 });
    // settlements, flags and ships: cloth parts carry a "wave" weight and ripple in the wind; plants carry a negative one and sway
    MAT.dyn = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.78, metalness: 0.02, side: T.DoubleSide });
    FX.noiseTex(h2, renderer.capabilities.getMaxAnisotropy());
    detailTex(); LK.grained(MAT.deco, U_DET); LK.grained(MAT.dyn, U_DET);
    FX.weather(MAT.deco, true, 'deco'); FX.weather(MAT.dyn, true, 'dyn');
    // sculpted models (each with its own picture), trees, mountains and hills: one material apiece, shared by every copy
    MAT.tree = LK.swaying(FX.weather(LK.tinted(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 })), true, 'tree'));
    MAT.rock = groundDetail(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0 }), 0.4); LK.tinted(MAT.rock); MAT.rock.customProgramCacheKey = () => 'look-rock';
    MAT.disc = new T.MeshStandardMaterial({ color: lin('#b99a5e'), roughness: 0.55, metalness: 0.35 });
    MAT.fl1 = new T.MeshBasicMaterial({ color: lin('#ff7a2e') }); MAT.fl2 = new T.MeshBasicMaterial({ color: lin('#ffd35c') });
  }
  // ---------- fine ground detail: a small tiling texture of grain, tufts and pebbles, mixed in by world position ----------
  // two scales of it, so it never shows a repeat; its slope also tilts the lighting, so the grain catches the sun
  const U_DET = { value: null }, U_DETK = { value: 1 };
  function detailTex() {
    if (U_DET.value) return U_DET.value;
    const S = 256, d = new Uint8Array(S * S * 4);
    const wn = (x, y, p, s) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), m = q => ((q % p) + p) % p; const a = h2(m(xi), m(yi), s), b = h2(m(xi + 1), m(yi), s), c = h2(m(xi), m(yi + 1), s), e = h2(m(xi + 1), m(yi + 1), s); return a + (b - a) * u + (c - a) * v + (a - b - c + e) * u * v; };
    const hgt = new Float32Array(S * S), lush = new Float32Array(S * S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      let h = 0, a = 0.5, n = 0; for (const p of [8, 16, 32, 64]) { h += wn(x * p / S, y * p / S, p, 41 + p) * a; n += a; a *= 0.55; }
      h /= n; const r = h2(x, y, 77); if (r > 0.985) h += 0.25; else if (r < 0.02) h -= 0.18; // pebbles and dimples
      hgt[y * S + x] = h; lush[y * S + x] = wn(x * 4 / S, y * 4 / S, 4, 9) * 0.6 + wn(x * 12 / S, y * 12 / S, 12, 13) * 0.4;
    }
    // short tufts of grass, drawn as little upright streaks
    for (let k = 0; k < 1400; k++) { const x0 = h2(k, 1, 88) * S | 0, y0 = h2(k, 2, 88) * S | 0, L = 2 + (h2(k, 3, 88) * 4 | 0); for (let i = 0; i < L; i++) { const q = ((y0 - i + S) % S) * S + x0; hgt[q] = Math.min(1, hgt[q] + 0.18 * (1 - i / L)); } }
    // stretch both to the full range, so the grain has real contrast
    const span = a => { let lo = 1e9, hi = -1e9; for (const v of a) { if (v < lo) lo = v; if (v > hi) hi = v; } return [lo, hi - lo || 1]; }, [h0, hs] = span(hgt), [l0, ls] = span(lush);
    for (let k = 0; k < S * S; k++) { d[k * 4] = Math.max(0, Math.min(255, (hgt[k] - h0) / hs * 255)); d[k * 4 + 1] = (lush[k] - l0) / ls * 255; d[k * 4 + 2] = 0; d[k * 4 + 3] = 255; }
    const t = new T.DataTexture(d, S, S, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true;
    return (U_DET.value = t);
  }
  function groundDetail(mat, k = 1) {
    detailTex(); mat.userData.detK = { value: k };
    mat.onBeforeCompile = sh => {
      sh.uniforms.uDet = U_DET; sh.uniforms.uDetK = U_DETK; sh.uniforms.uDetM = mat.userData.detK;
      sh.vertexShader = 'varying vec3 vDetW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vDetW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = 'uniform sampler2D uDet; uniform float uDetK, uDetM; varying vec3 vDetW;\n' + sh.fragmentShader
        .replace('#include <map_fragment>', `#include <map_fragment>
          vec2 dq = vDetW.xz; float dk = uDetK * uDetM;
          vec4 dA = texture2D(uDet, dq * 0.29), dB = texture2D(uDet, dq * 0.071 + 0.37), dC = texture2D(uDet, dq * 1.13 + 0.61);
          float grain = (dA.r - 0.5) * 0.28 + (dC.r - 0.5) * 0.22 + (dB.r - 0.5) * 0.14;
          vec3 lushT = mix(vec3(1.05, 1.0, 0.86), vec3(0.9, 1.04, 0.9), smoothstep(0.25, 0.75, dB.g));
          diffuseColor.rgb *= mix(vec3(1.0), lushT * (1.0 + grain), dk);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { float e = 1.0 / 256.0; vec2 a = dq * 1.13 + 0.61, b = dq * 0.29;
            float gx = (texture2D(uDet, a + vec2(e, 0.0)).r - dC.r) * 0.9 + (texture2D(uDet, b + vec2(e, 0.0)).r - dA.r) * 0.6;
            float gz = (texture2D(uDet, a + vec2(0.0, e)).r - dC.r) * 0.9 + (texture2D(uDet, b + vec2(0.0, e)).r - dA.r) * 0.6;
            vec3 tX = normalize((viewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz), tZ = normalize((viewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz);
            normal = normalize(normal - (tX * gx + tZ * gz) * 6.0 * dk); }`);
    };
    return FX.weather(mat, false, 'ground');
  }
  // the painted material of a sculpted model, made the first time it is placed
  function paintedMat(key) {
    const pic = MD.pic[key]; if (!pic) return MAT.deco;
    return MAT['m:' + key] || (MAT['m:' + key] = FX.weather(new T.MeshStandardMaterial({ map: pic, roughness: 0.82, metalness: 0, color: new T.Color(1.04, 1.03, 1.0), envMapIntensity: 1.25 }), true, 'painted'));
  }
  // the owner's colour along a border: a bright line at the very edge that melts into the land
  function glowEdge(m) {
    m.onBeforeCompile = sh => {
      sh.vertexShader = 'attribute float edge; varying float vEdge;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vEdge = edge;');
      sh.fragmentShader = 'varying float vEdge;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float q = 1.0 - vEdge; diffuseColor.a *= smoothstep(0.84, 0.90, q) * 0.95 + q * q * 0.50 * (1.0 - smoothstep(0.84, 0.90, q)); diffuseColor.rgb *= 0.8 + 0.5 * smoothstep(0.8, 0.95, q);');
    };
    m.customProgramCacheKey = () => 'edge'; return m;
  }
  const tokMat = {};
  const discMats = n => tokMat[n] || (tokMat[n] = [MAT.disc, new T.MeshStandardMaterial({ map: tokenTex(n), roughness: 0.75, color: new T.Color(0.5, 0.48, 0.45) }), MAT.disc]);

  // ---------- scene ----------
  const EXPOSURE = 0.92;
  function init() {
    el = document.createElement('canvas'); el.id = 'map3'; el.setAttribute('role', 'img'); el.setAttribute('aria-label', 'Three-dimensional board. Use Find, or the province list, to choose a territory.'); el.tabIndex = -1;
    $('#mapwrap .mapscroll').appendChild(el);
    renderer = new T.WebGLRenderer({ canvas: el, antialias: true, powerPreference: 'high-performance' });
    renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = EXPOSURE;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    // the sun never moves and nothing that casts a shadow moves on its own, so the shadow map is drawn again only
    // when a tile lifts, pops or is redressed (see shadowDirty), instead of every frame: about a third fewer draw calls
    renderer.shadowMap.autoUpdate = false;
    scene = new T.Scene();
    const fogC = C('#9db1b0'); scene.background = fogC; scene.fog = new T.Fog(fogC, 200, 600);
    camera = new T.PerspectiveCamera(34, 1.6, 1, 3000);
    hemi = new T.HemisphereLight(lin('#e3edf2'), lin("#5d4b33"), 0.16); scene.add(hemi);
    sun = new T.DirectionalLight(lin("#ffe2b8"), 2.4); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.16; sun.shadow.radius = 2.2;
    scene.add(sun, sun.target);
    fill = new T.DirectionalLight(lin('#9fb6d8'), 0.16); fill.position.set(1, 0.6, -1); scene.add(fill);
    skyEnv = LK.sky(renderer); lens = LK.lens(renderer);
    controls = new T.OrbitControls(camera, el);
    controls.enableDamping = true; controls.dampingFactor = 0.12; controls.screenSpacePanning = false;
    controls.minPolarAngle = 0.28; controls.maxPolarAngle = 1.18; controls.rotateSpeed = 0.55; controls.zoomSpeed = 0.9;
    controls.mouseButtons = { LEFT: T.MOUSE.PAN, MIDDLE: T.MOUSE.DOLLY, RIGHT: T.MOUSE.ROTATE };
    controls.touches = { ONE: T.TOUCH.PAN, TWO: T.TOUCH.DOLLY_ROTATE };
    controls.addEventListener('change', () => { const t = controls.target; t.x = Math.max(0, Math.min(W, t.x)); t.z = Math.max(0, Math.min(H, t.z)); t.y = 0; });
    controls.addEventListener('start', () => { focusAnim = null; });
    el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('webglcontextlost', e => { e.preventDefault(); if (st.on) { set3d(false); toast('The graphics card dropped the 3D board, so the flat atlas is showing. Choose 3D in the map controls to try again.'); } });
    el.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
    el.addEventListener('pointerup', e => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) { const p = pick(e); pickTerr(p); } down = null; });
    el.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || e.buttons) return; lastMove = { clientX: e.clientX, clientY: e.clientY };
      if (hoverRaf) return; hoverRaf = requestAnimationFrame(() => { hoverRaf = 0; const ev = lastMove, p = pick(ev); if (p !== hovered) { hovered = p; hoverP = p; sync(); } tipAt(p, ev); });
    });
    el.addEventListener('pointerleave', () => { hovered = -1; hoverP = -1; $('#tip').hidden = true; sync(); });
    document.addEventListener('visibilitychange', () => renderer.setAnimationLoop(document.hidden || !st.on || st.film ? null : frame));
    applyQuality();
  }
  function setLens(on) { lensOn = on; renderer.toneMapping = on ? T.NoToneMapping : T.ACESFilmicToneMapping; if (lens && !on) lens.free(); if (bank) bank.visible = on; }
  function applyQuality() {
    shadowDirty = true; DR.reset();
    renderer.setPixelRatio(DR.ratio());
    const sh = !!Q.shadow; renderer.shadowMap.enabled = sh; sun.castShadow = sh;
    // with the lens on, the scene is drawn in raw light and the lens does the filmic curve at the very end
    setLens(!!(lens && Q.lens && !DR.plain));
    // Low lights everything with a plain sky and ground colour, which is far cheaper than reflecting a whole sky
    scene.environment = Q.lens ? skyEnv : null; hemi.intensity = Q.lens ? 0.16 : 0.95;
    if (sh) { sun.shadow.mapSize.set(Q.shadow, Q.shadow); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  }
  // dynamic resolution, for "Auto" quality only: when the board keeps missing its frame budget (laptop integrated
  // graphics on a high-density screen), the pixel ratio steps down a quarter at a time, never below 1. It is set
  // again from the top whenever the board is rebuilt, resized or the quality changes. Uses the median frame
  // interval, so a busy computer turn (a few long frames) does not count as a slow graphics card.
  const DR = (() => {
    const d = { k: 1, iv: [], hold: 0, slow: 0, plain: false };
    const base = () => Math.min(devicePixelRatio || 1, Q.dpr);
    d.ratio = () => Math.max(Math.min(1, base()), base() * d.k);
    d.reset = () => { d.k = 1; d.iv.length = 0; d.hold = performance.now() + 2500; d.dpr = devicePixelRatio; };
    d.sample = (ms, now, budget) => {
      if (CFG.quality !== 'auto' || now < d.hold || ms > 250) return;
      d.iv.push(ms); if (d.iv.length < 90) return;
      const med = d.iv.slice().sort((a, b) => a - b)[45]; d.iv.length = 0;
      if (med > budget * 1.45 && d.ratio() > Math.min(1, base()) + 0.01) { d.k = Math.max(0, d.k - 0.25 / base()); renderer.setPixelRatio(d.ratio()); resize(); d.hold = now + 1500; }
      else if (med > budget * 2 && lensOn && ++d.slow > 1) { d.plain = true; setLens(false); d.hold = now + 1500; } // still slow at the smallest size: the plain picture, for the rest of the visit
    };
    return d;
  })();
  let shadowDirty = true;
  const ray = new T.Raycaster(), ndc = new T.Vector2();
  let pickList = [];
  function pick(e) {
    const r = el.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera); const hit = ray.intersectObjects(pickList, false)[0];
    return !hit ? -1 : hit.object.userData.ps ? hit.object.userData.ps[hit.instanceId] : hit.object.userData.p;
  }

  // ---------- water: Aegean blues, shallows over the shelf, soft foam on every shore ----------
  function water() {
    const dist = FX.shoreDistance((x, y) => { const k = y * W + x; return G[k] > 0 || (G[k] < 0 && (!fkeep || !!fkeep[k])); }, W, H);
    waterMat = FX.seaMaterial({ dist, W, H, sea: TH.sea, fog: scene.fog.color, still: reduce });
    const span = Math.max(W, H) * 9, m = new T.Mesh(new T.PlaneGeometry(span, span), waterMat);
    m.rotation.x = -Math.PI / 2; m.position.set(W / 2, 0, H / 2); m.userData.p = -1; return m;
  }

  // ---------- per-map analysis: distances, biomes, scenery layout ----------
  let dsea = null, dins = null;
  // a peak or hill must stand clear of the town's token, flag, shield and army ring; on the side nearer the camera it must
  // also stay low enough, or far enough, not to hide them
  function clearOfTown(I, x, y, r, h) { return info.every(J => Math.hypot(x - J.ax, y - J.ay) > J.sr * 1.35 + r * 0.95 + (y > J.ay - 0.5 ? h * 0.9 + 0.6 : 0)); } // every town, neighbours' included
  function analyse() {
    const N = W * H;
    // steps from the sea across land, for beaches; and from each territory's own edge, for placing scenery inside it
    dsea = new Float32Array(N).fill(60); dins = new Float32Array(N).fill(0);
    let q = []; for (let k = 0; k < N; k++) if (G[k] === 0) { dsea[k] = 0; q.push(k); }
    const nb = k => { const x = k % W, y = (k / W) | 0; return [x > 0 ? k - 1 : -1, x < W - 1 ? k + 1 : -1, y > 0 ? k - W : -1, y < H - 1 ? k + W : -1]; };
    for (let h = 0; h < q.length; h++) { const k = q[h], d = dsea[k] + 1; if (d > 12) continue; for (const n of nb(k)) if (n >= 0 && dsea[n] > d) { dsea[n] = d; q.push(n); } }
    q = []; for (let k = 0; k < N; k++) if (G[k] > 0) { dins[k] = 99; if (nb(k).some(n => n < 0 || G[n] !== G[k])) { dins[k] = 1; q.push(k); } }
    for (let h = 0; h < q.length; h++) { const k = q[h], d = dins[k] + 1; for (const n of nb(k)) if (n >= 0 && G[n] === G[k] && dins[n] > d) { dins[n] = d; q.push(n); } }
    const cells = Array.from({ length: NP }, () => []); for (let k = 0; k < N; k++) if (G[k] > 0) cells[G[k] - 1].push(k);
    info = P.map((p, i) => {
      let b = TH.biome[p.r] || 'temperate';
      if (p.h) b = b === 'forest' || b === 'alpine' || b === 'subtropic' ? 'alpine' : b === 'arid' || b === 'desert' || b === 'plateau' ? 'plateau' : b === 'moor' ? 'moor' : 'highland';
      const own = typeof PROV_LAND !== 'undefined' && (PROV_LAND[MAPD.id] || {})[p.n]; if (own && BIOMES[own]) b = own; // the province's own landscape: Iraq's marshes, Arizona's mesas...
      const B = BIOMES[b], fx = prodFx(p.pr), seed = (i + 1) * 7919 + MAPD.id.charCodeAt(0) * 131;
      let dens = B.dens * (fx.has('forest') ? 1.7 : 1) * (fx.has('urban') ? 0.75 : 1) * (fx.has('fields') || fx.has('paddy') ? 0.8 : 1);
      dens = Math.min(0.92, dens);
      const n = cells[i].length, tz = Math.max(0.62, Math.min(1, Math.sqrt(n / landA) * 1.1));
      return { biome: b, B, fx, seed, dens, ax: p.lx + 0.5, ay: p.ly + 0.5, cells: cells[i], n, tz, ang: h2(i, 3, 99) * Math.PI, sr: Math.max(1.6, ms * 0.95 * tz), mts: [], quarry: null, hills: [] };
    });
    // mountains go where the game says the land is high; hills are scattered by biome
    for (let i = 0; i < NP; i++) {
      const I = info[i], R = rng(I.seed), cand = I.cells.filter(k => dins[k] >= 2).map(k => ({ k, x: (k % W) + 0.5, y: ((k / W) | 0) + 0.5, d: dins[k] }));
      const far = c => Math.hypot(c.x - I.ax, c.y - I.ay);
      if (P[i].h) {
        const want = Math.max(2, Math.min(16, Math.round(I.n / 14)));
        const pool = cand.filter(c => far(c) > I.sr * 1.25).sort((a, b) => (b.d + R() * 2) - (a.d + R() * 2));
        for (const c of pool) {
          if (I.mts.length >= want) break;
          const r = Math.min(c.d * 0.95, 1.1 + R() * 1.6) * Math.max(0.8, ms / 2.6);
          if (I.mts.some(m => Math.hypot(m.x - c.x, m.y - c.y) < (m.r + r) * 0.62)) continue;
          const mx = c.x + (R() - 0.5) * 0.6, my = c.y + (R() - 0.5) * 0.6, mh = r * (1.0 + R() * 0.55); if (!clearOfTown(I, mx, my, r, mh)) continue;
          I.mts.push({ x: mx, y: my, r, h: mh });
        }
      } else if (I.B.hills > 0.25) {
        const want = Math.round(I.n / 55 * I.B.hills);
        for (let t = 0; t < 40 && I.hills.length < want; t++) {
          const c = cand[Math.floor(R() * cand.length)]; if (!c || far(c) < I.sr * 1.4) continue;
          const r = Math.min(c.d, 1.2 + R() * 1.1); if (I.hills.some(m => Math.hypot(m.x - c.x, m.y - c.y) < m.r + r) || !clearOfTown(I, c.x, c.y, r, I.B.karst || I.B.mesa ? r : r * 0.4)) continue;
          I.hills.push({ x: c.x, y: c.y, r, h: 0.28 + R() * 0.3 });
        }
      }
      // the dry interiors get low ranges of their own, and the basins a salt lake, so a barren province is never an empty one
      if (!P[i].h && ['gobi', 'desert', 'plateau', 'drylands', 'highland', 'loess', 'arid', 'grassland', 'tundra'].includes(I.biome)) {
        const want = Math.min(I.biome === 'gobi' ? 9 : 5, Math.round(I.n / (I.biome === 'gobi' ? 26 : 38))), pool = cand.filter(c => far(c) > I.sr * 1.6 && c.d >= 2).sort((a, b) => (b.d + R() * 3) - (a.d + R() * 3));
        for (const c of pool) {
          if (I.mts.length >= want) break;
          const r = Math.min(c.d * 0.9, 0.9 + R() * 1.1) * Math.max(0.8, ms / 2.6);
          const mh = r * (0.95 + R() * 0.5);
          if (I.mts.some(m => Math.hypot(m.x - c.x, m.y - c.y) < (m.r + r) * 0.7) || I.hills.some(m => Math.hypot(m.x - c.x, m.y - c.y) < m.r + r) || !clearOfTown(I, c.x, c.y, r, mh)) continue;
          I.mts.push({ x: c.x, y: c.y, r, h: mh, low: 1 });
        }
      }
      if (I.B.salt || (['gobi', 'plateau', 'desert'].includes(I.biome) && I.n > 60 && R() < 0.6)) {
        const c = cand.filter(c => far(c) > I.sr * 2 && c.d >= 3 && !I.mts.some(m => Math.hypot(m.x - c.x, m.y - c.y) < m.r + 1.6))[0];
        if (c) I.salt = { x: c.x, y: c.y, r: Math.min(c.d * 0.8, 1.6 + R() * 1.4), a: R() * 3 };
      }
      if (I.fx.has('quarry')) { const c = cand.filter(c => far(c) > I.sr * 1.3 && !I.mts.some(m => Math.hypot(m.x - c.x, m.y - c.y) < m.r + 0.8)).sort((a, b) => far(a) - far(b))[Math.floor(R() * 3)]; if (c) I.quarry = { x: c.x, y: c.y, r: Math.max(0.9, Math.min(1.6, ms * 0.4)) }; }
    }
  }
  // the chance of woodland at a point: noise above the territory's density, cleared around towns and fields
  function forestAt(I, x, y, fz) {
    if (I.dens <= 0.01) return 0;
    const r = Math.hypot(x - I.ax, y - I.ay);
    const n = fbm(x * 0.21 + I.seed * 0.013, y * 0.21, 11, 3);
    let m = sstep(1 - I.dens - 0.06, 1 - I.dens + 0.1, n);
    m *= sstep(I.sr * 1.05, I.sr * 1.7, r);
    if (fz) m *= sstep(fz * 0.75, fz * 1.1, r);
    return m;
  }
  const FIELD_PAL = { fields: ['#d6b65a', '#c9a54b', '#9fb25a', '#b5a053', '#8ea24f', '#ddc77c'], paddy: ['#9ccc6a', '#8dbf62', '#a9d27a', '#86b867'], tea: ['#4f7b33', '#5a8639'], flowers: ['#c66f9e', '#9a64b8', '#d48bb0', '#a98bcf'], pasture: ['#9dbb5c', '#a8c066', '#93b257'] };
  function fieldKind(I) { for (const k of ['paddy', 'tea', 'flowers', 'vine', 'orchard', 'fields', 'pasture']) if (I.fx.has(k)) return k; if ((MAPD.id === 'chn' || MAPD.id === 'jpn') && ['paddy', 'subtropic', 'lush', 'karst'].includes(I.biome)) return 'paddy';
    if (['grassland', 'plateau', 'moor', 'highland', 'tundra', 'drylands'].includes(I.biome)) return 'pasture';
    return ['steppe', 'temperate', 'emerald', 'prairie', 'alluvial', 'indus', 'loess'].includes(I.biome) ? 'fields' : null; }

  // ---------- the painted ground: one texture across every tile ----------
  const TONE = typeof LAND_TONE !== 'undefined' ? LAND_TONE : { sat: 1, dim: 1 }, MUTE = typeof muteHex === 'function' ? muteHex : h => h;
  function paintGround(R) {
    const gw = W * R, gh = H * R, N = W * H;
    // per-cell biome colours, blurred so neighbouring regions blend naturally
    const A = new Float32Array(N * 3), B = new Float32Array(N * 3), wt = new Float32Array(N);
    const FOR = rgb('#9b9784'), FOR2 = rgb('#8a8774');
    for (let k = 0; k < N; k++) {
      const v = G[k]; let a, b;
      if (v > 0) { const I = info[v - 1]; a = rgb(I.B.a); b = rgb(I.B.b); wt[k] = 1; }
      else if (v < 0) { a = FOR; b = FOR2; wt[k] = 0.6; }
      else continue;
      A.set(a, k * 3); B.set(b, k * 3);
    }
    const blur = (src, rad) => {
      const tmp = new Float32Array(N * 3), tw = new Float32Array(N), out = new Float32Array(N * 3);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let r = 0, g = 0, b = 0, w = 0; for (let d = -rad; d <= rad; d++) { const xx = x + d; if (xx < 0 || xx >= W) continue; const k = y * W + xx, q = wt[k]; if (!q) continue; r += src[k * 3] * q; g += src[k * 3 + 1] * q; b += src[k * 3 + 2] * q; w += q; } const k = y * W + x; if (w) { tmp[k * 3] = r / w; tmp[k * 3 + 1] = g / w; tmp[k * 3 + 2] = b / w; tw[k] = 1; } }
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let r = 0, g = 0, b = 0, w = 0; for (let d = -rad; d <= rad; d++) { const yy = y + d; if (yy < 0 || yy >= H) continue; const k = yy * W + x; if (!tw[k]) continue; r += tmp[k * 3]; g += tmp[k * 3 + 1]; b += tmp[k * 3 + 2]; w++; } const k = y * W + x; if (w) { out[k * 3] = r / w; out[k * 3 + 1] = g / w; out[k * 3 + 2] = b / w; } }
      return out;
    };
    const Ab = blur(A, 2), Bb = blur(B, 2);
    // relief for the hand-painted hill shading, on a half-cell grid
    const S2 = 2, hw = W * S2 + 1, hh = H * S2 + 1, hgt = new Float32Array(hw * hh), macro = new Float32Array(hw * hh), shade = new Float32Array(hw * hh);
    const hiMask = new Float32Array(N); for (let k = 0; k < N; k++) hiMask[k] = G[k] > 0 && P[G[k] - 1].h ? 1 : 0;
    const bumps = []; for (const I of info) { for (const m of I.mts) bumps.push([m.x, m.y, m.r * 1.35, m.h * 0.9]); for (const m of I.hills) bumps.push([m.x, m.y, m.r * 1.3, m.h * 1.4]); }
    for (let j = 0; j < hh; j++) for (let i = 0; i < hw; i++) {
      const x = i / S2, y = j / S2, k = Math.min(H - 1, y | 0) * W + Math.min(W - 1, x | 0);
      let h = fbm(x * 0.14, y * 0.14, 5, 4) * 0.9 + hiMask[k] * 0.6 * fbm(x * 0.33, y * 0.33, 9, 2);
      hgt[j * hw + i] = h; macro[j * hw + i] = vn(x * 0.085, y * 0.085, 17);
    }
    for (const [bx, by, br, bh] of bumps) { const i0 = Math.max(0, Math.floor((bx - br) * S2)), i1 = Math.min(hw - 1, Math.ceil((bx + br) * S2)), j0 = Math.max(0, Math.floor((by - br) * S2)), j1 = Math.min(hh - 1, Math.ceil((by + br) * S2)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(i / S2 - bx, j / S2 - by) / br; if (d < 1) hgt[j * hw + i] += bh * (1 - d * d) * (1 - d * d); } }
    for (let j = 0; j < hh; j++) for (let i = 0; i < hw; i++) {
      const a = hgt[j * hw + Math.max(0, i - 1)], b = hgt[j * hw + Math.min(hw - 1, i + 1)], c = hgt[Math.max(0, j - 1) * hw + i], d = hgt[Math.min(hh - 1, j + 1) * hw + i];
      const gx = (b - a) * S2 * 0.5, gy = (d - c) * S2 * 0.5; // light from the north-west, like the sun
      shade[j * hw + i] = Math.max(0.74, Math.min(1.16, 1 - (gx * 0.62 + gy * 0.78) * 1.35));
    }
    const bil = (g, w, h, x, y) => { x = Math.max(0, Math.min(w - 1.001, x)); y = Math.max(0, Math.min(h - 1.001, y)); const i = x | 0, j = y | 0, fx = x - i, fy = y - j, a = g[j * w + i], b = g[j * w + i + 1], c = g[(j + 1) * w + i], d = g[(j + 1) * w + i + 1]; return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; };
    const bil3 = (g, x, y, o) => { x = Math.max(0, Math.min(W - 1.001, x - 0.5)); y = Math.max(0, Math.min(H - 1.001, y - 0.5)); const i = x | 0, j = y | 0, fx = x - i, fy = y - j, k = j * W + i; for (let c = 0; c < 3; c++) { const a = g[k * 3 + c], b = g[(k + 1) * 3 + c], cc = g[(k + W) * 3 + c], d = g[(k + W + 1) * 3 + c]; o[c] = a + (b - a) * fx + (cc - a) * fy + (a - b - cc + d) * fx * fy; } return o; };
    const dseaF = new Float32Array(N); for (let k = 0; k < N; k++) dseaF[k] = G[k] === 0 ? 0 : dsea[k] - 0.5;
    // a small tiling detail texture, so per-pixel grain costs a lookup instead of noise
    const DT = 128, det = new Float32Array(DT * DT); for (let j = 0; j < DT; j++) for (let i = 0; i < DT; i++) det[j * DT + i] = (vn(i * 0.19, j * 0.19, 3) - 0.5) * 0.12 + (h2(i, j, 4) - 0.5) * 0.07;
    const fzR = info.map(I => fieldKind(I) ? I.sr + Math.max(2.4, Math.min(6.5, Math.sqrt(I.n) * 0.42)) : 0);
    const fk = info.map(fieldKind);
    const SAND = rgb('#d9c79a'), PAVE = rgb('#b8a17a'), ROCK = rgb('#8d8577'), SCREE = rgb('#a39b8b'), QUAR = rgb('#b3aa9c'), GOLD = rgb('#c9b06a'), OCHRE = rgb('#b97f48'), REDE = rgb('#b0603c'), GRAVEL = rgb('#8f8a7c'), MEADOW = rgb('#8fae58'), SWALE = rgb('#6f8b4a'), WADI = rgb('#d8ccb0'), SALT = rgb('#ebe6da'), SALTW = rgb('#6fb3ad'),
      FLOWER = ['#d9c04a', '#c46a8e', '#9a7cc4', '#e8e2d4', '#d47a3c'].map(rgb), MARSH = rgb('#557d78'), PEAT = rgb('#4f4636'), HEDGE = rgb('#56703a'), SOIL = rgb('#a48a5e'), FORE = { conifer: rgb('#3b5a2e'), broad: rgb('#4d6e31') }, DOT = rgb('#3f5f2c');
    const cv = document.createElement('canvas'); cv.width = gw; cv.height = gh; const g = cv.getContext('2d'), im = g.createImageData(gw, gh), D = im.data;
    const col = [0, 0, 0], cb = [0, 0, 0];
    for (let py = 0; py < gh; py++) for (let px = 0; px < gw; px++) {
      const x = (px + 0.5) / R, y = (py + 0.5) / R, k = (y | 0) * W + (x | 0), v = G[k], o = (py * gw + px) * 4;
      if (v === 0) { D[o] = 120; D[o + 1] = 104; D[o + 2] = 76; D[o + 3] = 255; continue; }
      bil3(Ab, x, y, col); bil3(Bb, x, y, cb);
      const mm = sstep(0.28, 0.72, bil(macro, hw, hh, x * S2, y * S2));
      let r = col[0] + (cb[0] - col[0]) * mm, gg = col[1] + (cb[1] - col[1]) * mm, b = col[2] + (cb[2] - col[2]) * mm;
      if (v > 0) {
        const p = v - 1, I = info[p], dx = x - I.ax, dy = y - I.ay, rad = Math.hypot(dx, dy);
        // woodland floor
        const fm = forestAt(I, x, y, fzR[p]);
        if (fm > 0.01) { const fc = (I.B.trees.conifer || 0) > 0.5 ? FORE.conifer : FORE.broad, a = fm * (0.72 + det[(py & 127) * DT + (px & 127)] * 2); r += (fc[0] - r) * a; gg += (fc[1] - gg) * a; b += (fc[2] - b) * a; }
        // farmland around the town, in the pattern its product suggests
        const kind = fk[p];
        if (kind && rad > I.sr * 0.8 && rad < fzR[p] + 0.6) {
          const edge = 1 - sstep(fzR[p] - 1.6, fzR[p] + 0.6, rad + (vn(x * 0.5, y * 0.5, p) - 0.5) * 2.2);
          const c = Math.cos(I.ang), s = Math.sin(I.ang), u = dx * c + dy * s, w = -dx * s + dy * c;
          let fc = null, a = 0;
          if (kind === 'orchard' || kind === 'vine') {
            const su = kind === 'vine' ? 0.34 : 0.62, fu = u / su - Math.floor(u / su) - 0.5, fw = w / 0.62 - Math.floor(w / 0.62) - 0.5;
            const hit = kind === 'vine' ? Math.abs(fu) < 0.22 : fu * fu + fw * fw < 0.07;
            fc = hit ? DOT : SOIL; a = (hit ? 0.8 : 0.45) * edge;
          } else {
            const S = kind === 'paddy' ? 0.95 : 1.3, pu = Math.floor(u / S), pw = Math.floor(w / (S * 0.72)), hh2 = h2(pu, pw, p * 3 + 1);
            if (hh2 < 0.78) {
              const pal = FIELD_PAL[kind] || FIELD_PAL.fields; fc = rgb(pal[Math.floor(h2(pu, pw, p * 5 + 2) * pal.length)]); a = 0.78 * edge;
              const fu = u / S - pu, fw = w / (S * 0.72) - pw;
              if (fu < 0.07 || fw < 0.09) { fc = kind === 'paddy' ? rgb('#cfe2c0') : I.biome === 'emerald' || I.biome === 'temperate' ? HEDGE : SOIL; a = 0.6 * edge; }
              else if (kind === 'fields' && ((u * 4.2) % 1 + 1) % 1 < 0.22) a *= 0.86;
              else if (kind === 'tea' && ((w * 3.1 + Math.sin(u * 2) * 0.3) % 1 + 1) % 1 < 0.4) fc = DOT;
            }
          }
          if (fc) { r += (fc[0] - r) * a; gg += (fc[1] - gg) * a; b += (fc[2] - b) * a; }
        }
        // marsh water and peat cuttings between the reeds, kept clear of the town
        if (I.B.pools && rad > I.sr * 1.1) { const n = fbm(x * 0.42 + p * 1.7, y * 0.42, 23, 3), th = 0.66 - I.B.pools * 0.35; if (n > th) { const a = sstep(th, th + 0.05, n) * 0.85, wc = I.B.peat ? PEAT : MARSH; r += (wc[0] - r) * a; gg += (wc[1] - gg) * a; b += (wc[2] - b) * a; } }
        // wind-combed dunes in the sand seas
        if (I.B.dunes && rad > I.sr) { const f = 1 + (I.biome === 'gobi' ? 0.14 : 0.1) * Math.sin((x * 0.8 + y * 0.35) * 2.6 + fbm(x * 0.3, y * 0.3, 29, 2) * 9) * sstep(I.sr, I.sr * 1.6, rad); r *= f; gg *= f; b *= f; }
        // golden grass and green swales across open country, and wildflowers in the meadows
        if (['steppe', 'grassland', 'prairie', 'plateau', 'highland', 'moor', 'tundra', 'emerald', 'temperate', 'lush'].includes(I.biome)) {
          const gN = fbm(x * 0.17 + 40, y * 0.17, 41, 3), warm = ['steppe', 'grassland', 'prairie', 'plateau'].includes(I.biome);
          const gc = gN > 0.55 ? (warm ? GOLD : MEADOW) : gN < 0.42 ? SWALE : null; if (gc) { const a = (gN > 0.55 ? sstep(0.55, 0.68, gN) : sstep(0.42, 0.3, gN)) * 0.42; r += (gc[0] - r) * a; gg += (gc[1] - gg) * a; b += (gc[2] - b) * a; }
          if (rad > I.sr * 1.2 && fm < 0.2) { const hf = h2(px, py, p * 7 + 3); if (hf > 0.985) { const fc = FLOWER[Math.floor(h2(px >> 2, py >> 2, p) * FLOWER.length)]; r += (fc[0] - r) * 0.6; gg += (fc[1] - gg) * 0.6; b += (fc[2] - b) * 0.6; } }
        }
        // ochre sands, grey gravel plains and red earth, so the deserts are never one flat colour
        if (['desert', 'gobi', 'arid', 'drylands', 'plateau', 'loess'].includes(I.biome)) {
          const dN = fbm(x * 0.11 + 13, y * 0.11, 71, 3), dc = dN > 0.66 && I.biome === 'gobi' ? REDE : dN > 0.56 ? OCHRE : dN < 0.43 ? GRAVEL : null;
          if (dc) { const a = (dN > 0.56 ? sstep(0.56, 0.7, dN) : sstep(0.43, 0.3, dN)) * 0.8; r += (dc[0] - r) * a; gg += (dc[1] - gg) * a; b += (dc[2] - b) * a; }
        }
        // dry riverbeds winding through the barren land
        if (['desert', 'gobi', 'arid', 'drylands', 'plateau', 'steppe', 'redrock', 'loess'].includes(I.biome) && rad > I.sr * 1.1) {
          const wN = Math.abs(fbm(x * 0.09 + p * 0.7, y * 0.09, 51, 3) - 0.5); if (wN < 0.018) { const a = (1 - wN / 0.018) * 0.55; r += (WADI[0] - r) * a; gg += (WADI[1] - gg) * a; b += (WADI[2] - b) * a; }
        }
        // a salt lake: a white crust round a turquoise pool
        if (I.salt) { const dx2 = x - I.salt.x, dy2 = y - I.salt.y, c2 = Math.cos(I.salt.a), s2 = Math.sin(I.salt.a), u2 = (dx2 * c2 + dy2 * s2) / 1.5, w2 = -dx2 * s2 + dy2 * c2, d2 = Math.hypot(u2, w2) / I.salt.r + (vn(x * 0.8, y * 0.8, 61) - 0.5) * 0.35;
          if (d2 < 1) { const sc = d2 < 0.45 ? SALTW : SALT, a = (1 - sstep(0.8, 1, d2)) * 0.85; r += (sc[0] - r) * a; gg += (sc[1] - gg) * a; b += (sc[2] - b) * a; } }
        // packed earth and paving under the town
        if (rad < I.sr * 0.95) { const a = 0.5 * (1 - sstep(I.sr * 0.45, I.sr * 0.95, rad)); r += (PAVE[0] - r) * a; gg += (PAVE[1] - gg) * a; b += (PAVE[2] - b) * a; }
        // rock and scree around the mountains
        for (const m of I.mts) { const d = Math.hypot(x - m.x, y - m.y) / m.r; if (d < 1.45) { const a = (1 - sstep(0.55, 1.45, d)) * 0.85, rc = d < 0.9 ? ROCK : SCREE; r += (rc[0] - r) * a; gg += (rc[1] - gg) * a; b += (rc[2] - b) * a; } }
        if (I.quarry) { const d = Math.hypot(x - I.quarry.x, y - I.quarry.y) / I.quarry.r; if (d < 1) { const a = (1 - sstep(0.6, 1, d)) * 0.8; r += (QUAR[0] - r) * a; gg += (QUAR[1] - gg) * a; b += (QUAR[2] - b) * a; } }
      } else { // neighbouring countries: muted, a little greyer
        const l = (r + gg + b) / 3; r = r * 0.55 + l * 0.45; gg = gg * 0.55 + l * 0.45; b = b * 0.55 + l * 0.45;
      }
      // beaches along the coast
      const ds = bil(dseaF, W, H, x - 0.5, y - 0.5);
      if (ds < 1.25) { const a = (1 - sstep(0.35, 1.25, ds)) * (v > 0 ? 0.72 : 0.4); r += (SAND[0] - r) * a; gg += (SAND[1] - gg) * a; b += (SAND[2] - b) * a; }
      { const l = 0.3 * r + 0.59 * gg + 0.11 * b; r = (l + (r - l) * TONE.sat) * TONE.dim; gg = (l + (gg - l) * TONE.sat) * TONE.dim; b = (l + (b - l) * TONE.sat) * TONE.dim; } // toned down, so the pieces read first
      const sh = bil(shade, hw, hh, x * S2, y * S2) * (1 + det[(py & 127) * DT + (px & 127)]);
      D[o] = r * sh; D[o + 1] = gg * sh; D[o + 2] = b * sh; D[o + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    // country roads: a worn track from each town to its land neighbours, kept on dry land
    const link = new Map();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = G[y * W + x]; if (a <= 0) continue; for (const k of [x + 1 < W ? y * W + x + 1 : -1, y + 1 < H ? (y + 1) * W + x : -1]) { const b = k >= 0 ? G[k] : 0; if (b > 0 && b !== a) { const key = Math.min(a, b) * 4096 + Math.max(a, b); link.set(key, (link.get(key) || 0) + 1); } } }
    g.lineCap = 'round'; g.lineJoin = 'round';
    const roads = [];
    for (const [key, n] of link) {
      if (n < 2) continue;
      const a = info[Math.floor(key / 4096) - 1], b = info[key % 4096 - 1]; if (!a || !b) continue;
      const mx = (a.ax + b.ax) / 2, my = (a.ay + b.ay) / 2, len = Math.hypot(b.ax - a.ax, b.ay - a.ay), bend = (h2(key, 3, 5) - 0.5) * len * 0.35;
      const cx = mx - (b.ay - a.ay) / (len || 1) * bend, cy = my + (b.ax - a.ax) / (len || 1) * bend;
      let dry = true; for (let k = 1; k < 16 && dry; k++) { const t = k / 16, u = 1 - t, x = u * u * a.ax + 2 * u * t * cx + t * t * b.ax, y = u * u * a.ay + 2 * u * t * cy + t * t * b.ay; if (!(G[(y | 0) * W + (x | 0)] > 0)) dry = false; if (a.mts.concat(b.mts).some(m => Math.hypot(x - m.x, y - m.y) < m.r * 0.8)) dry = false; }
      if (dry) roads.push([a.ax * R, a.ay * R, cx * R, cy * R, b.ax * R, b.ay * R]);
    }
    ROADS = roads.map(r => r.map(v => v / R));
    for (const [w, c] of [[R * 0.36, 'rgba(84,64,38,.32)'], [R * 0.2, 'rgba(212,188,140,.85)']]) { g.lineWidth = w; g.strokeStyle = c; for (const r of roads) { g.beginPath(); g.moveTo(r[0], r[1]); g.quadraticCurveTo(r[2], r[3], r[4], r[5]); g.stroke(); } }
    const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.flipY = false; t.repeat.set(1 / W, -1 / H); t.wrapS = t.wrapT = T.ClampToEdgeWrapping;
    t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter;
    return t;
  }

  // ---------- scenery: mountains, hills, woods, orchards, rocks and flocks, merged per territory ----------
  const TREE = Object.fromEntries(Object.entries({ conifer: '#3d5c2f', broad: '#5c7d36', cypress: '#36522a', olive: '#7f8b57', palm: '#6c8f3a', scrub: '#7c7f5a', reed: '#9a9a62', poplar: '#738f44', cactus: '#5d7a4a', saxaul: '#8a9468', tamarisk: '#c98fa4' }).map(([k, v]) => [k, MUTE(v, 0.55)])), TRUNK = '#6b4f33', SAKURA = '#e3b9c4', TAMA2 = '#9aa070', AUTUMN = ['#b8742f', '#a84a2a', '#c99a3a'].map(h => MUTE(h, 0.5)), FRESH = MUTE('#7d9a3e', 0.5), AUTUMN_IN = new Set(['usa', 'jpn', 'chn', 'gbr', 'irl', 'tur']);
  const TREE2 = Object.fromEntries(Object.entries({ conifer: '#4c7a3c', broad: '#6f9a3c', cypress: '#456e35', olive: '#97a56c', palm: '#7fa840', scrub: '#8f9560', poplar: '#86a848' }).map(([k, v]) => [k, lin(v)])), SAKURA2 = lin('#f2b3c6'), AUTUMN2 = ['#d98a35', '#c65a30', '#e0b045'].map(lin);
  function addTree(gb, kind, x, y, z, s, seed) {
    if (LK.hasTree(kind) && curP >= 0) { // most kinds are sculpted originals, drawn as tinted copies
      const R = h2(x * 31, z * 17, seed), q = h2(z * 23, x * 29, seed), o = kind === 'broad' && q > 0.5 ? 'oak' : kind, k = s * (kind === 'broad' ? 1.12 : 1) * (0.86 + q * 0.3);
      inst.push({ p: curP, key: 'tree-' + o, x, y: y - 0.02 * s, z, k, sy: k * (0.9 + R * 0.28), ry: R * 6.28, tint: treeTint(kind, x, z, R) }); return;
    }
    const n0 = gb.w.length; plant(gb, kind, x, y, z, s, seed);
    for (let i = n0; i < gb.w.length; i++) gb.w[i] = -Math.max(0, gb.p[i * 3 + 1] - y - 0.08 * s); // how far each part leans in the wind
  }
  // neighbouring trees lean towards one green, so a wood reads as drifts of colour; autumn and blossom keep their own
  const _tt = new T.Color(), _tw = lin('#a8b04a'), _tc = lin('#2f6a45');
  function treeTint(kind, x, z, R) {
    const id = MAPD.id, c = kind === 'broad' && id === 'jpn' && R > 0.8 ? SAKURA2 : kind === 'broad' && R < 0.14 && AUTUMN_IN.has(id) ? AUTUMN2[Math.floor(R * 21) % 3] : TREE2[kind];
    const own = c === TREE2[kind], d = vn(x * 0.16, z * 0.16, 55), f = 0.82 + h2(x * 7, z * 11, 3) * 0.36;
    _tt.copy(c); if (own) _tt.lerp(d > 0.5 ? _tw : _tc, Math.abs(d - 0.5) * 0.7); return [_tt.r * f, _tt.g * f, _tt.b * f];
  }
  function plant(gb, kind, x, y, z, s, seed) {
    const R = h2(x * 31, z * 17, seed), tint = R < 0.33 ? '#000' : null;
    const c = kind === 'broad' && MAPD.id === 'jpn' && R > 0.84 ? SAKURA : kind === 'broad' && R < 0.14 && AUTUMN_IN.has(MAPD.id) ? AUTUMN[Math.floor(R * 21) % 3] : kind === 'broad' && R > 0.9 ? FRESH : TREE[kind]; // a cherry in blossom among Japan's broadleaves
    if (kind === 'conifer') { gb.add(geo.cyl6, x, y, z, 0.05 * s, 0.2 * s, 0.05 * s, TRUNK); gb.add(geo.cone, x, y + 0.14 * s, z, 0.3 * s, 0.5 * s, 0.3 * s, c, R * 6, 0, 0, 0, 0.1, seed); gb.add(geo.cone, x, y + 0.4 * s, z, 0.22 * s, 0.42 * s, 0.22 * s, c, R * 3, 0, 0, 0, 0.1, seed + 1); }
    else if (kind === 'cypress') { gb.add(geo.cyl6, x, y, z, 0.04 * s, 0.14 * s, 0.04 * s, TRUNK); gb.add(geo.cone, x, y + 0.1 * s, z, 0.13 * s, 0.85 * s, 0.13 * s, c, R * 6, 0, 0, 0, 0.1, seed); }
    else if (kind === 'olive') { gb.add(geo.cyl6, x, y, z, 0.04 * s, 0.16 * s, 0.04 * s, TRUNK); gb.add(geo.ico, x, y + 0.24 * s, z, 0.22 * s, 0.15 * s, 0.22 * s, c, R * 6, 0, 0, 0, 0.12, seed); }
    else if (kind === 'scrub') { for (let i = 0; i < 2; i++) gb.add(geo.ico, x + (i - 0.5) * 0.12 * s, y + 0.04 * s, z + (R - 0.5) * 0.1 * s, (0.11 + i * 0.03) * s, 0.07 * s, (0.1 + i * 0.03) * s, c, R * 6, 0, 0, 0, 0.15, seed + i); }
    else if (kind === 'saxaul') { gb.add(geo.cyl6, x, y, z, 0.03 * s, 0.12 * s, 0.03 * s, '#7a6a55', 0, 0, (R - 0.5) * 0.6); gb.add(geo.ico, x, y + 0.14 * s, z, 0.15 * s, 0.08 * s, 0.13 * s, c, R * 6, 0, 0, 0, 0.15, seed); }
    else if (kind === 'tamarisk') { gb.add(geo.cyl6, x, y, z, 0.025 * s, 0.1 * s, 0.025 * s, '#7a5a44'); gb.add(geo.ico, x, y + 0.16 * s, z, 0.14 * s, 0.14 * s, 0.14 * s, R > 0.5 ? c : TAMA2, R * 6, 0, 0, 0, 0.15, seed); }
    else if (kind === 'reed') { for (let i = 0; i < 4; i++) { const a = i * 1.7 + R * 6; gb.add(geo.cone, x + Math.cos(a) * 0.07 * s, y, z + Math.sin(a) * 0.07 * s, 0.035 * s, (0.3 + ((i * 7 + R * 10) % 3) * 0.06) * s, 0.035 * s, i % 2 ? c : '#b3a774', 0, 0, (i - 1.5) * 0.12, 0, 0.12, seed + i); } }
    else if (kind === 'poplar') { gb.add(geo.cyl6, x, y, z, 0.035 * s, 0.16 * s, 0.035 * s, TRUNK); gb.add(geo.ico, x, y + 0.42 * s, z, 0.11 * s, 0.38 * s, 0.11 * s, c, R * 6, 0, 0, 0, 0.12, seed); }
    else if (kind === 'cactus') { gb.add(geo.cyl6, x, y, z, 0.035 * s, 0.42 * s, 0.035 * s, c); for (const q of [-1, 1]) { gb.add(geo.cyl6, x + q * 0.07 * s, y + (q > 0 ? 0.16 : 0.22) * s, z, 0.022 * s, 0.14 * s, 0.022 * s, c); gb.add(geo.box, x + q * 0.035 * s, y + (q > 0 ? 0.15 : 0.21) * s, z, 0.07 * s, 0.03 * s, 0.03 * s, c); } }
    else if (kind === 'palm') { gb.add(geo.cyl6, x, y, z, 0.035 * s, 0.6 * s, 0.035 * s, '#8a6a45', 0, 0, (R - 0.5) * 0.25); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + R; gb.add(geo.box, x + Math.cos(a) * 0.13 * s, y + 0.56 * s, z + Math.sin(a) * 0.13 * s, 0.3 * s, 0.025 * s, 0.08 * s, c, -a, 0, 0, -0.35); } }
    else { gb.add(geo.cyl6, x, y, z, 0.05 * s, 0.22 * s, 0.05 * s, TRUNK); gb.add(geo.ico, x, y + 0.36 * s, z, 0.27 * s, 0.25 * s, 0.27 * s, c, R * 6, 0, 0, 0, 0.12, seed); }
  }
  function addMountain(m, y, snowy, seed, tint, dry) {
    const kind = snowy && m.h > 1.5 ? 'alp' : dry ? 'dry' : 'rock', v = seed % 3, k = m.r * 1.22;
    inst.push({ p: curP, key: `mt-${kind}-${v}`, x: m.x, y: y - 0.03, z: m.y, k, sy: m.h * (kind === 'dry' ? 1.0 : 1.28), sz: k * (0.86 + (seed % 7) * 0.045), ry: (seed % 63) / 10, tint: LC(tint) });
  }

  // ---------- the countryside: hamlets, farmsteads, castles, mines, harbours and pastures, placed by what each province makes ----------
  // All of it is static scenery built once per map, in the campaign's own building style. It never changes the rules.
  const HAY = '#d8b65a', STRAW = '#c9a24c', DARK = '#2b2620', IRON = '#4b4a48', RUST = '#8a4a2c';
  const CULT = {
    tur: { barn: '#b4532d', mill: 1, fort: 'stone', camp: 'tent' }, irq: { barn: '#c4a677', fort: 'mud', camp: 'tent' }, pak: { barn: '#b9785a', fort: 'mud', camp: 'tent' },
    chn: { barn: '#4b5059', fort: 'gate', camp: 'yurt' }, jpn: { barn: '#3d4249', fort: 'tenshu' },
    usa: { barn: '#8e2f25', mill: 2, fort: 'stockade' }, irl: { barn: '#b99a5c', mill: 1, fort: 'stone' }, gbr: { barn: '#55606b', mill: 1, fort: 'stone' },
  };
  const cultOf = () => CULT[MAPD.id] || CULT.tur;
  let ROADS = [];
  // a free spot beside one of the province's roads, so villages line the tracks between towns
  function roadSpot(I, i, R, occ, r, minRad) {
    const mine = ROADS.filter(q => (Math.abs(q[0] - I.ax) < 0.01 && Math.abs(q[1] - I.ay) < 0.01) || (Math.abs(q[4] - I.ax) < 0.01 && Math.abs(q[5] - I.ay) < 0.01));
    for (let t = 0; t < 24 && mine.length; t++) {
      const q = mine[Math.floor(R() * mine.length)], u = 0.12 + R() * 0.76, v = 1 - u, side = (R() < 0.5 ? -1 : 1) * (0.45 + R() * 0.2);
      const x0 = v * v * q[0] + 2 * u * v * q[2] + u * u * q[4], y0 = v * v * q[1] + 2 * u * v * q[3] + u * u * q[5];
      const tx = 2 * v * (q[2] - q[0]) + 2 * u * (q[4] - q[2]), ty = 2 * v * (q[3] - q[1]) + 2 * u * (q[5] - q[3]), l = Math.hypot(tx, ty) || 1;
      const x = x0 - ty / l * side, y = y0 + tx / l * side, k = (y | 0) * W + (x | 0);
      if (G[k] !== i + 1 || dins[k] < 1.5 || Math.hypot(x - I.ax, y - I.ay) < minRad) continue;
      if (I.mts.some(m => Math.hypot(x - m.x, y - m.y) < m.r * 1.05 + r) || occ.some(o => Math.hypot(x - o.x, y - o.y) < o.r + r)) continue;
      occ.push({ x, y, r }); return { x, y };
    }
    return null;
  }
  // a free spot inside the province, clear of mountains, the town centre and anything already placed
  function spot(I, i, R, occ, r, minRad, maxRad = 1e9, edge = 2) {
    for (let t = 0; t < 40; t++) {
      const k = I.cells[Math.floor(R() * I.cells.length)]; if (dins[k] < edge) continue;
      const x = (k % W) + 0.2 + R() * 0.6, y = ((k / W) | 0) + 0.2 + R() * 0.6, rad = Math.hypot(x - I.ax, y - I.ay);
      if (rad < minRad || rad > maxRad || G[(y | 0) * W + (x | 0)] !== i + 1) continue;
      if (I.mts.some(m => Math.hypot(x - m.x, y - m.y) < m.r * 1.05 + r)) continue;
      if (I.quarry && Math.hypot(x - I.quarry.x, y - I.quarry.y) < I.quarry.r + r) continue;
      if (occ.some(o => Math.hypot(x - o.x, y - o.y) < o.r + r)) continue;
      occ.push({ x, y, r }); return { x, y };
    }
    return null;
  }
  function hamlet(gb, B, x, y, z, s, R, seed, n, carved) {
    const a0 = R() * 6.28;
    if (carved && sculpt('village', x, y, z, s * 0.95, a0)) return;
    for (let k = 0; k < n; k++) { const a = a0 + k / n * 6.28 + (R() - 0.5) * 0.5, rr = (0.2 + R() * 0.16) * s; house(gb, B, x + Math.cos(a) * rr, y, z + Math.sin(a) * rr, s * (0.68 + R() * 0.16), a + Math.PI / 2, seed + k, false); }
    if (R() < 0.6) { gb.add(geo.cone8, x + (R() - 0.5) * 0.2 * s, y, z + (R() - 0.5) * 0.2 * s, 0.07 * s, 0.13 * s, 0.07 * s, HAY); }
    if (R() < 0.5) addTree(gb, 'broad', x + 0.55 * s * (R() < 0.5 ? -1 : 1), y, z + (R() - 0.5) * 0.5 * s, s * 0.55, seed);
  }
  function barn(gb, B, x, y, z, s, ry, col, seed) {
    const w = 0.5 * s, d = 0.34 * s, h = 0.28 * s;
    gb.add(geo.box, x, y, z, w, h, d, col, ry, 0, 0, 0, 0.06, seed);
    gb.add(geo.wedge, x, y + h, z, w * 1.08, d * 1.1, d * 1.12, B.flat ? B.roof : B.roof2, ry + Math.PI / 2, 0, 0, 0, 0.06, seed);
    gb.add(geo.box, x + Math.cos(ry) * w * 0.02, y, z - Math.sin(ry) * w * 0.02, w * 0.3, h * 0.7, d * 1.02, DARK, ry);
  }
  function farmstead(gb, B, C, x, y, z, s, R, seed, kind, carved) {
    const ry = R() * 6.28;
    if (carved && sculpt('farm', x, y, z, s, ry)) return;
    if (C.mill === 2) { const sx = x - Math.cos(ry) * 0.45 * s, sz = z + Math.sin(ry) * 0.45 * s; gb.add(geo.cyl, sx, y, sz, 0.09 * s, 0.5 * s, 0.09 * s, '#c9c4b8'); gb.add(geo.dome, sx, y + 0.5 * s, sz, 0.09 * s, 0.07 * s, 0.09 * s, '#8a8f94'); }
    if (sculpt('tractor', x + Math.cos(ry) * 0.5 * s, y, z + 0.5 * s, s, R() * 6.28)) { sculpt('farm', x, y, z, s * 0.9, ry); return; }
    house(gb, B, x, y, z, s * 0.75, ry, seed, false);
    barn(gb, B, x + Math.cos(ry) * 0.55 * s, y, z - Math.sin(ry) * 0.55 * s, s * 0.85, ry, kind === 'paddy' || kind === 'tea' ? B.wall : C.barn, seed + 1);
    if (kind === 'paddy' || kind === 'tea') { for (let k = 0; k < 3; k++) gb.add(geo.box, x + (k - 1) * 0.14 * s, y, z + 0.42 * s, 0.02 * s, 0.14 * s, 0.24 * s, WOOD, ry); gb.add(geo.box, x, y + 0.14 * s, z + 0.42 * s, 0.32 * s, 0.03 * s, 0.26 * s, STRAW, ry); }
    else for (let k = 0; k < 3; k++) { const a = ry + 2 + k * 0.7, rr = 0.5 * s; const hx = x + Math.cos(a) * rr, hz = z - Math.sin(a) * rr; if (B.flat) gb.add(geo.dome, hx, y, hz, 0.1 * s, 0.12 * s, 0.1 * s, HAY); else { gb.add(geo.cyl, hx, y, hz, 0.075 * s, 0.1 * s, 0.075 * s, HAY); gb.add(geo.cone8, hx, y + 0.1 * s, hz, 0.085 * s, 0.09 * s, 0.085 * s, STRAW); } }
    // a fence along one side
    for (let k = 0; k < 5; k++) { const u = (k - 2) * 0.2 * s; gb.add(geo.cyl6, x + Math.cos(ry + 1.57) * u - Math.sin(ry + 1.57) * 0.75 * s * 0 + Math.cos(ry) * -0.45 * s, y, z - Math.sin(ry + 1.57) * u - Math.sin(ry) * -0.45 * s, 0.012 * s, 0.09 * s, 0.012 * s, WOOD); }
  }
  function windmill(gb, B, C, x, y, z, s, R, seed) {
    if (sculpt('mill', x, y, z, s, (R() - 0.5) * 1.6)) return;
    if (C.mill === 2) { // a farm windpump: a lattice tower and a wheel of vanes
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) gb.add(geo.cyl6, x + dx * 0.07 * s, y, z + dz * 0.07 * s, 0.01 * s, 0.75 * s, 0.01 * s, IRON, 0, 0, -dz * 0.08, dx * 0.08);
      gb.add(geo.cyl, x, y + 0.75 * s, z + 0.03 * s, 0.17 * s, 0.02 * s, 0.17 * s, '#b9b4aa', 0, 0, Math.PI / 2);
      gb.add(geo.box, x, y + 0.72 * s, z - 0.12 * s, 0.03 * s, 0.08 * s, 0.22 * s, '#9a948a');
      return;
    }
    gb.add(geo.taper, x, y, z, 0.13 * s, 0.46 * s, 0.13 * s, B.wall, 0, 0, 0, 0, 0.04, seed);
    gb.add(geo.cone8, x, y + 0.46 * s, z, 0.14 * s, 0.14 * s, 0.14 * s, B.roof);
    const a = R() * 6.28;
    for (let k = 0; k < 4; k++) { const t = a + k * Math.PI / 2; gb.add(geo.box, x + Math.cos(t) * 0.16 * s, y + 0.44 * s + Math.sin(t) * 0.16 * s, z + 0.14 * s, 0.32 * s, 0.035 * s, 0.01 * s, '#efe6d2', 0, 0, 0, t); }
  }
  // ---------- sculpted landmark models (js/models3d.js): one instanced draw call per model, primitives as fallback ----------
  let inst = [], instMeshes = [], curP = -1;
  const MD = typeof MODELS3D !== 'undefined' ? MODELS3D : null;
  let homes = null; // while a tile is being dressed: where its houses and castle go (they change with the game, the rest never does)
  function sculpt(piece, x, y, z, s, ry) {
    if (!MD || Q.deco < 0.3) return false;
    const vs = MD.versions(MAPD.id, piece), key = vs[Math.floor(h2(x * 19, z * 23, 5) * vs.length)], m = key && MD.get(key, s); if (!m) return false;
    (homes || inst).push({ p: curP, key, x, y, z, k: m.k, ry }); return true;
  }
  const _im = new T.Matrix4(), _iq = new T.Quaternion(), _ip = new T.Vector3(), _is = new T.Vector3(), _iy = new T.Vector3(0, 1, 0);
  function instMatrix(o, lift) { _iq.setFromAxisAngle(_iy, o.ry); _ip.set(o.x, o.y + lift, o.z); _is.set(o.k, o.sy || o.k, o.sz || o.k); return _im.compose(_ip, _iq, _is); }
  function buildInstances() {
    instMeshes = []; const by = {};
    for (const o of inst) (by[o.key] || (by[o.key] = [])).push(o);
    for (const key in by) {
      const list = by[key], tree = key.startsWith('tree-'), own = tree || key.startsWith('mt-');
      const m = new T.InstancedMesh(own ? LK.get(key) : MD.geo[key], tree ? MAT.tree : own ? MAT.rock : paintedMat(key), list.length);
      list.forEach((o, j) => { m.setMatrixAt(j, instMatrix(o, 0)); if (o.tint) m.setColorAt(j, Array.isArray(o.tint) ? _c.fromArray(o.tint) : o.tint); o.mesh = m; o.j = j; (tiles[o.p].inst || (tiles[o.p].inst = [])).push(o); });
      m.instanceMatrix.needsUpdate = true; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.key = key;
      m.userData.p = -1; m.userData.ps = list.map(o => o.p); root.add(m); instMeshes.push(m);
      if (!tree) pickList.push(m); // a click on a tree falls through to the ground it stands on, which is the same province
    }
    st.sculpted = inst.filter(o => !/^(tree|mt)-/.test(o.key)).length;
  }
  // the houses and castles that come and go with the game: one mesh per model, laid out again when a tile changes or moves
  let homeMesh = {}, homesDirty = true;
  function layHomes() {
    homesDirty = false; const n = {};
    for (const t of tiles) for (const o of t.homes || []) n[o.key] = (n[o.key] || 0) + 1;
    for (const key in n) if (!homeMesh[key] || homeMesh[key].userData.cap < n[key]) {
      const cap = Math.ceil(n[key] * 1.3) + 8, m = new T.InstancedMesh(MD.geo[key], paintedMat(key), cap); if (homeMesh[key]) { root.remove(homeMesh[key]); homeMesh[key].dispose(); }
      m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData = { p: -1, cap, key }; root.add(m); homeMesh[key] = m;
    }
    const at = {}; for (const t of tiles) for (const o of t.homes || []) { const j = at[o.key] = (at[o.key] === undefined ? 0 : at[o.key] + 1); homeMesh[o.key].setMatrixAt(j, instMatrix(o, t.mesh.position.y)); }
    for (const key in homeMesh) { homeMesh[key].count = n[key] || 0; homeMesh[key].visible = !!n[key]; homeMesh[key].instanceMatrix.needsUpdate = true; }
  }
  function liftInstances(t) {
    const y = t.mesh.position.y; if (t.iy === y) return; t.iy = y;
    for (const o of t.inst) { o.mesh.setMatrixAt(o.j, instMatrix(o, y)); o.mesh.instanceMatrix.needsUpdate = true; }
  }
  function castle(gb, B, C, x, y, z, s, R, seed) {
    if (sculpt('castle', x, y, z, s, R() * 6.28)) return;
    if (C.fort === 'tenshu') { // a castle keep on a sloping stone base, roofs stacked above white walls
      gb.add(geo.taper, x, y, z, 0.42 * s, 0.28 * s, 0.42 * s, '#9c968a', Math.PI / 7);
      for (let k = 0; k < 3; k++) { const w = (0.5 - k * 0.11) * s, yy = y + 0.28 * s + k * 0.22 * s; gb.add(geo.box, x, yy, z, w, 0.16 * s, w * 0.8, '#efeae0'); gb.add(geo.pyr, x, yy + 0.15 * s, z, w * 0.82, 0.11 * s, w * 0.7, B.roof); }
      gb.add(geo.cone, x, y + 0.98 * s, z, 0.03 * s, 0.08 * s, 0.03 * s, '#d4b15a');
      for (const k of [-1, 1]) gb.add(geo.box, x + k * 0.55 * s, y, z + 0.2 * s, 0.5 * s, 0.16 * s, 0.08 * s, '#a59e90', k * 0.4);
      return;
    }
    if (C.fort === 'gate') { // a city gate: a grey brick wall pierced by an arch, a two-storey red gate tower on top
      const ry = R() * 6.28, c = Math.cos(ry), sn = Math.sin(ry);
      gb.add(geo.box, x, y, z, 1.0 * s, 0.32 * s, 0.34 * s, '#8f8b84', ry); gb.add(geo.box, x + sn * 0.171 * s, y, z + c * 0.171 * s, 0.16 * s, 0.2 * s, 0.01 * s, DARK, ry);
      for (const q of [-1, 1]) gb.add(geo.box, x + c * q * 0.62 * s, y, z - sn * q * 0.62 * s, 0.3 * s, 0.26 * s, 0.24 * s, '#99958d', ry);
      gb.add(geo.box, x, y + 0.32 * s, z, 0.5 * s, 0.16 * s, 0.22 * s, '#9b3b2b', ry); gb.add(geo.box, x, y + 0.48 * s, z, 0.66 * s, 0.025 * s, 0.34 * s, B.roof, ry); gb.add(geo.pyr, x, y + 0.5 * s, z, 0.38 * s, 0.1 * s, 0.2 * s, B.roof, ry);
      gb.add(geo.box, x, y + 0.58 * s, z, 0.34 * s, 0.1 * s, 0.15 * s, '#9b3b2b', ry); gb.add(geo.box, x, y + 0.68 * s, z, 0.5 * s, 0.02 * s, 0.26 * s, B.roof, ry); gb.add(geo.pyr, x, y + 0.69 * s, z, 0.28 * s, 0.11 * s, 0.15 * s, B.roof, ry);
      return;
    }
    if (C.fort === 'stockade') { // a timber fort: a square of pointed logs, blockhouses at two corners
      const r = 0.42 * s, n = 9;
      for (let side = 0; side < 4; side++) for (let k = 0; k < n; k++) { const u = (k / (n - 1) - 0.5) * 2 * r, px = side % 2 ? (side === 1 ? r : -r) : u, pz = side % 2 ? u : (side === 0 ? -r : r); gb.add(geo.cyl6, x + px, y, z + pz, 0.035 * s, 0.24 * s, 0.035 * s, '#7a5a3a'); }
      for (const [dx, dz] of [[-1, -1], [1, 1]]) { gb.add(geo.box, x + dx * r, y, z + dz * r, 0.22 * s, 0.34 * s, 0.22 * s, '#8a6a46', 0.785); gb.add(geo.pyr, x + dx * r, y + 0.34 * s, z + dz * r, 0.2 * s, 0.12 * s, 0.2 * s, '#5b4632'); }
      house(gb, B, x, y, z, s * 0.7, 0, seed, false);
      return;
    }
    // stone or mud brick: a curtain wall with four towers, a gatehouse and a tall keep
    const r = 0.46 * s, wallH = 0.24 * s, tw = C.fort === 'mud' ? B.stone : B.stone;
    const ry = R() * 1.5;
    const P4 = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [a * Math.cos(ry) - b * Math.sin(ry), a * Math.sin(ry) + b * Math.cos(ry)]);
    for (let k = 0; k < 4; k++) { const [ax, az] = P4[k], [bx, bz] = P4[(k + 1) % 4], mx = (ax + bx) / 2, mz = (az + bz) / 2, ang = Math.atan2(bz - az, bx - ax); gb.add(geo.box, x + mx * r, y, z + mz * r, 2 * r * 1.02, wallH, 0.08 * s, tw, -ang); }
    for (const [ax, az] of P4) { gb.add(geo.cyl, x + ax * r, y, z + az * r, 0.1 * s, 0.36 * s, 0.1 * s, B.tower); towerTop(gb, B, x + ax * r, y + 0.36 * s, z + az * r, 0.1 * s, s); }
    gb.add(geo.box, x, y, z, 0.3 * s, 0.6 * s, 0.3 * s, B.tower, ry); towerTop(gb, B, x, y + 0.6 * s, z, 0.17 * s, s);
    gb.add(geo.cyl6, x, y + 0.6 * s, z, 0.008 * s, 0.32 * s, 0.008 * s, WOOD); gb.add(geo.box, x + 0.06 * s, y + 0.84 * s, z, 0.12 * s, 0.07 * s, 0.005 * s, '#d4b15a');
  }
  // what kind of workings a mining or quarrying product suggests
  function mineKind(pr) {
    if (/oil|gas|refin/i.test(pr)) return 'oil';
    if (/salt|potash|phosphate/i.test(pr)) return 'salt';
    if (/marble|limestone|granite|stone|slate|cement|brick|meerschaum|quarr|fuller/i.test(pr)) return 'quarry';
    if (/hydropower/i.test(pr)) return 'dam';
    return 'mine';
  }
  function workings(gb, kind, x, y, z, s, R, seed) {
    // the sculpted pit head (an oil field in Iraq, where the oil is what comes out of the ground)
    if ((kind === 'mine' || (kind === 'oil' && MAPD.id === 'irq')) && sculpt('mine', x, y, z, s, R() * 6.28)) return;
    if (kind === 'oil') {
      for (let k = 0; k < 2; k++) { const px = x + (k - 0.5) * 0.7 * s, pz = z + (R() - 0.5) * 0.3 * s; gb.add(geo.cone, px, y, pz, 0.16 * s, 0.72 * s, 0.16 * s, IRON); gb.add(geo.box, px, y, pz, 0.26 * s, 0.04 * s, 0.26 * s, DARK); }
      for (let k = 0; k < 3; k++) gb.add(geo.cyl, x + (k - 1) * 0.26 * s, y, z + 0.5 * s, 0.1 * s, 0.16 * s, 0.1 * s, k % 2 ? '#d7d2c6' : '#c8c2b4');
      return;
    }
    if (kind === 'salt') { for (let k = 0; k < 6; k++) gb.add(geo.box, x + (k % 3 - 1) * 0.34 * s, y, z + ((k / 3) | 0) * 0.3 * s, 0.3 * s, 0.015 * s, 0.26 * s, k % 2 ? '#f4f1ea' : '#e7e3da'); gb.add(geo.cone8, x + 0.62 * s, y, z, 0.14 * s, 0.16 * s, 0.14 * s, '#faf8f2'); return; }
    if (kind === 'dam') { gb.add(geo.box, x, y, z, 0.9 * s, 0.22 * s, 0.12 * s, '#bdb8ad', R()); gb.add(geo.box, x, y, z + 0.2 * s, 0.6 * s, 0.01 * s, 0.4 * s, '#3f7f93', R()); return; }
    if (kind === 'quarry') {
      for (let k = 0; k < 5; k++) gb.add(geo.box, x + (R() - 0.5) * 0.8 * s, y, z + (R() - 0.5) * 0.6 * s, 0.14 * s, 0.1 * s, 0.1 * s, k % 2 ? '#e4ddd0' : '#cfc6b6', R() * 3);
      // a timber crane with its jib over the cut
      gb.add(geo.cyl6, x - 0.35 * s, y, z - 0.2 * s, 0.016 * s, 0.55 * s, 0.016 * s, WOOD); gb.add(geo.box, x - 0.18 * s, y + 0.52 * s, z - 0.2 * s, 0.38 * s, 0.02 * s, 0.02 * s, WOOD, 0, 0, 0, -0.35);
      return;
    }
    // a pit head: winding tower, engine house with chimney, spoil heap and a line of carts
    for (const [dx, dz] of [[-1, 0], [1, 0]]) gb.add(geo.box, x + dx * 0.08 * s, y, z, 0.025 * s, 0.6 * s, 0.025 * s, WOOD, 0, 0, 0, -dx * 0.12);
    gb.add(geo.cyl, x, y + 0.56 * s, z, 0.09 * s, 0.02 * s, 0.09 * s, IRON, 0, 0, Math.PI / 2);
    gb.add(geo.box, x + 0.36 * s, y, z + 0.05 * s, 0.32 * s, 0.22 * s, 0.24 * s, '#8b7d6b'); gb.add(geo.wedge, x + 0.36 * s, y + 0.22 * s, z + 0.05 * s, 0.34 * s, 0.1 * s, 0.26 * s, '#4e4a46', Math.PI / 2);
    gb.add(geo.cyl, x + 0.5 * s, y, z + 0.14 * s, 0.035 * s, 0.52 * s, 0.035 * s, RUST);
    gb.add(geo.cone8, x - 0.48 * s, y, z + 0.3 * s, 0.32 * s, 0.26 * s, 0.32 * s, '#5d5853');
    for (let k = 0; k < 3; k++) gb.add(geo.box, x - 0.1 * s + k * 0.13 * s, y, z + 0.36 * s, 0.09 * s, 0.06 * s, 0.07 * s, RUST);
    gb.add(geo.box, x, y, z + 0.36 * s, 0.6 * s, 0.006 * s, 0.03 * s, IRON);
  }
  function paddock(gb, x, y, z, s, R, seed, cattle) {
    const r = 0.55 * s, n = 14;
    for (let k = 0; k < n; k++) { const a = k / n * 6.28, b = (k + 1) / n * 6.28; gb.add(geo.cyl6, x + Math.cos(a) * r, y, z + Math.sin(a) * r * 0.75, 0.011 * s, 0.09 * s, 0.011 * s, WOOD); gb.add(geo.box, x + (Math.cos(a) + Math.cos(b)) / 2 * r, y + 0.065 * s, z + (Math.sin(a) + Math.sin(b)) / 2 * r * 0.75, 2 * r * Math.sin(Math.PI / n) * 1.05, 0.012 * s, 0.01 * s, '#8a6a46', -(a + b) / 2 + Math.PI / 2); }
    for (let k = 0; k < 5; k++) {
      const a = R() * 6.28, rr = R() * r * 0.7, px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr * 0.75, ry = R() * 6.28;
      if (cattle) { const c = ['#6b4a32', '#2f2a26', '#efe9dc'][k % 3]; gb.add(geo.box, px, y + 0.04 * s, pz, 0.18 * s, 0.09 * s, 0.08 * s, c, ry); gb.add(geo.box, px + Math.cos(ry) * 0.1 * s, y + 0.08 * s, pz - Math.sin(ry) * 0.1 * s, 0.06 * s, 0.06 * s, 0.05 * s, c, ry); for (const q of [-1, 1]) gb.add(geo.box, px + Math.cos(ry) * q * 0.06 * s, y, pz - Math.sin(ry) * q * 0.06 * s, 0.03 * s, 0.05 * s, 0.07 * s, '#2a2420', ry); }
      else { gb.add(geo.ico, px, y + 0.06 * s, pz, 0.08 * s, 0.055 * s, 0.06 * s, '#efe8d6', ry); gb.add(geo.box, px + Math.cos(ry) * 0.07 * s, y + 0.06 * s, pz - Math.sin(ry) * 0.07 * s, 0.04 * s, 0.04 * s, 0.035 * s, '#3a3128', ry); }
    }
  }
  function lumberCamp(gb, B, x, y, z, s, R, seed) {
    house(gb, B, x, y, z, s * 0.62, R() * 6, seed, false);
    for (let k = 0; k < 5; k++) gb.add(geo.cyl6, x + 0.38 * s, y + 0.035 * s + (k > 2 ? 0.06 * s : 0), z - 0.12 * s + (k % 3) * 0.07 * s + (k > 2 ? 0.035 * s : 0), 0.035 * s, 0.4 * s, 0.035 * s, k % 2 ? '#8b6a44' : '#7a5a39', 0, 0, Math.PI / 2, 0);
    for (let k = 0; k < 3; k++) gb.add(geo.cyl6, x - 0.3 * s + k * 0.12 * s, y, z + 0.34 * s, 0.04 * s, 0.05 * s, 0.04 * s, '#9b7b52');
  }
  function boat(gb, x, z, s, ry, sail) {
    gb.add(geo.box, x, 0.02, z, 0.34 * s, 0.07 * s, 0.12 * s, '#5d4330', ry); gb.add(geo.box, x, 0.08 * s, z, 0.3 * s, 0.015 * s, 0.1 * s, '#8a6a46', ry);
    if (sail) { gb.add(geo.cyl6, x, 0.05, z, 0.008 * s, 0.4 * s, 0.008 * s, WOOD); gb.add(geo.box, x, 0.14 * s, z, 0.005 * s, 0.24 * s, 0.16 * s, '#f1e8d4', ry + Math.PI / 2); }
  }
  // a fishing harbour: a jetty at sea level off the nearest stretch of coast, boats at their moorings and a hut on the shore
  function harbour(gb, I, i, top, s, R, occ) {
    let best = null;
    for (const k of I.cells) { if (dsea[k] !== 1) continue; const x = (k % W) + 0.5, y = ((k / W) | 0) + 0.5, d = Math.hypot(x - I.ax, y - I.ay) + R() * 2; if (d > I.sr * 1.2 && (!best || d < best.d)) best = { k, x, y, d }; }
    if (!best) return;
    const bx = best.k % W, by = (best.k / W) | 0; let dx = 0, dz = 0;
    for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = bx + ox, ny = by + oz; if (nx >= 0 && ny >= 0 && nx < W && ny < H && G[ny * W + nx] === 0) { dx += ox; dz += oz; } }
    const l = Math.hypot(dx, dz); if (!l) return; dx /= l; dz /= l;
    const ex = best.x + dx * 0.62, ez = best.y + dz * 0.62, ang = Math.atan2(-dz, dx);
    gb.add(geo.box, ex + dx * 0.4 * s, 0.1, ez + dz * 0.4 * s, 0.9 * s, 0.04 * s, 0.12 * s, '#8a6a46', ang);
    for (let k = 0; k < 4; k++) { const u = k * 0.27 * s; for (const q of [-1, 1]) gb.add(geo.cyl6, ex + dx * u - dz * q * 0.06 * s, -0.1, ez + dz * u + dx * q * 0.06 * s, 0.012 * s, 0.24, 0.012 * s, '#5b4632'); }
    boat(gb, ex + dx * 0.45 * s - dz * 0.2 * s, ez + dz * 0.45 * s + dx * 0.2 * s, s, ang + 0.1, true);
    boat(gb, ex + dx * 0.75 * s + dz * 0.22 * s, ez + dz * 0.75 * s - dx * 0.22 * s, s * 0.85, ang - 0.2, false);
    const hx = best.x - dx * 0.25, hz = best.y - dz * 0.25; occ.push({ x: hx, y: hz, r: 0.5 });
    gb.add(geo.box, hx, top, hz, 0.3 * s, 0.18 * s, 0.22 * s, '#b49b78', ang); gb.add(geo.wedge, hx, top + 0.18 * s, hz, 0.32 * s, 0.1 * s, 0.24 * s, '#6d5038', ang + Math.PI / 2);
    for (let k = 0; k < 2; k++) gb.add(geo.box, hx + dz * (0.3 + k * 0.1) * s, top, hz - dx * (0.3 + k * 0.1) * s, 0.01 * s, 0.14 * s, 0.2 * s, '#6e6152', ang); // drying nets
  }
  // ---------- more life in the land: shrines, ruins, watchtowers, carts, camps, oases and field walls ----------
  const STONE = '#b9b1a2', LIME = '#eee8da';
  function shrine(gb, B, x, y, z, s, R, seed) {
    const id = MAPD.id, ry = R() * 6.28;
    if (sculpt('shrine', x, y, z, s, ry)) return;
    if (id === 'jpn') { // a torii gate before a small hall
      const c = '#b8382a'; for (const q of [-1, 1]) gb.add(geo.cyl, x + Math.cos(ry) * q * 0.16 * s, y, z - Math.sin(ry) * q * 0.16 * s, 0.022 * s, 0.34 * s, 0.022 * s, c);
      gb.add(geo.box, x, y + 0.34 * s, z, 0.46 * s, 0.035 * s, 0.05 * s, '#2b2620', ry); gb.add(geo.box, x, y + 0.28 * s, z, 0.38 * s, 0.025 * s, 0.035 * s, c, ry);
      const hx = x - Math.sin(ry) * 0.42 * s, hz = z - Math.cos(ry) * 0.42 * s; gb.add(geo.box, hx, y, hz, 0.3 * s, 0.16 * s, 0.22 * s, '#c9a77c', ry); gb.add(geo.wedge, hx, y + 0.16 * s, hz, 0.38 * s, 0.12 * s, 0.28 * s, '#3d4249', ry + Math.PI / 2);
    } else if (id === 'chn') { // a slender brick pagoda
      for (let k = 0; k < 5; k++) { const w = (0.2 - k * 0.025) * s, yy = y + k * 0.13 * s; gb.add(geo.cyl, x, yy, z, w, 0.1 * s, w, '#c9b48e'); gb.add(geo.cone8, x, yy + 0.09 * s, z, w * 1.5, 0.05 * s, w * 1.5, '#4b5059'); }
      gb.add(geo.cone, x, y + 0.7 * s, z, 0.02 * s, 0.1 * s, 0.02 * s, '#d4b15a');
    } else if (id === 'usa') { // a white clapboard church with a steeple
      gb.add(geo.box, x, y, z, 0.26 * s, 0.22 * s, 0.4 * s, LIME, ry); gb.add(geo.wedge, x, y + 0.22 * s, z, 0.28 * s, 0.12 * s, 0.42 * s, '#4e4a46', ry);
      const tx = x + Math.sin(ry) * 0.2 * s, tz = z + Math.cos(ry) * 0.2 * s; gb.add(geo.box, tx, y, tz, 0.12 * s, 0.42 * s, 0.12 * s, LIME, ry); gb.add(geo.pyr, tx, y + 0.42 * s, tz, 0.1 * s, 0.26 * s, 0.1 * s, '#4e4a46', ry);
    } else if (id === 'irl' || id === 'gbr') { // a stone chapel, or a round tower in Ireland
      if (id === 'irl' && R() < 0.5) { gb.add(geo.cyl, x, y, z, 0.07 * s, 0.7 * s, 0.07 * s, '#a8a091'); gb.add(geo.cone8, x, y + 0.7 * s, z, 0.08 * s, 0.14 * s, 0.08 * s, '#6b6458'); }
      else { gb.add(geo.box, x, y, z, 0.24 * s, 0.2 * s, 0.4 * s, '#b3ab9b', ry); gb.add(geo.wedge, x, y + 0.2 * s, z, 0.26 * s, 0.13 * s, 0.42 * s, '#55606b', ry); const tx = x + Math.sin(ry) * 0.22 * s, tz = z + Math.cos(ry) * 0.22 * s; gb.add(geo.box, tx, y, tz, 0.14 * s, 0.36 * s, 0.14 * s, '#a8a091', ry); for (let k = 0; k < 4; k++) { const a = ry + k * Math.PI / 2 + Math.PI / 4; gb.add(geo.box, tx + Math.cos(a) * 0.06 * s, y + 0.36 * s, tz + Math.sin(a) * 0.06 * s, 0.03 * s, 0.05 * s, 0.03 * s, '#a8a091'); } }
    } else { // a domed tomb with a slim minaret
      gb.add(geo.cyl, x, y, z, 0.16 * s, 0.18 * s, 0.16 * s, LIME); gb.add(geo.dome, x, y + 0.18 * s, z, 0.16 * s, 0.16 * s, 0.16 * s, id === 'irq' ? '#3f7fa0' : id === 'pak' ? '#e9e2d0' : '#8b939a');
      const mx = x + Math.cos(ry) * 0.3 * s, mz = z + Math.sin(ry) * 0.3 * s; gb.add(geo.cyl, mx, y, mz, 0.03 * s, 0.62 * s, 0.03 * s, LIME); gb.add(geo.cyl, mx, y + 0.46 * s, mz, 0.045 * s, 0.025 * s, 0.045 * s, LIME); gb.add(geo.cone8, mx, y + 0.62 * s, mz, 0.035 * s, 0.13 * s, 0.035 * s, '#8b939a');
    }
  }
  function ruins(gb, x, y, z, s, R) {
    const id = MAPD.id;
    if (id === 'irq') { // a tell: a low mound with the stubs of mud brick walls, like Babylon or Ur
      gb.add(geo.ball, x, y - 0.08 * s, z, 0.55 * s, 0.2 * s, 0.45 * s, MUTE('#bfa37a'));
      for (let k = 0; k < 6; k++) gb.add(geo.box, x + (k % 3 - 1) * 0.22 * s, y + 0.05 * s, z + ((k / 3) | 0) * 0.22 * s - 0.11 * s, (0.16 + R() * 0.1) * s, (0.06 + R() * 0.12) * s, 0.04 * s, '#c2a274', (k % 2) * Math.PI / 2);
      return;
    }
    if (id === 'pak') { // Gandhara: a brick stupa on a square plinth among low walls, like Taxila
      gb.add(geo.box, x, y, z, 0.42 * s, 0.08 * s, 0.42 * s, '#b9775a'); gb.add(geo.cyl, x, y + 0.08 * s, z, 0.15 * s, 0.08 * s, 0.15 * s, '#b06d50'); gb.add(geo.dome, x, y + 0.16 * s, z, 0.15 * s, 0.13 * s, 0.15 * s, '#b9775a'); gb.add(geo.box, x, y + 0.28 * s, z, 0.05 * s, 0.05 * s, 0.05 * s, '#a8684b');
      for (let k = 0; k < 4; k++) gb.add(geo.box, x + (k % 2 ? 0.38 : -0.38) * s, y, z + (k < 2 ? -0.2 : 0.2) * s, 0.24 * s, (0.04 + R() * 0.05) * s, 0.04 * s, '#b06d50', k * 0.4);
      return;
    }
    if (id === 'chn') { // a crumbling rammed earth beacon tower and a broken length of wall
      gb.add(geo.taper, x, y, z, 0.16 * s, 0.42 * s, 0.16 * s, '#c2a678', 0.785); gb.add(geo.box, x + 0.3 * s, y, z + 0.05 * s, 0.4 * s, 0.14 * s, 0.07 * s, '#b99c6e', 0.3); gb.add(geo.box, x - 0.28 * s, y, z - 0.08 * s, 0.22 * s, 0.09 * s, 0.07 * s, '#b99c6e', 0.3);
      return;
    }
    if (id === 'jpn') { // the stone base of a vanished castle, with a pine and a row of stone lanterns
      gb.add(geo.taper, x, y, z, 0.34 * s, 0.2 * s, 0.34 * s, '#9c968a', 0.785); addTree(gb, 'conifer', x, y + 0.2 * s, z, s * 0.6, 77);
      for (let k = 0; k < 3; k++) { const lx = x + 0.45 * s, lz = z + (k - 1) * 0.16 * s; gb.add(geo.box, lx, y, lz, 0.04 * s, 0.12 * s, 0.04 * s, '#a9a397'); gb.add(geo.pyr, lx, y + 0.12 * s, lz, 0.05 * s, 0.04 * s, 0.05 * s, '#8f897d'); }
      return;
    }
    if (id === 'usa') { // an Ancestral Puebloan village of stacked adobe rooms, in the desert Southwest only
      for (let k = 0; k < 7; k++) { const lv = k < 4 ? 0 : k < 6 ? 1 : 2, u = lv === 0 ? k - 1.5 : lv === 1 ? k - 4.5 : 0; gb.add(geo.box, x + u * 0.16 * s, y + lv * 0.11 * s, z - lv * 0.08 * s, 0.15 * s, 0.11 * s, 0.2 * s, k % 2 ? '#c08a5e' : '#b57f55'); }
      return;
    }
    if (id === 'irl' || id === 'gbr') { // a circle of standing stones
      const n = 9, r = 0.36 * s; for (let k = 0; k < n; k++) { if (R() < 0.15) continue; const a = k / n * 6.28; gb.add(geo.box, x + Math.cos(a) * r, y, z + Math.sin(a) * r, 0.07 * s, (0.18 + R() * 0.08) * s, 0.04 * s, '#9d978b', -a); }
      return;
    }
    // a broken colonnade on a stepped platform
    gb.add(geo.box, x, y, z, 0.7 * s, 0.04 * s, 0.36 * s, '#d8cfbd'); gb.add(geo.box, x, y + 0.04 * s, z, 0.62 * s, 0.03 * s, 0.28 * s, '#e2dac9');
    for (let k = 0; k < 6; k++) { const h = R() < 0.35 ? 0.08 + R() * 0.1 : 0.34; gb.add(geo.cyl, x + (k - 2.5) * 0.11 * s, y + 0.07 * s, z - 0.1 * s, 0.025 * s, h * s, 0.025 * s, '#ece5d6'); }
    gb.add(geo.box, x - 0.11 * s, y + 0.41 * s, z - 0.1 * s, 0.3 * s, 0.04 * s, 0.06 * s, '#e2dac9');
    gb.add(geo.cyl6, x + 0.2 * s, y + 0.1 * s, z + 0.08 * s, 0.025 * s, 0.24 * s, 0.025 * s, '#ece5d6', 0, 0, Math.PI / 2, 0.4);
  }
  function watchtower(gb, B, x, y, z, s) { gb.add(geo.taper, x, y, z, 0.11 * s, 0.6 * s, 0.11 * s, B.tower); towerTop(gb, B, x, y + 0.6 * s, z, 0.09 * s, s); }
  function cart(gb, x, y, z, s, ry) {
    gb.add(geo.box, x, y + 0.06 * s, z, 0.22 * s, 0.06 * s, 0.13 * s, '#8a6a46', ry); gb.add(geo.box, x, y + 0.12 * s, z, 0.2 * s, 0.06 * s, 0.11 * s, R0() < 0.5 ? HAY : '#a58a63', ry);
    for (const q of [-1, 1]) gb.add(geo.cyl, x + Math.sin(ry) * q * 0.08 * s, y + 0.06 * s, z + Math.cos(ry) * q * 0.08 * s, 0.05 * s, 0.015 * s, 0.05 * s, '#5b4632', ry, 0, Math.PI / 2);
    const ox = x + Math.cos(ry) * 0.24 * s, oz = z - Math.sin(ry) * 0.24 * s; gb.add(geo.box, ox, y + 0.04 * s, oz, 0.16 * s, 0.08 * s, 0.08 * s, '#7a5f45', ry); gb.add(geo.box, ox + Math.cos(ry) * 0.09 * s, y + 0.07 * s, oz - Math.sin(ry) * 0.09 * s, 0.05 * s, 0.05 * s, 0.05 * s, '#6b5240', ry);
  }
  let R0 = Math.random;
  function yurts(gb, x, y, z, s, R) { for (let k = 0; k < 3; k++) { const a = k * 2.1 + R(), px = x + Math.cos(a) * 0.3 * s, pz = z + Math.sin(a) * 0.3 * s; gb.add(geo.cyl, px, y, pz, 0.12 * s, 0.1 * s, 0.12 * s, '#ece4d0'); gb.add(geo.cone8, px, y + 0.1 * s, pz, 0.13 * s, 0.08 * s, 0.13 * s, '#d9cdb2'); } gb.add(geo.cone8, x, y, z, 0.05 * s, 0.03 * s, 0.05 * s, '#5a4a3a'); }
  function animals(gb, kind, x, y, z, s, R) {
    const C = { buffalo: ['#3b3734', '#2f2b28'], bison: ['#4a3426', '#3a291e'], camel: ['#c2a070', '#b08c5c'], gazelle: ['#c79a62', '#b88a55'], yak: ['#2f2a26', '#4a4038'] }[kind], n = kind === 'camel' ? 5 : 5, ry0 = R() * 6.28;
    for (let k = 0; k < n; k++) {
      const ry = kind === 'camel' ? ry0 : R() * 6.28, px = kind === 'camel' ? x + Math.cos(ry0) * (k - 1) * 0.24 * s : x + (R() - 0.5) * 0.8 * s, pz = kind === 'camel' ? z - Math.sin(ry0) * (k - 1) * 0.24 * s : z + (R() - 0.5) * 0.6 * s, c = C[k % 2];
      if (kind === 'gazelle') { const g2 = 0.6; for (const q of [-1, 1]) gb.add(geo.box, px + Math.cos(ry) * q * 0.04 * s * g2, y, pz - Math.sin(ry) * q * 0.04 * s * g2, 0.012 * s, 0.08 * s, 0.03 * s, c, ry); gb.add(geo.box, px, y + 0.08 * s, pz, 0.12 * s, 0.045 * s, 0.045 * s, c, ry); gb.add(geo.box, px, y + 0.075 * s, pz, 0.1 * s, 0.012 * s, 0.047 * s, '#efe8d6', ry); gb.add(geo.box, px + Math.cos(ry) * 0.07 * s, y + 0.12 * s, pz - Math.sin(ry) * 0.07 * s, 0.035 * s, 0.03 * s, 0.025 * s, c, ry); for (const q of [-1, 1]) gb.add(geo.cone, px + Math.cos(ry) * 0.07 * s + Math.sin(ry) * q * 0.008 * s, y + 0.145 * s, pz - Math.sin(ry) * 0.07 * s + Math.cos(ry) * q * 0.008 * s, 0.005 * s, 0.05 * s, 0.005 * s, '#3a3128', ry, 0, 0, -0.3); continue; }
      const leg = kind === 'camel' ? 0.11 : 0.05, bh = kind === 'camel' ? 0.07 : 0.09;
      for (const q of [-1, 1]) gb.add(geo.box, px + Math.cos(ry) * q * 0.06 * s, y, pz - Math.sin(ry) * q * 0.06 * s, 0.025 * s, leg * s, 0.06 * s, c, ry);
      gb.add(geo.box, px, y + leg * s, pz, 0.2 * s, bh * s, 0.085 * s, c, ry);
      if (kind === 'camel' && MAPD.id === 'chn') for (const q of [-1, 1]) gb.add(geo.dome, px + Math.cos(ry) * q * 0.045 * s, y + (leg + bh) * s, pz - Math.sin(ry) * q * 0.045 * s, 0.04 * s, 0.06 * s, 0.035 * s, '#9a7448');
      if (kind === 'camel' && k > 0) { for (const q of [-1, 1]) gb.add(geo.box, px + Math.sin(ry) * q * 0.06 * s, y + (leg + 0.01) * s, pz + Math.cos(ry) * q * 0.06 * s, 0.09 * s, 0.07 * s, 0.03 * s, ['#a8322a', '#2f5f8a', '#d9a23a'][k % 3], ry); }
      if (kind === 'camel' && k === 0) { gb.add(geo.taper, px, y + (leg + bh) * s, pz, 0.03 * s, 0.1 * s, 0.03 * s, '#6b3a2a'); gb.add(geo.ico, px, y + (leg + bh + 0.12) * s, pz, 0.025 * s, 0.03 * s, 0.025 * s, SKIN); }
      if (kind === 'camel' && MAPD.id === 'chn') { gb.add(geo.box, px + Math.cos(ry) * 0.12 * s, y + (leg + 0.04) * s, pz - Math.sin(ry) * 0.12 * s, 0.03 * s, 0.13 * s, 0.03 * s, c, ry); gb.add(geo.box, px + Math.cos(ry) * 0.14 * s, y + (leg + 0.16) * s, pz - Math.sin(ry) * 0.14 * s, 0.06 * s, 0.03 * s, 0.03 * s, c, ry); }
      else if (kind === 'camel') { gb.add(geo.dome, px, y + (leg + bh) * s, pz, 0.06 * s, 0.07 * s, 0.04 * s, c); gb.add(geo.box, px + Math.cos(ry) * 0.12 * s, y + (leg + 0.04) * s, pz - Math.sin(ry) * 0.12 * s, 0.03 * s, 0.13 * s, 0.03 * s, c, ry); gb.add(geo.box, px + Math.cos(ry) * 0.14 * s, y + (leg + 0.16) * s, pz - Math.sin(ry) * 0.14 * s, 0.06 * s, 0.03 * s, 0.03 * s, c, ry); }
      else { if (kind === 'bison') gb.add(geo.ico, px + Math.cos(ry) * 0.05 * s, y + (leg + bh) * s, pz - Math.sin(ry) * 0.05 * s, 0.07 * s, 0.05 * s, 0.05 * s, c); gb.add(geo.box, px + Math.cos(ry) * 0.12 * s, y + (leg + 0.02) * s, pz - Math.sin(ry) * 0.12 * s, 0.06 * s, 0.06 * s, 0.06 * s, c, ry); if (kind === 'buffalo') gb.add(geo.box, px + Math.cos(ry) * 0.13 * s, y + (leg + 0.08) * s, pz - Math.sin(ry) * 0.13 * s, 0.015 * s, 0.015 * s, 0.14 * s, '#d9d0bc', ry); }
    }
  }
  // a Silk Road caravan inn: rammed earth walls round a yard, a gate tower, camels and bales inside
  function caravanserai(gb, x, y, z, s, R) {
    const ry = R() * 6.28, c = Math.cos(ry), sn = Math.sin(ry), L = 0.62 * s, W2 = '#c2a274', rot = (u, w) => [x + u * c - w * sn, z + u * sn + w * c];
    for (const [u, w, len, q] of [[0, -L / 2, L, 0], [0, L / 2, L, 0], [-L / 2, 0, L, 1], [L / 2, 0, L, 1]]) { const [px, pz] = rot(u, w); gb.add(geo.box, px, y, pz, q ? 0.06 * s : len, 0.14 * s, q ? len : 0.06 * s, W2, -ry); }
    const [gx, gz] = rot(0, L / 2); gb.add(geo.box, gx, y, gz, 0.18 * s, 0.24 * s, 0.1 * s, '#b99a6a', -ry); gb.add(geo.box, gx, y + 0.24 * s, gz, 0.24 * s, 0.02 * s, 0.14 * s, '#4b5059', -ry); gb.add(geo.pyr, gx, y + 0.25 * s, gz, 0.14 * s, 0.06 * s, 0.08 * s, '#4b5059', -ry);
    for (let k = 0; k < 3; k++) { const [px, pz] = rot((k - 1) * 0.16 * s, -0.08 * s); gb.add(geo.box, px, y, pz, 0.08 * s, 0.06 * s, 0.08 * s, ['#a8322a', '#d9a23a', '#8a6a42'][k], -ry); }
  }
  function blackTents(gb, x, y, z, s, R) { for (let k = 0; k < 2; k++) { const a = k * 2.6 + R(), px = x + Math.cos(a) * 0.25 * s, pz = z + Math.sin(a) * 0.25 * s; gb.add(geo.wedge, px, y, pz, 0.34 * s, 0.13 * s, 0.22 * s, '#3a332d', a); } gb.add(geo.cone8, x, y, z, 0.05 * s, 0.03 * s, 0.05 * s, '#5a4a3a'); for (let k = 0; k < 4; k++) gb.add(geo.ico, x + (R() - 0.5) * 0.7 * s, y + 0.04 * s, z + 0.35 * s + (R() - 0.5) * 0.2 * s, 0.05 * s, 0.04 * s, 0.035 * s, k % 2 ? '#efe8d6' : '#3a3128'); }
  function oasis(gb, x, y, z, s, R, seed, tk = 'palm') { gb.add(geo.cyl, x, y - 0.005, z, 0.34 * s, 0.025 * s, 0.26 * s, '#3f8a96'); for (let k = 0; k < 5; k++) { const a = k * 1.3 + R(), r = 0.42 * s; addTree(gb, tk, x + Math.cos(a) * r, y, z + Math.sin(a) * r * 0.8, s * (0.6 + R() * 0.25), seed + k); } }
  function fieldWalls(gb, x, y, z, s, R) { const ang = R() * 3, c = Math.cos(ang), sn = Math.sin(ang), L = 1.2 * s; for (const [u, w, len, rot] of [[0, -L / 2, L, 0], [0, L / 2, L, 0], [-L / 2, 0, L, 1], [L / 2, 0, L * 0.6, 1], [0, 0, L, 1]]) gb.add(geo.box, x + u * c - w * sn, y, z + u * sn + w * c, len, 0.05 * s, 0.035 * s, '#a49d90', -(ang + rot * Math.PI / 2)); }
  function well(gb, x, y, z, s) { gb.add(geo.cyl, x, y, z, 0.06 * s, 0.07 * s, 0.06 * s, STONE); for (const q of [-1, 1]) gb.add(geo.cyl6, x + q * 0.05 * s, y, z, 0.008 * s, 0.17 * s, 0.008 * s, WOOD); gb.add(geo.wedge, x, y + 0.17 * s, z, 0.14 * s, 0.05 * s, 0.1 * s, '#7a5638'); }
  function moreLife(gb, I, i, top, R, occ) {
    const d = Q.deco; if (d < 0.6) return;
    R0 = R;
    const B = BUILD[TH.build] || BUILD.terracotta, s = Math.max(1.1, ms * 0.44) * (0.85 + I.tz * 0.15) * 1.15, far = I.sr * 1.3, seed = I.seed + 1700, bio = I.biome;
    const big = I.n / Math.max(1, landA);
    if (R() < 0.45 + big * 0.2) { const p = spot(I, i, R, occ, 0.6 * s, far); if (p) shrine(gb, B, p.x, top, p.y, s, R, seed); }
    const dryWest = ['redrock', 'drylands'].includes(bio);
    if ((MAPD.id !== 'usa' || dryWest) && R() < (['olive', 'arid', 'desert', 'steppe', 'plateau', 'moor', 'emerald', 'alluvial', 'loess', 'gobi', 'burren', 'redrock', 'drylands'].includes(bio) ? 0.4 : 0.15)) { const p = spot(I, i, R, occ, 0.6 * s, far); if (p) ruins(gb, p.x, top, p.y, s, R); }
    if (R() < 0.35) { const p = spot(I, i, R, occ, 0.3 * s, far, 1e9, 1); if (p) watchtower(gb, B, p.x, top, p.y, s); }
    // herders' camps: felt yurts on the Chinese steppe, black goat-hair tents from Anatolia to Balochistan
    const camp = cultOf().camp;
    if (camp && ['steppe', 'plateau', 'desert', 'grassland', 'gobi', 'arid'].includes(bio) && R() < (bio === 'arid' ? 0.3 : 0.55)) { const p = spot(I, i, R, occ, 0.6 * s, far); if (p) (camp === 'yurt' && P[i].n !== 'Tibet' ? yurts : blackTents)(gb, p.x, top, p.y, s, R); }
    if (MAPD.id !== 'usa' && ['desert', 'arid', 'gobi'].includes(bio) && R() < (bio === 'gobi' ? 1 : 0.5)) { const p = spot(I, i, R, occ, 0.7 * s, far); if (p) { oasis(gb, p.x, top, p.y, s, R, seed, bio === 'gobi' ? 'poplar' : 'palm'); occ[occ.length - 1].oasis = 1; } }
    if (bio === 'drylands' && MAPD.id === 'usa') { const p = spot(I, i, R, occ, 0.8 * s, far); if (p) { paddock(gb, p.x, top, p.y, s, R, seed + 3, true); windmill(gb, B, cultOf(), p.x + 0.7 * s, top, p.y, s, R, seed); } } // a cattle ranch with its windpump
    if (['emerald', 'moor', 'temperate'].includes(bio) && (MAPD.id === 'irl' || MAPD.id === 'gbr')) { for (let k = 0; k < 2; k++) { const p = spot(I, i, R, occ, 0.8 * s, far); if (p) fieldWalls(gb, p.x, top, p.y, s, R); } }
    // carts and ox teams out on the roads
    const mine = ROADS.filter(q => (Math.abs(q[0] - I.ax) < 0.01 && Math.abs(q[1] - I.ay) < 0.01));
    for (let k = 0; k < Math.min(2, mine.length); k++) {
      const q = mine[Math.floor(R() * mine.length)], u = 0.2 + R() * 0.25, v = 1 - u, x = v * v * q[0] + 2 * u * v * q[2] + u * u * q[4], y = v * v * q[1] + 2 * u * v * q[3] + u * u * q[5];
      if (G[(y | 0) * W + (x | 0)] !== i + 1 || occ.some(o => Math.hypot(x - o.x, y - o.y) < o.r + 0.3) || I.mts.some(m => Math.hypot(x - m.x, y - m.y) < m.r)) continue;
      const tx = 2 * v * (q[2] - q[0]) + 2 * u * (q[4] - q[2]), ty = 2 * v * (q[3] - q[1]) + 2 * u * (q[5] - q[3]); occ.push({ x, y, r: 0.3 }); cart(gb, x, top, y, s, Math.atan2(-ty, tx));
    }
    if (R() < 0.6) { const p = spot(I, i, R, occ, 0.2 * s, I.sr * 1.1, I.sr * 2.2); if (p) well(gb, p.x, top, p.y, s); }
    // the animals of the land: water buffalo in the marshes and paddies, bison on the prairie, camel strings in the deserts
    // desert life: tumbleweed blowing across the sand, gazelles, a caravanserai on the Silk Road, and a second oasis in the big deserts
    if (['desert', 'gobi', 'arid', 'drylands'].includes(bio)) {
      for (let k = 0, nt = Math.min(14, Math.round(I.n / 12)); k < nt; k++) { const p = spot(I, i, R, occ, 0.12 * s, far, 1e9, 1); if (p) { const r2 = (0.05 + R() * 0.04) * s; gb.add(geo.ico, p.x, top + r2 * 0.8, p.y, r2, r2 * 0.85, r2, k % 2 ? '#a88a5a' : '#8f7448', R() * 6, 0, R(), R(), 0.15, seed + k); } }
      if (MAPD.id !== 'usa' && R() < 0.8) { const p = spot(I, i, R, occ, 0.6 * s, far); if (p) animals(gb, 'gazelle', p.x, top, p.y, s, R); }
      if (MAPD.id === 'chn' || bio === 'gobi') { const p = spot(I, i, R, occ, 0.8 * s, far); if (p) caravanserai(gb, p.x, top, p.y, s, R); }
      if (MAPD.id !== 'usa' && I.n > 90) { const p = spot(I, i, R, occ, 0.7 * s, far); if (p) { oasis(gb, p.x, top, p.y, s, R, seed + 9, bio === 'gobi' ? 'poplar' : 'palm'); occ[occ.length - 1].oasis = 1; } }
    }
    const herd = bio === 'marsh' || (bio === 'paddy' && MAPD.id === 'chn') ? 'buffalo' : bio === 'prairie' || (bio === 'highland' && MAPD.id === 'usa') ? 'bison' : ['desert', 'gobi'].includes(bio) || (bio === 'arid' && MAPD.id !== 'usa') ? 'camel' : bio === 'plateau' && MAPD.id === 'chn' ? 'yak' : null;
    if (herd && R() < 0.75) { const p = spot(I, i, R, occ, 0.6 * s, far); if (p) animals(gb, herd, p.x, top, p.y, s, R); }
    // the country's signature piece (a caravanserai, a spiral minaret, a stretch of the Great Wall...), sculpted only
    if (MD && MD.geo[MAPD.id + '-sign'] && R() < 0.42 + big * 0.25) { const p = spot(I, i, R, occ, 0.8 * s, far); if (p) sculpt('sign', p.x, top, p.y, s, R() * 6.28); }
    // a second shrine in the larger provinces, so the faith of the land shows across it
    if (MD && MD.geo[MAPD.id + '-shrine'] && big > 1.1 && R() < 0.5) { const p = spot(I, i, R, occ, 0.7 * s, far); if (p) sculpt('shrine', p.x, top, p.y, s * 0.9, R() * 6.28); }
  }
  // the province's countryside, in order of importance, until its share of the scenery budget is spent
  function sightSpot(I, i, R, occ, r, h, where, tight) {
    // tight: a small city province, where the sight may stand closer in, just outside the ring the pieces use
    const clear = tight ? (x, y) => info.every((J, j) => Math.hypot(x - J.ax, y - J.ay) > (j === i ? J.sr * (tight > 1 ? 0.85 : 1.0) + r * (tight > 1 ? 0.4 : 0.55) : J.sr * 1.15 + r * 0.85) + (y > J.ay - 0.5 ? h * 0.7 + 0.4 : 0)) : (x, y) => clearOfTown(I, x, y, r, h);
    const far = tight ? I.sr * (tight > 1 ? 0.85 : 1.0) + r * (tight > 1 ? 0.4 : 0.55) : I.sr * 1.35 + r * 0.6, ok = (x, y) => clear(x, y) && !I.hills.some(m => Math.hypot(x - m.x, y - m.y) < m.r * 0.8 + r * 0.7) && !(I.salt && Math.hypot(x - I.salt.x, y - I.salt.y) < I.salt.r + r)
      && !I.mts.some(m => Math.hypot(x - m.x, y - m.y) < m.r * 1.05 + r) && !occ.some(o => Math.hypot(x - o.x, y - o.y) < o.r + r);
    if (where === 'coast' || where === 'sea') { // the shore, or a little way out to sea off it
      const cs = I.cells.filter(k => dsea[k] === 1); for (let t = 0; t < 40 && cs.length; t++) {
        const k = cs[Math.floor(R() * cs.length)], bx = k % W, by = (k / W) | 0; let dx = 0, dz = 0;
        for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = bx + ox, ny = by + oz; if (nx >= 0 && ny >= 0 && nx < W && ny < H && G[ny * W + nx] === 0) { dx += ox; dz += oz; } }
        const l = Math.hypot(dx, dz); if (!l) continue; dx /= l; dz /= l;
        const off = where === 'sea' ? r + 0.9 : -r * 0.95, x = bx + 0.5 + dx * off, y = by + 0.5 + dz * off;
        if (where === 'sea') { const gx = x | 0, gy = y | 0; if (gx < 0 || gy < 0 || gx >= W || gy >= H || G[gy * W + gx] !== 0 || dsea[gy * W + gx] > 2) continue; if (!clear(x, y) || occ.some(o => Math.hypot(x - o.x, y - o.y) < o.r + r)) continue; return { x, y, sea: 1, ry: Math.atan2(dx, dz) }; }
        if (Math.hypot(x - I.ax, y - I.ay) < far || G[(y | 0) * W + (x | 0)] !== i + 1 || !ok(x, y)) continue;
        return { x, y, ry: Math.atan2(dx, dz) };
      }
    }
    for (let t = 0; t < 60; t++) {
      const k = I.cells[Math.floor(R() * I.cells.length)]; if (dins[k] < (tight ? 1 : 1.5)) continue;
      const x = (k % W) + 0.2 + R() * 0.6, y = ((k / W) | 0) + 0.2 + R() * 0.6;
      if (Math.hypot(x - I.ax, y - I.ay) < far || dins[k] < r * (tight > 1 ? 0.25 : tight ? 0.45 : 0.9) || !ok(x, y)) continue;
      return { x, y };
    }
    return null;
  }
  function placeSight(gb, I, i, top, s, R, occ, kind, j) {
    const M = SIGHTS.meta(kind), name = P[i].n, big = Math.min(1.7, Math.max(1, Math.sqrt(I.n / Math.max(1, landA)) * 0.95)); // the wide provinces get grander sights
    for (const [sc, tight] of [[1.3, 0], [1.05, 0], [0.82, 0], [0.62, 0], [0.8, 1], [0.62, 1], [0.48, 1], [0.5, 2], [0.4, 2]]) {
      const k = s * sc * big * 1.45, r = M.r * k, p = sightSpot(I, i, R, occ, r, M.h * k, M.where, tight) || (M.where && sightSpot(I, i, R, occ, r, M.h * k, null, tight));
      if (!p) continue;
      occ.push({ x: p.x, y: p.y, r: r * 1.05 });
      // face the viewer (the camera sits to the south), turned a little so no two look alike; a shore sight faces the sea
      const ry = (p.ry != null ? p.ry : (R() - 0.5) * 0.7) + (M.turn ? Math.PI / 2 : 0);
      (window.__sights || (window.__sights = [])).push([MAPD.id, name, kind, +(sc * big).toFixed(2), p.x, p.y]);
      SIGHTS.build(kind, { gb, geo, tree: (t, x, y, z, k2, sd) => addTree(gb, t, x, y, z, k2, sd), map: MAPD.id, name }, p.x, p.sea ? 0 : top, p.y, k, ry, R, I.seed + 300 + j * 17);
      return true;
    }
    (window.__sightsMissed || (window.__sightsMissed = [])).push([MAPD.id, name, kind]);
    return false;
  }
  function countryside(gb, I, i, top, R, occ) {
    const d = Q.deco; if (d < 0.3) return;
    const B = BUILD[TH.build] || BUILD.terracotta, C = cultOf(), s = Math.max(1.1, ms * 0.44) * (0.85 + I.tz * 0.15) * 1.15, fx = I.fx, kind = fieldKind(I), pr = P[i].pr || '';
    const far = I.sr * 1.35, seed = I.seed + 900;
    // the province's great sight (sometimes two): a ziggurat, a skyline, a ranch. They go down first, at a
    // generous size, in open country clear of every town ring, shrinking only where the province is small
    if (typeof SIGHTS !== 'undefined') { const list = SIGHTS.at(MAPD.id, P[i].n, I.biome); if (list) list.forEach((k, j) => placeSight(gb, I, i, top, s, R, occ, k, j)); }
    // a castle on high ground, or guarding a big province
    if (P[i].h || I.hills.length > 1 || (I.n > landA * 1.25 && R() < 0.5)) {
      const h = I.hills.length ? I.hills[Math.floor(R() * I.hills.length)] : null;
      let p = null; if (h && !occ.some(o => Math.hypot(h.x - o.x, h.y - o.y) < o.r + 0.8)) { p = { x: h.x, y: h.y }; occ.push({ x: h.x, y: h.y, r: 0.9 }); }
      if (!p) p = spot(I, i, R, occ, 0.9 * s, far + 0.6);
      if (p) castle(gb, B, C, p.x, top + (h && p.x === h.x ? h.r * 0.62 * (h.h + 0.4) * 0.55 : 0), p.y, s * 1.05, R, seed);
    }
    // mines and quarries where the product comes out of the ground
    if (fx.has('quarry')) { const mk = mineKind(pr), p = I.quarry ? { x: I.quarry.x + I.quarry.r * 0.9, y: I.quarry.y } : spot(I, i, R, occ, 0.8 * s, far); if (p && G[(p.y | 0) * W + (p.x | 0)] === i + 1) { occ.push({ x: p.x, y: p.y, r: 0.8 }); workings(gb, mk, p.x, top, p.y, s, R, seed); } }
    // farmsteads among the fields, with a windmill where the country builds them
    if (kind && kind !== 'pasture') { const n = Math.max(1, Math.min(3, Math.round(I.n / 70 * d))); for (let k = 0; k < n; k++) { const p = spot(I, i, R, occ, 0.7 * s, I.sr * 1.1, I.sr * 1.1 + 7); if (p) farmstead(gb, B, C, p.x, top, p.y, s, R, seed + k * 13, kind, k === 0 && d >= 0.6); } if (C.mill && kind === 'fields') { const p = spot(I, i, R, occ, 0.4 * s, far); if (p) windmill(gb, B, C, p.x, top, p.y, s, R, seed); } }
    if (fx.has('pasture') || kind === 'pasture') { const cattle = /cattle|beef|dairy|milk|cheese|butter|cream|yak|racehorse/i.test(pr); const n = Math.max(1, Math.min(2, Math.round(I.n / 90))); for (let k = 0; k < n; k++) { const p = spot(I, i, R, occ, 0.7 * s, far); if (p) { paddock(gb, p.x, top, p.y, s, R, seed + k, cattle); if (k === 0) house(gb, B, p.x + 0.75 * s, top, p.y - 0.3 * s, s * 0.6, R() * 6, seed + 5, false); } } }
    if (fx.has('forest')) { const p = spot(I, i, R, occ, 0.6 * s, far); if (p) lumberCamp(gb, B, p.x, top, p.y, s, R, seed); }
    if (fx.has('fish') || (I.n > 8 && R() < 0.22)) harbour(gb, I, i, top, s, R, occ);
    // an industrial or market quarter on the edge of a busy town
    if (fx.has('urban')) { const p = spot(I, i, R, occ, 0.9 * s, I.sr * 1.15, I.sr * 2.6); if (p && !sculpt('town', p.x, top, p.y, s * 1.1, R() * 6.28)) { hamlet(gb, B, p.x, top, p.y, s, R, seed + 50, 5); gb.add(geo.cyl, p.x + 0.4 * s, top, p.y - 0.3 * s, 0.05 * s, 0.62 * s, 0.05 * s, '#8a5a40'); gb.add(geo.box, p.x + 0.4 * s, top, p.y - 0.15 * s, 0.4 * s, 0.26 * s, 0.26 * s, B.stone); } }
    // hamlets scattered over the rest of the land
    const nH = Math.max(1, Math.min(7, Math.round(I.n / 32 * d)));
    for (let k = 0; k < nH; k++) { const p = (k < 3 && roadSpot(I, i, R, occ, 0.6 * s, far)) || spot(I, i, R, occ, 0.6 * s, far); if (p) hamlet(gb, B, p.x, top, p.y, s, R, seed + 100 + k * 7, 2 + Math.floor(R() * 3), k < 2 && d >= 0.6); }
    moreLife(gb, I, i, top, R, occ);
  }
  function decorate(i, top) {
    const I = info[i], gb = new GB(), R = rng(I.seed + 5), d = Q.deco, s = Math.max(1.2, ms * 0.46) * (0.85 + I.tz * 0.15);
    curP = i;
    const snowy = ['highland', 'alpine', 'plateau', 'moor', 'tundra'].includes(I.biome) || P[i].h;
    const ground = I.B.a;
    const footT = ['desert', 'gobi', 'arid', 'drylands', 'loess'].includes(I.biome) ? '#9a8462' : I.biome === 'plateau' ? '#857a62' : '#6f6a4c';
    const dryLand = ['desert', 'gobi', 'arid', 'drylands', 'loess', 'redrock'].includes(I.biome);
    for (const m of I.mts) addMountain(m, top, snowy && I.biome !== 'moor' && !m.low, I.seed + Math.round(m.x * 13 + m.y * 7), dryLand ? '#b08a5a' : MUTE(ground, 0.1), dryLand);
    for (const m of I.hills) {
      if (I.B.mesa) { // a flat-topped mesa in banded red rock, sheer sides over a skirt of scree
        const rr = m.r * 0.7, hh = 0.38 + m.h * 0.9, ang = R() * 6;
        gb.add(geo.ball, m.x, top - 0.12, m.y, rr * 1.35, 0.3, rr * 1.15, MUTE('#b88a66'), ang, 0, 0, 0, 0.05, I.seed); // the scree skirt
        for (let k = 0; k < 3; k++) { const a = ang + k * 2.1, d = k ? rr * 0.45 : 0, px = m.x + Math.cos(a) * d, pz = m.y + Math.sin(a) * d, w = rr * (k ? 0.5 + R() * 0.2 : 0.7), h = hh * (k ? 0.75 + R() * 0.2 : 1), ry = R() * 6;
          gb.add(geo.taper, px, top - 0.05, pz, w, h * 0.55, w * 0.85, MUTE('#a3694a'), ry, 0, 0, 0, 0.05, I.seed + k);
          gb.add(geo.taper, px, top - 0.05 + h * 0.55, pz, w * 0.72, h * 0.45, w * 0.62, MUTE(k % 2 ? '#c08a62' : '#b57b56'), ry, 0, 0, 0, 0.05, I.seed + k + 5); }
      } else if ((MAPD.id === 'chn' || MAPD.id === 'jpn') && ['paddy', 'subtropic', 'lush'].includes(I.biome) && R() < 0.6) { // a hill stepped into rice terraces
        const hh = m.r * 0.62 * (m.h + 0.4), n = 5;
        for (let k = 0; k < n; k++) { const f = 1 - k / n; gb.add(geo.cyl, m.x, top - 0.05 + hh * k / n, m.y, m.r * 0.95 * f + 0.08, hh / n + 0.02, m.r * 0.85 * f + 0.08, MUTE(k % 2 ? '#8cab5a' : '#7c9c4e'), 0, 0, 0, 0, 0.05, I.seed + k); }
        addTree(gb, 'broad', m.x, top + hh * 0.98, m.y, 0.9, I.seed);
      } else if (I.B.karst) { // a cluster of steep limestone towers, wooded to the top
        for (let k = 0; k < 3; k++) { const a = R() * 6.28, d = m.r * 0.35 * k, w = m.r * (0.42 - k * 0.08); gb.add(geo.ball, m.x + Math.cos(a) * d, top - 0.1, m.y + Math.sin(a) * d, w, (1.3 + R() * 0.8 - k * 0.25) * m.r * 0.7, w * 0.9, MUTE(k % 2 ? '#5f7e44' : '#4f6e3a'), R() * 6, 0, 0, 0, 0.1, I.seed + k); }
      } else if (I.B.dunes) { // a crescent of dunes: long ridges across the wind, warm sand on the lit side
        const ang = 0.4 + (R() - 0.5) * 0.3; for (let k = 0; k < 3; k++) { const off = (k - 1) * m.r * 0.55, px = m.x + Math.sin(ang) * off, pz = m.y - Math.cos(ang) * off * 0.6 + (k % 2) * 0.3, L2 = m.r * (1.1 - Math.abs(k - 1) * 0.3);
          gb.add(geo.ball, px, top - 0.1, pz, L2, 0.18 + m.h * 0.3, L2 * 0.55, MUTE(k % 2 ? '#d6ad70' : '#c99a5e', 0.4), ang, 0, 0, 0, 0.05, I.seed + k); }
      } else { const ry = R() * 6; inst.push({ p: i, key: 'mt-hill-' + (I.seed % 3), x: m.x, y: top - 0.02, z: m.y, k: m.r * 1.15, sy: m.r * 0.42 * (m.h + 0.4) * 1.3, sz: m.r * 1.05, ry, tint: LC(MUTE(ground, 0.1)) }); }
    }
    // the countryside goes down first, so the woods leave room for it
    const occ = [], gbC = new GB(); countryside(gbC, I, i, top, rng(I.seed + 77), occ);
    // woods: a jittered grid, kept where the painted woodland is
    const kinds = Object.entries(I.B.trees), pickKind = () => { let t = R(), acc = 0; for (const [k, w] of kinds) { acc += w; if (t <= acc) return k; } return kinds[0][0]; };
    const step = 0.95 / Math.sqrt(Math.max(0.35, d)), fz = fieldKind(I) ? I.sr + Math.max(2.4, Math.min(6.5, Math.sqrt(I.n) * 0.42)) : 0;
    let count = 0, cap = Math.round(140 * d);
    for (const k of I.cells) {
      const cx = k % W, cy = (k / W) | 0;
      for (let sy = 0; sy < 1; sy += step) for (let sx = 0; sx < 1; sx += step) {
        if (count >= cap) break;
        const x = cx + sx + R() * step, y = cy + sy + R() * step;
        const kk = (y | 0) * W + (x | 0); if (G[kk] !== i + 1 || dins[kk] < 1.5 && R() < 0.6) continue;
        if (I.mts.some(m => Math.hypot(x - m.x, y - m.y) < m.r * 1.05)) continue;
        if (occ.some(o => Math.hypot(x - o.x, y - o.y) < o.r)) continue;
        const f = forestAt(I, x, y, fz), wild = R() < 0.018 * (I.dens > 0.05 ? 1 : 0.3) && Math.hypot(x - I.ax, y - I.ay) > I.sr * 1.2;
        if (R() < f * 0.85 || wild) { addTree(gb, pickKind(), x, top, y, s * (0.75 + R() * 0.45), I.seed); count++; }
      }
    }
    // orchard and vineyard rows near town
    const kind = fieldKind(I);
    if ((kind === 'orchard' || I.fx.has('palm')) && d > 0.3) {
      const c = Math.cos(I.ang), sn = Math.sin(I.ang), tk = I.fx.has('palm') ? 'palm' : I.biome === 'olive' || I.biome === 'arid' ? 'olive' : 'broad';
      let n = 0;
      for (let a = 0; a < 60 && n < 18 * d; a++) {
        const u = (Math.floor(R() * 12) - 6) * 0.62 * 2, w = (Math.floor(R() * 12) - 6) * 0.62 * 2, x = I.ax + u * c - w * sn, y = I.ay + u * sn + w * c, rad = Math.hypot(x - I.ax, y - I.ay);
        const kk = (y | 0) * W + (x | 0); if (rad < I.sr * 1.05 || rad > fz || G[kk] !== i + 1) continue;
        addTree(gb, tk, x, top, y, s * 0.62, I.seed + 3); n++;
      }
    }
    // rocks at quarries, flocks on pasture
    if (I.quarry) for (let k = 0; k < 6; k++) { const a = R() * 6.28, rr = R() * I.quarry.r * 0.8; gb.add(geo.ico, I.quarry.x + Math.cos(a) * rr, top + 0.02, I.quarry.y + Math.sin(a) * rr, 0.22 * s * (0.5 + R()), 0.16 * s * (0.5 + R()), 0.2 * s * (0.5 + R()), k % 2 ? '#9a9182' : '#b0a796', R() * 6, 0, R(), R()); }
    if (I.fx.has('pasture') && d > 0.3) { const a0 = I.ang + 1.2; for (let k = 0; k < 6; k++) { const x = I.ax + Math.cos(a0) * (I.sr * 1.7) + (R() - 0.5) * 1.6, y = I.ay + Math.sin(a0) * (I.sr * 1.7) + (R() - 0.5) * 1.6; if (G[(y | 0) * W + (x | 0)] !== i + 1) continue; gb.add(geo.box, x, top, y, 0.16 * s, 0.1 * s, 0.09 * s, '#efe8d6', R() * 6); gb.add(geo.box, x + 0.08 * s, top + 0.05 * s, y, 0.05 * s, 0.05 * s, 0.05 * s, '#3a3128', R() * 6); } }
    // boulder fields and rocky outcrops, thickest in the barren land
    const rocky = { desert: 6, gobi: 9, arid: 5, drylands: 7, plateau: 9, highland: 6, redrock: 7, steppe: 4, grassland: 4, tundra: 5, moor: 4, burren: 10, loess: 3, alpine: 4 }[I.biome] || 1;
    const RC = I.biome === 'redrock' ? ['#a3694a', '#b57b56', '#8f5d42'] : ['desert', 'gobi', 'arid', 'drylands', 'loess'].includes(I.biome) ? ['#a8916e', '#b9a27c', '#8f7c60'] : I.biome === 'burren' ? ['#b3b2a6', '#c4c2b6', '#9d9c90'] : ['#8d8577', '#9a9182', '#7d7568'];
    for (let k = 0, want = Math.min(26, Math.round(rocky * Math.sqrt(I.n) / 4 * d)); k < want; k++) {
      const c = I.cells[Math.floor(R() * I.cells.length)], x = (c % W) + R(), y = ((c / W) | 0) + R(); if (G[(y | 0) * W + (x | 0)] !== i + 1 || dins[(y | 0) * W + (x | 0)] < 1.5) continue;
      if (Math.hypot(x - I.ax, y - I.ay) < I.sr * 1.3 || occ.some(o => Math.hypot(x - o.x, y - o.y) < o.r + 0.2)) continue;
      const n2 = 2 + Math.floor(R() * 3); for (let j = 0; j < n2; j++) { const sz = (j ? 0.08 + R() * 0.12 : 0.18 + R() * 0.16) * s; gb.add(geo.ico, x + (R() - 0.5) * 0.3 * s, top + sz * 0.25, y + (R() - 0.5) * 0.3 * s, sz, sz * (0.6 + R() * 0.5), sz * 0.9, MUTE(RC[j % 3], 0.6), R() * 6, 0, R(), R(), 0.1, I.seed + j); }
    }
    // herds grazing the open country: sheep and goats, with a shepherd
    if (d > 0.3 && ['steppe', 'grassland', 'plateau', 'highland', 'moor', 'drylands', 'gobi', 'arid', 'tundra', 'prairie', 'emerald'].includes(I.biome) && !I.fx.has('pasture')) {
      for (let g = 0, ng = Math.max(1, Math.min(3, Math.round(I.n / 60))); g < ng; g++) {
        const a0 = R() * 6.28, cx = I.ax + Math.cos(a0) * (I.sr * (1.8 + R())), cy = I.ay + Math.sin(a0) * (I.sr * (1.8 + R()));
        if (G[(cy | 0) * W + (cx | 0)] !== i + 1 || occ.some(o => Math.hypot(cx - o.x, cy - o.y) < o.r + 0.5)) continue;
        const goat = ['arid', 'gobi', 'drylands', 'highland', 'plateau'].includes(I.biome);
        for (let k = 0; k < 7; k++) { const x = cx + (R() - 0.5) * 1.2, y = cy + (R() - 0.5) * 0.9, c = goat && k % 2 ? '#4a3d32' : '#efe8d6'; gb.add(geo.box, x, top, y, 0.13 * s, 0.08 * s, 0.075 * s, c, R() * 6); gb.add(geo.box, x + 0.065 * s, top + 0.04 * s, y, 0.04 * s, 0.04 * s, 0.04 * s, '#3a3128', R() * 6); }
        gb.add(geo.taper, cx + 0.7, top, cy, 0.035 * s, 0.17 * s, 0.035 * s, '#7a5a3a'); gb.add(geo.ico, cx + 0.7, top + 0.2 * s, cy, 0.03 * s, 0.035 * s, 0.03 * s, SKIN);
      }
    }
    // a village perched on a hill, and green irrigated plots round the oases
    if (d >= 0.6 && I.hills.length && !I.B.mesa && !I.B.karst) { const h = I.hills[Math.floor(R() * I.hills.length)], hy = top + h.r * 0.62 * (h.h + 0.4) * 0.45; if (!occ.some(o => Math.hypot(h.x - o.x, h.y - o.y) < o.r + 0.5)) { occ.push({ x: h.x, y: h.y, r: 0.8 }); const B = BUILD[TH.build] || BUILD.terracotta; for (let k = 0; k < 4; k++) { const a = k * 1.57 + R(), rr = 0.22 * s; house(gb, B, h.x + Math.cos(a) * rr, hy, h.y + Math.sin(a) * rr, s * 0.6, a, I.seed + 40 + k, false); } } }
    for (const o of occ) if (o.oasis) for (let k = 0; k < 6; k++) { const a = k * 1.05 + R() * 0.4, rr = (0.75 + R() * 0.35) * s; gb.add(geo.box, o.x + Math.cos(a) * rr, top - 0.01, o.y + Math.sin(a) * rr * 0.8, 0.32 * s, 0.03 * s, 0.22 * s, MUTE(k % 2 ? '#7d9c4a' : '#93a85a', 0.5), a); }
    for (const k of ['p', 'n', 'c', 'w']) { const src = gbC[k], dst = gb[k]; for (let j = 0; j < src.length; j++) dst.push(src[j]); }
    curP = -1; return gb.empty ? null : gb.build();
  }

  // ---------- settlements, armies and flags: rebuilt only when that territory's state changes ----------
  const SKIN = '#c89a72', WOOD = '#6e5134', BRONZE = '#a8823f';
  const DRY = new Set(['redrock', 'drylands', 'desert', 'arid']);
  function house(gb, B, x, y, z, s, ry, seed, big) {
    const w = (0.42 + h2(x, z, seed) * 0.16) * s * (big ? 1.2 : 1), d = 0.34 * s * (big ? 1.15 : 1), hgt = (0.26 + h2(z, x, seed) * 0.1) * s * (big ? 1.25 : 1);
    if (sculpt(MAPD.id === 'usa' && curP >= 0 && DRY.has(info[curP].biome) ? 'dryhouse' : 'house', x, y, z, s * (0.86 + h2(z, x, seed) * 0.22) * (big ? 1.2 : 1), ry)) return;
    const hv = h2(x, z, seed + 1), wall = B.walls ? B.walls[Math.floor(h2(z, x, seed + 2) * B.walls.length)] : B.wall, roof = B.roofs ? B.roofs[Math.floor(hv * B.roofs.length)] : hv < 0.5 ? B.roof : B.roof2;
    gb.add(geo.box, x, y, z, w, hgt, d, wall, ry, 0, 0, 0, 0.08, seed);
    if (B.east) { // East Asian: deep eaves, a hipped tile roof and a ridge with raised ends
      const c = Math.cos(ry), sn = Math.sin(ry);
      if (B.east === 'jpn') gb.add(geo.box, x, y, z, w * 1.01, hgt * 0.42, d * 1.01, B.trim, ry); // dark timber below the plaster
      else gb.add(geo.box, x + sn * d * 0.505, y, z + c * d * 0.505, w * 0.2, hgt * 0.7, 0.01 * s, B.trim, ry); // a red door
      gb.add(geo.box, x, y + hgt, z, w * 1.32, 0.03 * s, d * 1.42, roof, ry);
      gb.add(geo.pyr, x, y + hgt + 0.02 * s, z, w * 0.84, d * 0.62, d * 0.9, roof, ry, 0, 0, 0, 0.08, seed);
      const ry2 = y + hgt + 0.02 * s + d * 0.5;
      gb.add(geo.box, x, ry2 - 0.03 * s, z, w * 0.5, 0.05 * s, 0.035 * s, roof, ry);
      if (B.east === 'chn') for (const q of [-1, 1]) gb.add(geo.cone, x + c * q * w * 0.27, ry2 - 0.02 * s, z - sn * q * w * 0.27, 0.025 * s, 0.07 * s, 0.025 * s, roof, ry, 0, 0, -q * 0.5);
      return;
    }
    if (B.flat) { gb.add(geo.box, x, y + hgt, z, w * 1.04, 0.05 * s, d * 1.04, B.roof, ry); }
    else { gb.add(geo.wedge, x, y + hgt, z, w * 1.12, d * 0.9, d * 1.08, roof, ry + Math.PI / 2, 0, 0, 0, 0.1, seed); }
  }
  function towerTop(gb, B, x, y, z, r, s) {
    if (B.top === 'cone') gb.add(geo.cone8, x, y, z, r * 1.25, r * 2.0, r * 1.25, B.roof);
    else if (B.top === 'pagoda') { gb.add(geo.pyr, x, y, z, r * 1.9, r * 0.7, r * 1.9, B.roof); gb.add(geo.box, x, y + r * 0.5, z, r * 0.9, r * 0.5, r * 0.9, B.tower); gb.add(geo.pyr, x, y + r * 0.95, z, r * 1.4, r * 0.7, r * 1.4, B.roof); }
    else if (B.top === 'flat') gb.add(geo.cyl, x, y, z, r * 1.08, r * 0.2, r * 1.08, B.stone);
    else if (B.top === 'chhatri') { // a little open kiosk under a white dome, as on a Mughal fort
      gb.add(geo.cyl, x, y, z, r * 1.08, r * 0.14, r * 1.08, B.stone);
      for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + 0.785; gb.add(geo.cyl6, x + Math.cos(a) * r * 0.6, y + r * 0.14, z + Math.sin(a) * r * 0.6, r * 0.1, r * 0.55, r * 0.1, '#e9e2d0'); }
      gb.add(geo.cyl, x, y + r * 0.69, z, r * 0.85, r * 0.1, r * 0.85, '#e9e2d0'); gb.add(geo.dome, x, y + r * 0.79, z, r * 0.66, r * 0.72, r * 0.66, '#f1ece0'); gb.add(geo.cone, x, y + r * 1.45, z, r * 0.12, r * 0.4, r * 0.12, '#d4b15a');
    }
    else for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2; gb.add(geo.box, x + Math.cos(a) * r * 0.72, y, z + Math.sin(a) * r * 0.72, r * 0.42, r * 0.38, r * 0.42, B.tower, a); }
  }
  function landmark(gb, style, B, x, y, z, s) {
    if (style === 'dome') {
      gb.add(geo.box, x, y, z, 0.72 * s, 0.28 * s, 0.6 * s, '#e7dcc4'); gb.add(geo.cyl, x, y + 0.28 * s, z, 0.24 * s, 0.1 * s, 0.24 * s, '#ddd1b6');
      gb.add(geo.dome, x, y + 0.38 * s, z, 0.25 * s, 0.24 * s, 0.25 * s, '#8b939a'); gb.add(geo.cone, x, y + 0.6 * s, z, 0.025 * s, 0.12 * s, 0.025 * s, '#d4b15a');
      for (const k of [-1, 1]) { gb.add(geo.cyl, x + k * 0.42 * s, y, z - 0.22 * s, 0.035 * s, 0.82 * s, 0.035 * s, '#eee5d2'); gb.add(geo.cone8, x + k * 0.42 * s, y + 0.82 * s, z - 0.22 * s, 0.045 * s, 0.17 * s, 0.045 * s, '#8b939a'); }
    } else if (style === 'hall') { // a palace hall: a white marble terrace, red columns and walls, a double roof of yellow glazed tile
      gb.add(geo.box, x, y, z, 0.86 * s, 0.1 * s, 0.6 * s, '#e6e1d6'); gb.add(geo.box, x, y + 0.1 * s, z, 0.74 * s, 0.05 * s, 0.5 * s, '#efebe2');
      gb.add(geo.box, x, y + 0.15 * s, z, 0.6 * s, 0.24 * s, 0.36 * s, '#9b3b2b');
      for (let k = -3; k <= 3; k++) gb.add(geo.cyl6, x + k * 0.095 * s, y + 0.15 * s, z + 0.2 * s, 0.014 * s, 0.24 * s, 0.014 * s, '#8a2f22');
      gb.add(geo.box, x, y + 0.39 * s, z, 0.84 * s, 0.03 * s, 0.56 * s, '#c9a13a'); gb.add(geo.pyr, x, y + 0.41 * s, z, 0.5 * s, 0.14 * s, 0.33 * s, '#c9a13a');
      gb.add(geo.box, x, y + 0.5 * s, z, 0.42 * s, 0.1 * s, 0.22 * s, '#9b3b2b'); gb.add(geo.box, x, y + 0.6 * s, z, 0.62 * s, 0.025 * s, 0.38 * s, '#c9a13a'); gb.add(geo.pyr, x, y + 0.62 * s, z, 0.36 * s, 0.16 * s, 0.22 * s, '#c9a13a');
      gb.add(geo.box, x, y + 0.74 * s, z, 0.34 * s, 0.035 * s, 0.03 * s, '#b48c2c');
    } else if (style === 'mughal') { // a Mughal mosque: red sandstone, three white onion domes, minarets with kiosks
      gb.add(geo.box, x, y, z, 0.86 * s, 0.06 * s, 0.6 * s, '#b5714f'); gb.add(geo.box, x, y + 0.06 * s, z - 0.06 * s, 0.62 * s, 0.26 * s, 0.26 * s, '#b9704f');
      gb.add(geo.box, x, y + 0.06 * s, z + 0.075 * s, 0.16 * s, 0.32 * s, 0.02 * s, '#e9e2d0');
      for (const [dx, k] of [[-0.2, 0.7], [0, 1], [0.2, 0.7]]) { const r = 0.1 * s * k; gb.add(geo.cyl, x + dx * s, y + 0.32 * s, z - 0.06 * s, r * 0.9, 0.04 * s, r * 0.9, '#e9e2d0'); gb.add(geo.ball, x + dx * s, y + 0.36 * s + r * 0.7, z - 0.06 * s, r * 1.1, r * 1.05, r * 1.1, '#f1ece0'); gb.add(geo.cone, x + dx * s, y + 0.36 * s + r * 1.6, z - 0.06 * s, r * 0.25, r * 0.9, r * 0.25, '#d4b15a'); }
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const mx = x + dx * 0.4 * s, mz = z + dz * 0.27 * s; gb.add(geo.taper, mx, y, mz, 0.04 * s, 0.6 * s, 0.04 * s, '#b9704f'); towerTop(gb, { stone: '#b5714f' , top: 'chhatri' }, mx, y + 0.6 * s, mz, 0.045 * s, s); }
    } else if (style === 'pagoda') {
      for (let k = 0; k < 3; k++) { const w = (0.42 - k * 0.09) * s, yy = y + k * 0.27 * s; gb.add(geo.box, x, yy, z, w, 0.17 * s, w, '#9b3b2b'); gb.add(geo.pyr, x, yy + 0.16 * s, z, w * 1.05, 0.12 * s, w * 1.05, '#3e434b'); }
      gb.add(geo.cyl, x, y + 0.95 * s, z, 0.012 * s, 0.16 * s, 0.012 * s, '#d4b15a');
    } else if (style === 'spire') {
      gb.add(geo.box, x, y, z + 0.1 * s, 0.32 * s, 0.32 * s, 0.62 * s, '#cfc6b4'); gb.add(geo.wedge, x, y + 0.32 * s, z + 0.1 * s, 0.34 * s, 0.22 * s, 0.62 * s, '#5b636c', Math.PI / 2);
      gb.add(geo.box, x, y, z - 0.3 * s, 0.24 * s, 0.62 * s, 0.24 * s, '#d6cdbb'); gb.add(geo.pyr, x, y + 0.62 * s, z - 0.3 * s, 0.19 * s, 0.5 * s, 0.19 * s, '#5b636c');
    } else if (style === 'ziggurat') {
      for (let k = 0; k < 3; k++) { const w = (0.8 - k * 0.22) * s; gb.add(geo.box, x, y + k * 0.16 * s, z, w, 0.16 * s, w, k % 2 ? '#c9ad7d' : '#bb9e6e'); }
      gb.add(geo.box, x, y + 0.48 * s, z, 0.16 * s, 0.14 * s, 0.16 * s, '#a8875a');
    } else { // capitol
      gb.add(geo.box, x, y, z, 0.8 * s, 0.24 * s, 0.42 * s, '#ece8de'); for (let k = -3; k <= 3; k++) gb.add(geo.cyl, x + k * 0.1 * s, y, z + 0.24 * s, 0.018 * s, 0.22 * s, 0.018 * s, '#f4f1ea');
      gb.add(geo.cyl, x, y + 0.24 * s, z, 0.17 * s, 0.14 * s, 0.17 * s, '#e4dfd2'); gb.add(geo.dome, x, y + 0.38 * s, z, 0.17 * s, 0.2 * s, 0.17 * s, '#f1eee6');
    }
  }
  // the garrison's men, armed and dressed in each country's own way (built from a handful of primitives, so they cost little)
  const STEEL = '#9ea3a8', DARKM = '#3b3833';
  function spear(gb, x, y, z, s, h, tip) { gb.add(geo.cyl6, x, y + 0.02 * s, z, 0.007 * s, h * s, 0.007 * s, WOOD); gb.add(geo.cone, x, y + (h + 0.02) * s, z, 0.016 * s, 0.05 * s, 0.016 * s, tip || '#c8c4bc'); }
  function roundShield(gb, x, y, z, s, r, c, rim) { gb.add(geo.cyl6, x, y, z, 0.012 * s, r * s, r * s, rim || c, 0, 0, 0, Math.PI / 2); gb.add(geo.cyl6, x + 0.004 * s, y + 0.15 * r * s, z, 0.012 * s, r * 0.7 * s, r * 0.7 * s, c, 0, 0, 0, Math.PI / 2); }
  function soldier(gb, x, y, z, s, col, dk, seed) {
    const id = MAPD.id, hy = y + 0.255 * s;
    gb.add(geo.cyl6, x, y, z, 0.075 * s, 0.025 * s, 0.075 * s, dk);
    gb.add(geo.taper, x, y + 0.025 * s, z, 0.05 * s, 0.2 * s, 0.05 * s, col, 0, 0, 0, 0, 0.04, seed);
    gb.add(geo.ico, x, hy, z, 0.04 * s, 0.045 * s, 0.04 * s, SKIN);
    const sx = x + 0.055 * s, sy = y + 0.13 * s; // where the shield arm is
    if (id === 'tur') { // a tall spiked helmet, a round shield and a spear
      gb.add(geo.cyl6, x, hy + 0.01 * s, z, 0.043 * s, 0.025 * s, 0.043 * s, STEEL); gb.add(geo.cone8, x, hy + 0.03 * s, z, 0.04 * s, 0.08 * s, 0.04 * s, STEEL);
      gb.add(geo.box, x, y + 0.13 * s, z, 0.105 * s, 0.02 * s, 0.105 * s, dk); roundShield(gb, sx, sy, z + 0.01 * s, s, 0.065, col, '#d4b15a'); spear(gb, x - 0.05 * s, y, z, s, 0.42);
    } else if (id === 'irq') { // a wrapped headcloth, a round leather shield and a spear
      gb.add(geo.ico, x, hy + 0.025 * s, z, 0.046 * s, 0.03 * s, 0.046 * s, '#ece4d2'); gb.add(geo.cone8, x, hy + 0.04 * s, z, 0.022 * s, 0.04 * s, 0.022 * s, STEEL);
      gb.add(geo.box, x, y + 0.12 * s, z, 0.104 * s, 0.025 * s, 0.104 * s, '#ece4d2'); roundShield(gb, sx, sy, z + 0.01 * s, s, 0.06, '#8a6a42', dk); spear(gb, x - 0.05 * s, y, z, s, 0.44);
    } else if (id === 'pak') { // a turban, a small round dhal shield and a curved talwar
      gb.add(geo.ico, x, hy + 0.03 * s, z, 0.05 * s, 0.035 * s, 0.05 * s, '#efe6cf'); gb.add(geo.cone, x + 0.01 * s, hy + 0.05 * s, z, 0.012 * s, 0.04 * s, 0.012 * s, col);
      gb.add(geo.box, x, y + 0.12 * s, z, 0.104 * s, 0.03 * s, 0.104 * s, '#d9952f'); roundShield(gb, sx, sy, z, s, 0.05, DARKM, '#d4b15a');
      gb.add(geo.box, x - 0.06 * s, y + 0.1 * s, z + 0.02 * s, 0.012 * s, 0.2 * s, 0.018 * s, STEEL, 0, 0, 0, 0.35); gb.add(geo.box, x - 0.035 * s, y + 0.1 * s, z + 0.02 * s, 0.05 * s, 0.012 * s, 0.02 * s, '#d4b15a');
    } else if (id === 'chn') { // a rounded helmet with a red tassel, lamellar plates and a halberd
      gb.add(geo.ico, x, hy + 0.005 * s, z, 0.047 * s, 0.05 * s, 0.047 * s, DARKM); gb.add(geo.cone, x, hy + 0.05 * s, z, 0.012 * s, 0.035 * s, 0.012 * s, '#c8402e');
      gb.add(geo.box, x, y + 0.07 * s, z + 0.045 * s, 0.075 * s, 0.13 * s, 0.012 * s, DARKM); spear(gb, x - 0.05 * s, y, z, s, 0.46, STEEL); gb.add(geo.box, x - 0.05 * s, y + 0.42 * s, z, 0.06 * s, 0.012 * s, 0.01 * s, STEEL);
      gb.add(geo.box, x - 0.05 * s, y + 0.39 * s, z, 0.012 * s, 0.03 * s, 0.03 * s, '#c8402e');
    } else if (id === 'jpn') { // a crested kabuto, a yari, and a sashimono banner on the back
      gb.add(geo.ico, x, hy + 0.005 * s, z, 0.05 * s, 0.045 * s, 0.05 * s, '#2d2a28'); gb.add(geo.cyl6, x, hy + 0.0 * s, z, 0.06 * s, 0.012 * s, 0.06 * s, '#2d2a28');
      gb.add(geo.box, x, hy + 0.045 * s, z + 0.02 * s, 0.06 * s, 0.03 * s, 0.006 * s, '#d4b15a', 0, 0, -0.3);
      gb.add(geo.box, x, y + 0.13 * s, z, 0.11 * s, 0.025 * s, 0.09 * s, dk); spear(gb, x - 0.05 * s, y, z, s, 0.46, STEEL);
      gb.add(geo.cyl6, x + 0.01 * s, y + 0.15 * s, z - 0.045 * s, 0.005 * s, 0.32 * s, 0.005 * s, WOOD); gb.add(geo.box, x + 0.035 * s, y + 0.32 * s, z - 0.045 * s, 0.05 * s, 0.13 * s, 0.004 * s, seed % 2 ? col : '#f1ece0');
    } else if (id === 'usa') { // a tricorn hat, a blue coat with cross belts, and a musket with its bayonet
      gb.add(geo.cyl6, x, hy + 0.025 * s, z, 0.06 * s, 0.012 * s, 0.06 * s, '#2b2a2e'); gb.add(geo.cyl6, x, hy + 0.03 * s, z, 0.035 * s, 0.03 * s, 0.035 * s, '#2b2a2e');
      gb.add(geo.box, x, y + 0.05 * s, z + 0.044 * s, 0.012 * s, 0.17 * s, 0.006 * s, '#f1ece0', 0, 0, 0, 0.45); gb.add(geo.box, x, y + 0.05 * s, z + 0.045 * s, 0.012 * s, 0.17 * s, 0.006 * s, '#f1ece0', 0, 0, 0, -0.45);
      gb.add(geo.box, x - 0.05 * s, y + 0.02 * s, z, 0.012 * s, 0.34 * s, 0.016 * s, '#4a3626'); gb.add(geo.cone, x - 0.05 * s, y + 0.36 * s, z, 0.006 * s, 0.07 * s, 0.006 * s, STEEL);
    } else if (id === 'irl') { // bare-headed gallowglass with a long axe and a round shield
      gb.add(geo.ico, x, hy + 0.012 * s, z - 0.006 * s, 0.043 * s, 0.04 * s, 0.043 * s, '#7a4a2a'); roundShield(gb, sx, sy, z + 0.01 * s, s, 0.06, col, '#8a6a42');
      gb.add(geo.cyl6, x - 0.05 * s, y + 0.02 * s, z, 0.007 * s, 0.44 * s, 0.007 * s, WOOD); gb.add(geo.box, x - 0.07 * s, y + 0.4 * s, z, 0.04 * s, 0.06 * s, 0.008 * s, STEEL);
    } else { // gbr: a nasal helmet, a kite shield in the house colours and a spear
      gb.add(geo.ico, x, hy + 0.008 * s, z, 0.045 * s, 0.055 * s, 0.045 * s, STEEL); gb.add(geo.box, x, hy - 0.025 * s, z + 0.04 * s, 0.008 * s, 0.04 * s, 0.008 * s, STEEL);
      gb.add(geo.box, sx, y + 0.06 * s, z + 0.015 * s, 0.016 * s, 0.15 * s, 0.1 * s, col, -0.3); gb.add(geo.cone, sx, y + 0.065 * s, z + 0.015 * s, 0.05 * s, 0.045 * s, 0.009 * s, col, -0.3, 0, Math.PI);
      gb.add(geo.box, sx + 0.004 * s, y + 0.1 * s, z + 0.015 * s, 0.016 * s, 0.025 * s, 0.07 * s, dk, -0.3); spear(gb, x - 0.05 * s, y, z, s, 0.42);
    }
  }
  // market folk: stallholders and shoppers in everyday dress, some with baskets or loads
  const CLOTH = {
    tur: ['#a8322a', '#2f5d7a', '#e3d6b8', '#6b4a7a', '#3f6b4a'], irq: ['#ece4d2', '#2b2a2e', '#a88a5a', '#3f5f7a', '#7a3a2e'], pak: ['#d9952f', '#b8406a', '#3f8a6a', '#efe6cf', '#4a5aa0'],
    chn: ['#3f5f8a', '#5a4a3a', '#8a3a2e', '#d8cfb8', '#4a6a5a'], jpn: ['#3a4a6a', '#7a5a3a', '#d8cfb8', '#5a6a4a', '#8a4a5a'], usa: ['#6a4a32', '#3f5f7a', '#a8322a', '#e3d6b8', '#5a6a4a'],
    gbr: ['#5a4a3a', '#3f6b4a', '#8a3a2e', '#d8cfb8', '#4a5a7a'], irl: ['#3f6b4a', '#6a4a32', '#d8cfb8', '#8a3a2e', '#4a5a6a'],
  };
  function person(gb, x, y, z, s, R, lead) {
    const id = MAPD.id, P = CLOTH[id] || CLOTH.gbr, c = P[Math.floor(R() * P.length)], robe = R() < 0.5, hy = y + 0.235 * s, r = R();
    gb.add(geo.taper, x, y, z, (robe ? 0.052 : 0.044) * s, 0.2 * s, (robe ? 0.052 : 0.044) * s, c);
    gb.add(geo.ico, x, hy, z, 0.038 * s, 0.042 * s, 0.038 * s, SKIN);
    if (id === 'chn' || id === 'jpn') { if (r < 0.55) gb.add(geo.cone8, x, hy + 0.015 * s, z, 0.085 * s, 0.045 * s, 0.085 * s, '#d8c08a'); else gb.add(geo.ico, x, hy + 0.045 * s, z - 0.01 * s, 0.018 * s, 0.018 * s, 0.018 * s, '#2a2622'); }
    else if (id === 'tur' || id === 'irq' || id === 'pak') { if (robe) gb.add(geo.ico, x, hy - 0.01 * s, z, 0.045 * s, 0.055 * s, 0.045 * s, P[(P.indexOf(c) + 2) % P.length]); else gb.add(geo.ico, x, hy + 0.028 * s, z, 0.044 * s, 0.028 * s, 0.044 * s, '#efe6cf'); }
    else if (id === 'usa') { gb.add(geo.cyl6, x, hy + 0.025 * s, z, 0.065 * s, 0.008 * s, 0.065 * s, robe ? '#e3d6b8' : '#5a4632'); gb.add(geo.cyl6, x, hy + 0.03 * s, z, 0.035 * s, 0.035 * s, 0.035 * s, robe ? '#e3d6b8' : '#5a4632'); }
    else { if (robe) gb.add(geo.ico, x, hy - 0.005 * s, z - 0.004 * s, 0.045 * s, 0.05 * s, 0.045 * s, '#efe9dc'); else gb.add(geo.cyl6, x, hy + 0.025 * s, z + 0.005 * s, 0.045 * s, 0.015 * s, 0.05 * s, '#4a4038'); }
    if (lead) { gb.add(geo.box, x, y + 0.1 * s, z + 0.045 * s, 0.07 * s, 0.1 * s, 0.01 * s, '#efe9dc'); return; } // the stallholder's apron
    const k = R();
    if (k < 0.35) { gb.add(geo.cyl6, x + 0.055 * s, y + 0.08 * s, z, 0.03 * s, 0.035 * s, 0.03 * s, '#b08a52'); gb.add(geo.ico, x + 0.055 * s, y + 0.12 * s, z, 0.022 * s, 0.012 * s, 0.022 * s, ['#c0522e', '#d9b04a', '#7f9a3e'][Math.floor(R() * 3)]); } // a basket of produce
    else if (k < 0.55 && id !== 'usa' && id !== 'gbr' && id !== 'irl') gb.add(geo.cyl6, x, hy + 0.05 * s, z, 0.035 * s, 0.04 * s, 0.035 * s, '#b0643a'); // a pot carried on the head
    else if (k < 0.7) gb.add(geo.box, x, y + 0.09 * s, z - 0.05 * s, 0.06 * s, 0.08 * s, 0.035 * s, '#8a6a42'); // a sack on the back
  }
  function crowd(gb, mx, y, mz, s, R) {
    const id = MAPD.id, back = id === 'tur' || id === 'irq' || id === 'usa' ? 0.32 : 0.16, spots = [[-0.32, back + 0.1], [0.3, back + 0.12], [-0.05, back + 0.2], [0.42, back - 0.02]];
    const n = 3 + (R() < 0.5 ? 1 : 0);
    for (let k = 0; k < n; k++) { const [dx, dz] = spots[k]; person(gb, mx + (dx + (R() - 0.5) * 0.06) * s, y, mz + dz * s, s * 0.92, R, false); }
    // stallholders behind their wares
    if (id === 'chn' || id === 'jpn' || id === 'pak') for (const k of [-1, 1]) person(gb, mx + k * 0.25 * s, y, mz - 0.09 * s + (k > 0 ? 0.06 : 0) * s, s * 0.92, R, true);
    else if (id === 'gbr' || id === 'irl') for (const k of [-1, 1]) person(gb, mx + k * 0.28 * s, y, mz - 0.12 * s, s * 0.92, R, true);
    else if (id === 'usa') person(gb, mx - 0.1 * s, y, mz + 0.2 * s, s * 0.92, R, true);
    else person(gb, mx + 0.15 * s, y, mz + 0.27 * s, s * 0.92, R, true);
  }
  let cloths = []; // where the tile being dressed wants its flags; one instanced mesh draws them all (see layFlags)
  function flag(gb, x, y, z, s, big) {
    const h = (big ? 1.2 : 0.92) * s, fw = (big ? 0.74 : 0.52) * s, fh = (big ? 0.48 : 0.34) * s;
    gb.add(geo.cyl6, x, y, z, 0.014 * s, h, 0.014 * s, '#4a3a2a'); gb.add(geo.ico, x, y + h, z, 0.03 * s, 0.03 * s, 0.03 * s, '#d4b15a');
    cloths.push([x, y + h - fh * 0.62, z, fw, fh]);
  }
  function dressTile(i, t) {
    const v = S.pv[i], I = info[i], B = BUILD[TH.build] || BUILD.terracotta, top = t.top;
    const ax = I.ax, az = I.ay, s = Math.max(1.25, ms * 0.5) * (0.82 + I.tz * 0.18), seed = I.seed;
    t.mk.clear(); cloths = []; t.arms = null;
    const gb = new GB(); homes = t.homes = []; curP = i; homesDirty = true;
    if (v.o < 0) {
      const d = new T.Mesh(geo.disc, discMats(v.num)); d.castShadow = d.receiveShadow = true; const r = 0.72 * Math.min(1.3, ms / 2.4); // the same size in every province
      d.position.set(ax, top + 0.1, az); d.scale.set(r, 1, r); t.mk.add(d);
      const tk = sprite(tokenTex(v.num), TOK_H); tk.position.set(ax, top + 0.9 + r * 0.25, az); t.mk.add(tk);
      // unclaimed land still has its people: a village behind the token, a small walled town where the province is a big one
      if (Q.deco >= 0.3) {
        const R = rng(seed + 31), town = I.fx.has('urban') || isKey(i), n = town ? 6 : 4;
        for (let k = 0; k < n; k++) { const a = -Math.PI / 2 + (k - (n - 1) / 2) * (town ? 0.62 : 0.8) + (R() - 0.5) * 0.25, rr = r + (0.42 + R() * 0.3 + (k % 2) * 0.22) * s; house(gb, B, ax + Math.cos(a) * rr, top, az + Math.sin(a) * rr, s * 0.72, a + Math.PI / 2 + (R() - 0.5) * 0.4, seed + k, k === 0 && town); }
        if (town) { const a = -Math.PI / 2 + 0.2, rr = r + 0.95 * s, x = ax + Math.cos(a) * rr, z = az + Math.sin(a) * rr; gb.add(geo.cyl, x, top, z, 0.11 * s, 0.5 * s, 0.11 * s, B.tower); towerTop(gb, B, x, top + 0.5 * s, z, 0.11 * s, s); }
      }
    } else {
      const f = S.f[v.o], cap = isCap(i), key = isKey(i), R = rng(seed + 11);
      // houses: a village, a walled town for a capital
      const nH = cap ? 6 : I.fx.has('urban') ? 5 : 3;
      if (cap && sculpt('castle', ax - 0.1 * s, top, az - 0.42 * s, s * 1.12, (h2(i, 9, 4) - 0.5) * 0.7)) { // a sculpted castle, its town gathered round the foot of it
        for (let k = 0; k < 7; k++) { const a = Math.PI * (0.06 + k * 0.147) + (R() - 0.5) * 0.12, rr = (1.02 + (k % 2) * 0.2) * s; if (k === 3) continue; house(gb, B, ax - 0.1 * s + Math.cos(a) * rr, top, az - 0.42 * s + Math.sin(a) * rr, s * 0.72, a + Math.PI / 2 + (R() - 0.5) * 0.3, seed + k, false); }
        flag(gb, ax - 0.95 * s, top, az + 0.2 * s, s, true);
      } else if (cap) {
        const Rw = 0.92 * s, seg = 8;
        for (let k = 0; k < seg; k++) { const a = (k + 0.5) / seg * Math.PI * 2, x = ax + Math.cos(a) * Rw, z = az - 0.15 * s + Math.sin(a) * Rw; if (k === 2) continue; gb.add(geo.box, x, top, z, 2 * Rw * Math.sin(Math.PI / seg) * 1.02, 0.26 * s, 0.1 * s, B.stone, -a + Math.PI / 2); }
        for (let k = 0; k < seg; k += 2) { const a = k / seg * Math.PI * 2, x = ax + Math.cos(a) * Rw, z = az - 0.15 * s + Math.sin(a) * Rw; gb.add(geo.cyl, x, top, z, 0.12 * s, 0.42 * s, 0.12 * s, B.tower); towerTop(gb, B, x, top + 0.42 * s, z, 0.12 * s, s); }
        gb.add(geo.box, ax - 0.1 * s, top, az - 0.35 * s, 0.36 * s, 0.62 * s, 0.36 * s, B.tower); towerTop(gb, B, ax - 0.1 * s, top + 0.62 * s, az - 0.35 * s, 0.2 * s, s);
        for (let k = 0; k < nH; k++) { const a = k / nH * Math.PI * 2 + R(), rr = (0.35 + R() * 0.3) * s; const x = ax + Math.cos(a) * rr, z = az - 0.1 * s + Math.sin(a) * rr; if (Math.hypot(x - (ax - 0.1 * s), z - (az - 0.35 * s)) < 0.32 * s) continue; house(gb, B, x, top, z, s * 0.7, R() * 0.6 - 0.3 + (k % 2) * Math.PI / 2, seed + k, false); }
        flag(gb, ax - 0.1 * s, top + 0.62 * s, az - 0.35 * s, s, true);
        for (const k of [1, -1]) flag(gb, ax + k * Rw * 0.98, top + 0.42 * s, az - 0.15 * s, s * 0.62, false);
      } else {
        for (let k = 0; k < nH; k++) { const a = -Math.PI / 2 + (k - (nH - 1) / 2) * 0.95 + (R() - 0.5) * 0.3, rr = (0.42 + R() * 0.18) * s; house(gb, B, ax + Math.cos(a) * rr, top, az + Math.sin(a) * rr - 0.05 * s, s, a + Math.PI / 2 + (R() - 0.5) * 0.4, seed + k, k === 0 && I.fx.has('urban')); }
        flag(gb, ax - 0.55 * s, top, az + 0.25 * s, s, false);
      }
      if (key) landmark(gb, TH.landmark, B, ax + (cap ? 1.55 : 0.85) * s, top, az - (cap ? 0.55 : 0.5) * s, s * (cap ? 1.05 : 0.95));
      if (v.mk) sculpt('stall', ax + (cap ? 1.9 : 1.3) * s, top, az + (cap ? 0.5 : 0.2) * s, s, 0.3);
      if (v.mk) market(gb, ax + (cap ? 1.45 : 0.85) * s, top, az + (cap ? 0.65 : 0.35) * s, s, f, R);
      // the garrison: one figure per army, up to five; the shield badge gives the exact count
      const n = Math.min(v.a, 5), fx0 = ax + (cap ? 0.05 : 0.15) * s, fz0 = az + (cap ? 1.15 : 0.72) * s;
      for (let k = 0; k < n; k++) { const row = k < 3 ? 0 : 1, col = row ? k - 3 : k, cnt = row ? n - 3 : Math.min(3, n); soldier(gb, fx0 + (col - (cnt - 1) / 2) * 0.2 * s, top, fz0 + row * 0.2 * s, s, f.col, f.dk, seed + k); }
      // the army's camp goes up behind its men: one tent per army raised, in the country's own style
      if (v.a > 0 && Q.deco >= 0.3) camp(gb, fx0, top, fz0 + (n > 3 ? 0.62 : 0.45) * s, s, Math.min(v.a, 6), f, R);
      const b = sprite(badgeTex(v.a, f.col, f.dk), TOK_H * BADGE_H / 96 * 1.08); b.position.set(ax + 0.62 * s, top + 0.9 * s, az + 0.7 * s); b.renderOrder = 7; t.mk.add(b); t.badge = b;
      if (v.un > 0 && !showKnow) { const g = new T.Group(); g.add(new T.Mesh(geo.flame, MAT.fl1), new T.Mesh(geo.flame2, MAT.fl2)); g.position.set(ax + 0.42 * s, top, az - 0.05 * s); g.scale.setScalar(s * 0.42); g.userData.flame = R() * 6; t.mk.add(g); }
      if (cap && !showKnow) { // the house's arms stand over its capital, on a seal of its colour laid round the walls
        const e = sprite(armsTex(f), 1); e.center.set(0.5, 0.01); e.position.set(ax - 0.1 * s, top + 1.35 * s, az - 0.35 * s); e.renderOrder = 6; e.userData.mine = f.human; t.mk.add(e); t.arms = e; sizeArms(t, zoomFactor());
        const seal = new T.Mesh(geo.seal, sealMat(f)); seal.scale.set(1.5 * s, 1, 1.5 * s); seal.position.set(ax, top + 0.03, az + 0.02 * s); seal.renderOrder = 3; t.mk.add(seal);
      }
      if (showNums) { const tk = sprite(tokenTex(v.num), TOK_H * 0.86); tk.position.set(ax - 0.75 * s, top + 0.55 * s, az + 0.7 * s); t.mk.add(tk); }
    }
    homes = null; curP = -1;
    t.cloths = cloths; t.house = v.o >= 0 ? S.f[v.o].fid : ''; flagDirty = true;
    if (t.dyn.geometry) t.dyn.geometry.dispose();
    t.dyn.geometry = gb.empty ? new T.BufferGeometry() : gb.build();
  }

  const armsTex = f => { const k = 'arms' + MAPD.id + f.fid + (f.human ? '+' : ''); return tex[k] || (tex[k] = FX.capitalTex(f, MAPD.id, f.human)); };
  const sealMat = f => { const k = 'seal' + MAPD.id + f.fid; if (!MAT[k]) { tex[k] = FX.sealTex(f); MAT[k] = new T.MeshStandardMaterial({ map: tex[k], color: 0xb8b8b8, envMapIntensity: 0.6, transparent: true, roughness: 0.8, metalness: 0.1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }); } return MAT[k]; };
  // the arms grow as you come closer: small enough from afar not to hide the neighbours, grand up close
  function sizeArms(t, z) { const h = Math.max(0.05, Math.min(0.115, 0.04 + 0.0135 * z)) * (t.arms.userData.mine ? 1.12 : 1); t.arms.scale.set(h * 0.8, h, 1); }
  // place every flag on the board: only when a tile is dressed or moves
  function layFlags() {
    if (!flags) return; let n = 0; const cell = flags.userData.cell; flagDirty = false;
    for (const t of tiles) {
      if (!t.cloths || flagOf[t.house] === undefined) continue; const y = t.mesh.position.y;
      for (const c of t.cloths) { if (n >= flags.instanceMatrix.count) break; _q.setFromAxisAngle(_iy, -0.2); _p.set(c[0], c[1] + y, c[2]); _s.set(c[3], c[4], c[3]); flags.setMatrixAt(n, _m.compose(_p, _q, _s)); cell.array[n++] = flagOf[t.house]; }
    }
    flags.count = n; flags.instanceMatrix.needsUpdate = true; cell.needsUpdate = true;
  }

  // ---------- what the game builds on the board: army camps and markets, in each country's style ----------
  function tent(gb, x, y, z, s, ry, col, dk, k) {
    const id = MAPD.id, canvas = '#ece4cf';
    if (id === 'tur') { gb.add(geo.cyl, x, y, z, 0.1 * s, 0.11 * s, 0.1 * s, canvas); gb.add(geo.cone8, x, y + 0.11 * s, z, 0.12 * s, 0.1 * s, 0.12 * s, k % 2 ? col : '#f3ecdc'); gb.add(geo.box, x, y + 0.105 * s, z, 0.205 * s, 0.015 * s, 0.205 * s, col); } // an Ottoman pavilion
    else if (id === 'irq') { gb.add(geo.wedge, x, y, z, 0.24 * s, 0.13 * s, 0.17 * s, k % 2 ? '#c9b48a' : '#a89270', ry); gb.add(geo.box, x, y + 0.12 * s, z, 0.02 * s, 0.015 * s, 0.18 * s, col, ry); } // reed and cloth shelters
    else if (id === 'pak') { for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) gb.add(geo.cyl6, x + dx * 0.08 * s, y, z + dz * 0.07 * s, 0.007 * s, 0.14 * s, 0.007 * s, WOOD); gb.add(geo.pyr, x, y + 0.13 * s, z, 0.14 * s, 0.05 * s, 0.12 * s, k % 3 === 0 ? col : k % 3 === 1 ? '#d9952f' : '#b8406a'); gb.add(geo.box, x, y, z, 0.12 * s, 0.07 * s, 0.1 * s, canvas); } // a shamiana canopy over a tent
    else if (id === 'chn' || id === 'jpn') { gb.add(geo.box, x, y, z, 0.17 * s, 0.09 * s, 0.15 * s, id === 'jpn' ? '#efe9dc' : canvas, ry); gb.add(geo.pyr, x, y + 0.09 * s, z, 0.13 * s, 0.07 * s, 0.12 * s, col, ry);
      if (id === 'jpn') { gb.add(geo.cyl6, x + 0.11 * s, y, z, 0.006 * s, 0.42 * s, 0.006 * s, WOOD); gb.add(geo.box, x + 0.125 * s, y + 0.2 * s, z, 0.004 * s, 0.2 * s, 0.05 * s, k % 2 ? col : '#f1ece0'); } } // nobori banners in Japan
    else if (id === 'usa') { gb.add(geo.box, x, y, z, 0.18 * s, 0.08 * s, 0.13 * s, canvas, ry); gb.add(geo.wedge, x, y + 0.08 * s, z, 0.14 * s, 0.07 * s, 0.19 * s, '#e2d8c0', ry + Math.PI / 2); } // a frontier wall tent
    else { gb.add(geo.cone8, x, y, z, 0.11 * s, 0.22 * s, 0.11 * s, canvas); gb.add(geo.cyl6, x, y + 0.2 * s, z, 0.005 * s, 0.07 * s, 0.005 * s, WOOD); gb.add(geo.box, x + 0.02 * s, y + 0.25 * s, z, 0.04 * s, 0.02 * s, 0.003 * s, col); } // bell tents with pennants
  }
  function camp(gb, x, y, z, s, n, f, R) {
    for (let k = 0; k < n; k++) { const row = k < 3 ? 0 : 1, col = row ? k - 3 : k, cnt = row ? n - 3 : Math.min(3, n); tent(gb, x + (col - (cnt - 1) / 2) * 0.26 * s + row * 0.13 * s, y, z + row * 0.24 * s, s, R() * 0.4 - 0.2, f.col, f.dk, k); }
    const fx = x - (Math.min(3, n) / 2 + 0.6) * 0.26 * s, fz = z + 0.05 * s; // the fire and a rack of spears
    gb.add(geo.cyl, fx, y, fz, 0.05 * s, 0.015 * s, 0.05 * s, '#5a5048'); gb.add(geo.cone, fx, y + 0.012 * s, fz, 0.03 * s, 0.07 * s, 0.03 * s, '#e2873a'); gb.add(geo.cone, fx, y + 0.012 * s, fz, 0.015 * s, 0.045 * s, 0.015 * s, '#f2c75a');
    for (let k = 0; k < 4; k++) gb.add(geo.cyl6, fx + 0.12 * s + k * 0.025 * s, y, fz - 0.06 * s, 0.004 * s, 0.24 * s, 0.004 * s, WOOD, 0, 0, 0, -0.18);
  }
  function market(gb, mx, y, mz, s, f, R) {
    const id = MAPD.id, posts = (x, z, h) => { for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) gb.add(geo.cyl6, x + dx * 0.085 * s, y, z + dz * 0.07 * s, 0.008 * s, h * s, 0.008 * s, WOOD); };
    const goods = (x, z) => { gb.add(geo.box, x, y, z, 0.12 * s, 0.07 * s, 0.08 * s, '#8a6a42'); gb.add(geo.ico, x - 0.03 * s, y + 0.08 * s, z, 0.03 * s, 0.025 * s, 0.03 * s, ['#c0522e', '#d9b04a', '#7f9a3e'][Math.floor(R() * 3)]); };
    if (id === 'chn' || id === 'jpn') { // stalls under little tiled roofs, red paper lanterns strung between them
      for (let k = 0; k < 3; k++) { const x = mx + (k - 1) * 0.25 * s, z = mz + (k % 2) * 0.06 * s; posts(x, z, 0.16); gb.add(geo.box, x, y + 0.16 * s, z, 0.23 * s, 0.02 * s, 0.19 * s, '#3d4249'); gb.add(geo.pyr, x, y + 0.17 * s, z, 0.13 * s, 0.05 * s, 0.11 * s, '#4b5059'); goods(x, z); gb.add(geo.ico, x + 0.125 * s, y + 0.13 * s, z + 0.1 * s, 0.025 * s, 0.03 * s, 0.025 * s, '#c8402e'); }
    } else if (id === 'gbr' || id === 'irl') { // a market cross with canvas stalls round it
      gb.add(geo.box, mx, y, mz + 0.05 * s, 0.14 * s, 0.04 * s, 0.14 * s, '#b3ab9b'); gb.add(geo.taper, mx, y + 0.04 * s, mz + 0.05 * s, 0.025 * s, 0.32 * s, 0.025 * s, '#b3ab9b'); gb.add(geo.box, mx, y + 0.3 * s, mz + 0.05 * s, 0.1 * s, 0.022 * s, 0.022 * s, '#b3ab9b');
      for (const k of [-1, 1]) { const x = mx + k * 0.28 * s; posts(x, mz, 0.15); gb.add(geo.wedge, x, y + 0.15 * s, mz, 0.22 * s, 0.07 * s, 0.18 * s, k > 0 ? '#ece4cf' : '#3f6b4a', Math.PI / 2); goods(x, mz); }
    } else if (id === 'usa') { // a general store with a false front, and a covered wagon at the rail
      gb.add(geo.box, mx, y, mz, 0.34 * s, 0.22 * s, 0.24 * s, '#a87d55'); gb.add(geo.box, mx, y + 0.22 * s, mz + 0.115 * s, 0.34 * s, 0.1 * s, 0.02 * s, '#b58a60'); gb.add(geo.box, mx, y + 0.1 * s, mz + 0.16 * s, 0.34 * s, 0.015 * s, 0.1 * s, '#6e5134');
      const wx = mx + 0.36 * s; gb.add(geo.box, wx, y + 0.05 * s, mz + 0.1 * s, 0.24 * s, 0.05 * s, 0.11 * s, '#7a5a3a'); gb.add(geo.cyl, wx, y + 0.1 * s, mz + 0.1 * s, 0.07 * s, 0.22 * s, 0.07 * s, '#efe7d4', 0, 0, Math.PI / 2); for (const q of [-1, 1]) gb.add(geo.cyl, wx + q * 0.08 * s, y + 0.05 * s, mz + 0.16 * s, 0.05 * s, 0.01 * s, 0.05 * s, '#5b4632', 0, 0, Math.PI / 2);
    } else if (id === 'tur' || id === 'irq') { // a domed covered bazaar, with awnings out front
      const wall = id === 'irq' ? '#cdb487' : '#e2d6bc'; gb.add(geo.box, mx, y, mz - 0.05 * s, 0.5 * s, 0.16 * s, 0.2 * s, wall); for (let k = -1; k <= 1; k++) gb.add(geo.dome, mx + k * 0.16 * s, y + 0.16 * s, mz - 0.05 * s, 0.07 * s, 0.07 * s, 0.07 * s, id === 'irq' ? '#3f7fa0' : '#8b939a');
      for (let k = 0; k < 2; k++) { const x = mx + (k - 0.5) * 0.3 * s, z = mz + 0.17 * s; posts(x, z, 0.14); gb.add(geo.box, x, y + 0.14 * s, z, 0.21 * s, 0.022 * s, 0.17 * s, k ? '#e9dcbc' : '#a8322a', 0, 0, 0.18); goods(x, z); }
    } else { // Pakistan: a bazaar of bright canopies
      for (let k = 0; k < 3; k++) { const x = mx + (k - 1) * 0.24 * s, z = mz + (k % 2) * 0.08 * s; posts(x, z, 0.17); gb.add(geo.pyr, x, y + 0.17 * s, z, 0.15 * s, 0.05 * s, 0.13 * s, ['#d9952f', '#b8406a', '#3f8a6a'][k]); goods(x, z); }
    }
    for (let k = 0; k < 3; k++) gb.add(geo.cyl, mx + (k - 1) * 0.12 * s, y, mz + 0.3 * s, 0.03 * s, 0.035 * s, 0.03 * s, '#d4b15a'); // the coin the market brings in
    if (Q.deco >= 0.3) crowd(gb, mx, y, mz, s, R);
  }

  // ---------- ships: ambient traffic in deep water, on loops that stay at sea ----------
  function makeShips() {
    ships = []; if (!Q.ships) return;
    const R = rng(MAPD.id.charCodeAt(0) * 97 + 5), seaOK = (x, z) => { const cx = Math.floor(x), cz = Math.floor(z); if (cx < 1 || cz < 1 || cx >= W - 1 || cz >= H - 1) return false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (G[(cz + dy) * W + cx + dx] !== 0) return false; return true; };
    const s = Math.max(1.2, ms * 0.45);
    for (let tries = 0; tries < 400 && ships.length < Q.ships; tries++) {
      const x = 2 + R() * (W - 4), z = 2 + R() * (H - 4), rad = 2.5 + R() * 5;
      let good = true; for (let a = 0; a < 16 && good; a++) { const t = a / 16 * Math.PI * 2; good = seaOK(x + Math.cos(t) * rad, z + Math.sin(t) * rad); }
      if (!good || ships.some(o => Math.hypot(o.cx - x, o.cz - z) < 8)) continue;
      const id = MAPD.id, junk = id === 'chn' || id === 'jpn', dhow = id === 'irq' || id === 'pak';
      const gb = new GB(), hull = R() < 0.5 ? '#6b4a2e' : '#5a3f28', sail = junk ? (R() < 0.5 ? '#9a5232' : '#b07a4a') : dhow ? '#e9dcc0' : R() < 0.3 ? '#a8322a' : '#efe4c9';
      gb.add(geo.box, 0, -0.05 * s, 0, 0.6 * s, 0.12 * s, 0.18 * s, hull); gb.add(geo.wedge, 0.36 * s, -0.05 * s, 0, 0.18 * s, 0.24 * s, 0.12 * s, hull, Math.PI / 2, 0, 0, Math.PI);
      gb.add(geo.cyl6, 0, 0.05 * s, 0, 0.012 * s, 0.55 * s, 0.012 * s, '#4a3a2a');
      if (dhow) { gb.add(geo.wedge, 0.02 * s, 0.12 * s, 0, 0.62 * s, 0.5 * s, 0.01 * s, sail, 0, 0.5, 0, -0.35); } // a lateen sail on a dhow
      else { gb.add(geo.sail, 0.0, 0.35 * s, 0, 0.02, 0.36 * s, 0.4 * s, sail, Math.PI / 2, 0.5); if (junk) for (let k = 0; k < 4; k++) gb.add(geo.box, 0, 0.17 * s + k * 0.1 * s, 0, 0.025 * s, 0.008 * s, 0.42 * s, '#3a2a1e'); } // a junk's battened sail
      const m = new T.Mesh(gb.build(), MAT.dyn); m.castShadow = true; root.add(m);
      ships.push({ m, cx: x, cz: z, r: rad, a: R() * 6.28, w: (0.03 + R() * 0.04) * (R() < 0.5 ? -1 : 1) });
    }
  }

  // ---------- build the board for the current map ----------
  function disposeRoot() {
    if (!root) return;
    scene.remove(root);
    const keep = new Set(Object.values(geo).concat(MD ? Object.values(MD.geo) : [], Object.values(LK.shapes)));
    root.traverse(o => { if (o.geometry && !keep.has(o.geometry)) o.geometry.dispose(); const ms_ = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; for (const m of ms_) if (!Object.values(MAT).includes(m) && !Object.values(tokMat).flat().includes(m)) { if (m.map && m.map !== terrainTex && !Object.values(tex).includes(m.map)) m.map.dispose(); m.dispose(); } });
    if (waterMat) { waterMat.uniforms.uDist.value.dispose(); waterMat.dispose(); }
  }
  function build() {
    if (!renderer) init();
    parts(); materials();
    const t0 = performance.now();
    disposeRoot();
    root = new T.Group(); scene.add(root); tiles = []; fx = []; smoke = []; lastFlash = null; pickList = []; inst = []; homeMesh = {}; homesDirty = true;
    TH = themeOf(MAPD.id); if (MD) MD.need(MAPD.id);
    let land = 0; for (let k = 0; k < W * H; k++) if (G[k] > 0) land++;
    landA = land / NP; ms = Math.max(1.1, Math.min(3.0, Math.sqrt(landA) * 0.27));
    analyse();
    // the ground depends only on the map and the texture size, so a rebuild of the same board keeps it (painting takes about a second)
    const gk = MAPD.id + Q.tex; if (!terrainTex || groundKey !== gk) { if (terrainTex) terrainTex.dispose(); terrainTex = paintGround(Q.tex); groundKey = gk; }
    // a dark earthen base under all the land, so the joins between territories read as carved grooves
    const baseLoops = traceLoops((x, y) => G[y * W + x] > 0);
    const base = new T.Mesh(slab(baseLoops, 0.95, -0.05, 0.2), [new T.MeshStandardMaterial({ color: lin('#3e3122'), roughness: 1 }), new T.MeshStandardMaterial({ color: lin('#8a7356'), roughness: 1 })]);
    base.receiveShadow = true; base.userData.p = -1; root.add(base);
    for (let i = 0; i < NP; i++) {
      const v = i + 1, ht = 1.15 + (P[i].h ? 0.32 : 0) + h2(i, 7, 3) * 0.08, top = ht + 0.2;
      const loops = traceLoops((x, y) => G[y * W + x] === v);
      const g = slab(loops, ht, 0.09);
      const topM = groundDetail(new T.MeshStandardMaterial({ color: C('#ffffff'), map: terrainTex, roughness: 0.93, metalness: 0 })), side = new T.MeshStandardMaterial({ color: lin('#8a6a44'), roughness: 0.95 });
      const mesh = new T.Mesh(g, [topM, side]); mesh.castShadow = mesh.receiveShadow = true; mesh.userData.p = i;
      const rg = ribbon(loops, v, top + 0.025, 0.24, 1.35), rbm = glowEdge(new T.MeshBasicMaterial({ color: C('#f1e4c4'), transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }));
      const rb = new T.Mesh(rg, rbm); rb.renderOrder = 2; mesh.add(rb);
      const dg = decorate(i, top); let deco = null;
      if (dg) { deco = new T.Mesh(dg, MAT.deco); deco.castShadow = true; deco.receiveShadow = true; deco.userData.p = i; mesh.add(deco); pickList.push(deco); }
      const dyn = new T.Mesh(new T.BufferGeometry(), MAT.dyn); dyn.castShadow = true; dyn.receiveShadow = true; mesh.add(dyn);
      const mk = new T.Group(); mesh.add(mk); root.add(mesh); pickList.push(mesh);
      tiles.push({ mesh, top: top, topM, side, rb, rbm, deco, dyn, mk, ht, key: '', o: -2, y: 0, pop: 0, tc: new T.Color(), rc: new T.Color(), ro: 0, tz: info[i].tz, glow: null });
    }
    buildInstances();
    // neighbouring countries: low, muted land fading towards the edge of the map
    // keep only the foreign land near the home country, with a ragged noisy edge, so it fades into the sea
    const fd = new Float32Array(W * H).fill(1e9), fq = [];
    for (let k = 0; k < W * H; k++) if (G[k] > 0) { fd[k] = 0; fq.push(k); }
    for (let h = 0; h < fq.length; h++) { const k = fq[h], x = k % W, y = (k / W) | 0; for (const n of [x > 0 ? k - 1 : -1, x < W - 1 ? k + 1 : -1, y > 0 ? k - W : -1, y < H - 1 ? k + W : -1]) if (n >= 0 && G[n] < 0 && fd[n] > fd[k] + 1) { fd[n] = fd[k] + 1; fq.push(n); } }
    const reach = Math.max(5, Math.min(14, Math.max(W, H) * 0.06));
    const keepF = (x, y) => { if (G[y * W + x] >= 0) return false; const nz = fbm(x * 0.09, y * 0.09, 3); return Math.min(x, y, W - 1 - x, H - 1 - y) > 2 + 9 * nz && fd[y * W + x] < reach * (0.55 + 0.7 * nz); };
    fkeep = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (keepF(x, y)) fkeep[y * W + x] = 1;
    const fl = traceLoops((x, y) => fkeep[y * W + x] === 1);
    if (fl.length) {
      const fm = new T.Mesh(slab(fl, 0.3, 0.05, 0.18), [groundDetail(new T.MeshStandardMaterial({ map: terrainTex, roughness: 1, color: C('#d9d6cc') }), 0.6), new T.MeshStandardMaterial({ color: lin('#6d6656'), roughness: 1 })]);
      fm.receiveShadow = true; fm.userData.p = -1; root.add(fm); foreignMesh = fm;
    } else foreignMesh = null;
    root.add(water());
    linkG = new T.Group(); root.add(linkG);
    for (const [a, b] of SEA) {
      const A = new T.Vector3(P[a].lx + 0.5, 1.9, P[a].ly + 0.5), Bv = new T.Vector3(P[b].lx + 0.5, 1.9, P[b].ly + 0.5), M = A.clone().lerp(Bv, 0.5); M.y += A.distanceTo(Bv) * 0.22 + 2;
      const line = new T.Line(new T.BufferGeometry().setFromPoints(new T.QuadraticBezierCurve3(A, M, Bv).getPoints(40)), new T.LineDashedMaterial({ color: lin('#f5e7c8'), dashSize: 1.1, gapSize: 0.8, transparent: true, opacity: 0.9 }));
      line.computeLineDistances(); linkG.add(line);
    }
    makeShips();
    flagOf = {}; MAPD.houses.forEach((h, i) => { flagOf[h.id] = i; });
    flags = FX.flagMesh(MAPD.houses, MAPD.id, NP + 40); root.add(flags); flagDirty = true;
    gusts = Q.ships && !reduce ? FX.gustMeshes(MAPD.id) : null; FX.wind.group = gusts; FX.wind.on = false; if (gusts) root.add(gusts);
    flock = Q.ships ? FX.birds(W, H, Math.max(0.34, ms * 0.155), MAPD.id) : null; if (flock) { flock.visible = !reduce; root.add(flock); }
    const S2 = Math.max(W, H);
    bank = lensOn ? LK.clouds(W, H, (x, z, r) => { for (let a = 0; a < 12; a++) for (const q of [0, 0.5, 1]) { const u = (x + Math.cos(a * 0.524) * r * q) | 0, v = (z + Math.sin(a * 0.524) * r * q) | 0; if (u >= 0 && v >= 0 && u < W && v < H && G[v * W + u] > 0) return true; } return false; }, FX.U) : null; if (bank) root.add(bank);
    sun.position.set(W / 2 + LK.SUN_DIR.x * S2 * 1.1, LK.SUN_DIR.y * S2 * 1.1, H / 2 + LK.SUN_DIR.z * S2 * 1.1); sun.target.position.set(W / 2, 0, H / 2);
    Object.assign(sun.shadow.camera, { left: -S2 * 0.72, right: S2 * 0.72, top: S2 * 0.72, bottom: -S2 * 0.72, near: 1, far: S2 * 2.4 }); sun.shadow.camera.updateProjectionMatrix();
    controls.maxDistance = S2 * 2; controls.minDistance = S2 * 0.08;
    st.built = MAPD.id; st.builtQ = Q; home = null; shadowDirty = true; DR.reset(); renderer.setPixelRatio(DR.ratio()); resize(); reset();
    st.buildMs = Math.round(performance.now() - t0);
    if (window.LBL) LBL.build();
    applyViewFlags();
  }
  function reset() {
    let x0 = W, x1 = 0, y0 = H, y1 = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (G[y * W + x] > 0) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const cx = (x0 + x1) / 2, cz = (y0 + y1) / 2 + (y1 - y0) * 0.06, w = x1 - x0 + 6, h = y1 - y0 + 6, phi = 0.82;
    const vf = camera.fov * Math.PI / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
    const dist = Math.max(w / 2 / Math.tan(hf / 2), (h * Math.cos(phi * 0.6)) / 2 / Math.tan(vf / 2)) * 0.94;
    controls.target.set(cx, 0, cz); camera.position.set(cx, dist * Math.cos(phi), cz + dist * Math.sin(phi)); camera.lookAt(cx, 0, cz); controls.update();
    home = dist; focusAnim = null;
    // on a tall map the whole country is seen from further away, so the haze starts further off too
    const S2 = Math.max(W, H); scene.fog.near = Math.max(S2 * 1.15, dist * 1.15); scene.fog.far = Math.max(S2 * 3.4, dist * 3.2); waterMat.uniforms.uFogNear.value = scene.fog.near; waterMat.uniforms.uFogFar.value = scene.fog.far;
  }
  function applyViewFlags() {
    shadowDirty = true;
    const pol = st.view === 'political' || showKnow;
    U_DETK.value = pol ? 0.45 : 1;
    for (const t of tiles) { if (t.deco) t.deco.visible = !pol; }
    for (const m of instMeshes) m.visible = !pol;
    for (const s of ships) s.m.visible = !pol;
    if (flock) flock.visible = !pol && !reduce;
    if (bank) bank.visible = !pol && lensOn;
    if (flags) flags.visible = !showKnow;
  }

  // ---------- read the game state into targets ----------
  const WHITE = lin('#fff6df'), HATC = [lin('#2fe0a8'), lin('#ff3b22'), lin('#38b6ff')], GOLD = lin('#ffc21a'), AMETHYST = lin('#c77dff'), BLACK = new T.Color(0), PARCH = C('#efe3c6');
  const ONE = new T.Color(1, 1, 1);
  function sync() {
    if (!st.on || !S) return;
    shadowDirty = true;
    if (st.built !== MAPD.id || st.builtQ !== Q) build();
    const hmap = hatchMap(); choosing = hmap.some(h => h > 0);
    const fl = flash && Date.now() < flash.until ? flash.t : -1, pol = st.view === 'political' || showKnow;
    for (let i = 0; i < NP; i++) {
      const t = tiles[i], v = S.pv[i];
      let c;
      if (showKnow) c = C(KCOL[schBox(i)]).lerp(ONE, 0.18);
      else if (pol) c = v.o >= 0 ? C(S.f[v.o].col).multiplyScalar(0.38) : PARCH.clone().multiplyScalar(0.38);
      else c = v.o >= 0 ? ONE.clone().lerp(C(S.f[v.o].col), st.film ? st.film.wash : 0.13) : ONE.clone().multiplyScalar(0.97);
      if (v.un > 0 && !showKnow) c.multiplyScalar(0.8);
      t.tc.copy(c); t.hc = st.film && v.o >= 0 ? lin(S.f[v.o].col) : null;
      // political view: flat house colours with no painted ground, so ownership reads at a glance
      const wantMap = pol ? null : terrainTex; if (t.topM.map !== wantMap) { t.topM.map = wantMap; t.topM.needsUpdate = true; t.topM.color.copy(c); }
      const hm = hmap[i];
      t.glow = i === quizP ? [AMETHYST, 0.5, 1] : i === S.sel ? [GOLD, 0.16, 1] : i === botFlash ? st.film ? [t.hc || WHITE, t.hc ? 0.2 : 0.08, 0] : [WHITE, 0.32, 0] : fl > 0 && v.num === fl && v.o >= 0 && !unsettled(i) ? [GOLD, 0.34, 1] : hm >= 0 ? [HATC[hm], hm === 0 ? 0.1 : 0.2, 1] : i === hovered ? [WHITE, 0.08, 0] : null;
      t.lift = i === S.sel ? LIFT_SEL : i === hovered ? LIFT_HOV : i === botFlash ? 0.35 : 0;
      // border ribbon: owner colour, or the highlight for selection and legal moves
      if (i === S.sel) { t.rc.copy(GOLD); t.ro = 1; t.rp = 1; }
      else if (hm >= 0) { t.rc.copy(HATC[hm]); t.ro = hm === 0 ? 0.9 : 1; t.rp = 1; }
      else if (i === quizP) { t.rc.copy(AMETHYST); t.ro = 1; t.rp = 1; }
      else if (v.o >= 0) { t.rc.copy(lin(S.f[v.o].col)).lerp(WHITE, 0.08); t.ro = pol ? 0.55 : 0.92; t.rp = 0; }
      else { t.rc.copy(WHITE); t.ro = i === hovered ? 0.5 : pol ? 0.0 : 0.14; t.rp = 0; }
      if (t.o !== -2 && t.o !== v.o) { if (!reduce) t.pop = 1; if (v.o >= 0) burst(i, S.f[v.o].col, 1.4); else burst(i, '#d9d2c2', 1); }
      t.o = v.o;
      const key = [v.o, v.a, v.mk, v.un > 0 ? 1 : 0, v.num, showNums, showKnow, isCap(i), isKey(i)].join('|');
      if (key !== t.key) { t.key = key; dressTile(i, t); }
    }
    // payouts rise from the tiles that earned on this roll (the same test produce() uses)
    if (flash && flash !== lastFlash && Date.now() < flash.until) {
      lastFlash = flash;
      for (let i = 0; i < NP; i++) {
        const v = S.pv[i]; if (!(v.o >= 0 && v.num === flash.t && (!unsettled(i) || hasT(v.o, 'bur')))) continue;
        const f = S.f[v.o], n = (isKey(i) ? 2 : 1) + (v.mk ? (f.treas === 'ricardo' ? 2 : 1) + (f.ch === 'locke' ? 1 : 0) + (hasT(v.o, 'rail') ? 1 : 0) : 0);
        ring(i, '#f2d27a', 1, 0.9);
        if (reduce) continue;
        const s = sprite(resTex(P[i].res, n), 0.042, false); s.renderOrder = 10; s.position.set(info[i].ax, tiles[i].top + 1.6, info[i].ay); s.userData.t0 = performance.now() + Math.random() * 180; s.visible = false; root.add(s); fx.push({ s, kind: 'rise' });
      }
    }
    applyViewFlags();
    needLabels = true;
    if (window.LBL) LBL.content();
  }
  // a ring of light spreading over a territory: production, conquest, revolt
  function ring(i, col, scale = 1, dur = 1) {
    if (!tiles[i]) return;
    const m = new T.Mesh(geo.ring, new T.MeshBasicMaterial({ color: lin(col), transparent: true, opacity: 0.9, depthWrite: false, blending: T.AdditiveBlending }));
    const r = Math.max(1.2, Math.sqrt(info[i].n) * 0.32) * scale; m.position.set(info[i].ax, tiles[i].top + 0.08, info[i].ay); m.scale.setScalar(r * 0.3); m.renderOrder = 8;
    m.userData = { t0: performance.now(), r, dur: (reduce ? 0.6 : dur) * 1000 }; tiles[i].mesh.add(m); fx.push({ s: m, kind: 'ring', tile: tiles[i] });
  }
  function burst(i, col, scale) {
    ring(i, col, scale, 1.3);
    if (!reduce && Q.smoke && tiles[i] && col !== '#d9d2c2') { const p = FX.sparks(info[i].ax, tiles[i].top + 0.5, info[i].ay, Math.max(1.6, ms * 1.05), col); p.userData.t0 = performance.now(); root.add(p); fx.push({ s: p, kind: 'sparks' }); }
    if (!reduce && Q.smoke) puff(i, col === '#d9d2c2' ? '#6e665c' : '#e8e1d2', 5); }
  function puff(i, col, n) {
    const t = tiles[i]; if (!t) return;
    for (let k = 0; k < n; k++) { const s = new T.Sprite(new T.SpriteMaterial({ map: softTex(), color: lin(col), transparent: true, opacity: 0, depthWrite: false })); const sc = Math.max(0.9, ms * 0.5); s.scale.set(sc, sc, 1); s.position.set(info[i].ax + (Math.random() - 0.5) * sc, t.top + 0.4, info[i].ay + (Math.random() - 0.5) * sc); s.userData = { t0: performance.now() + k * 90, sc, vx: (Math.random() - 0.5) * 0.4, vz: (Math.random() - 0.5) * 0.4 }; root.add(s); fx.push({ s, kind: 'puff' }); }
  }

  // ---------- animation ----------
  let lastDraw = 0, smokeT = 0, dry = false, armsZ = -1, choosing = false;
  function frame(now) {
    // behind an opaque menu (the main menu has its own living landscape) the board barely needs drawing
    // the main menu covers the whole screen, so behind it the board is not drawn at all (it used to draw once a
    // second, a full frame with shadows that made the harbour stutter); it draws again the moment the menu closes
    if (document.querySelector('#title:not([hidden]):not(.see-through)')) { lastDraw = 0; return; }
    const modal = document.querySelector('.modal:not([hidden]):not(.see-through)'), gap = modal ? 250 : Q.gap;
    if (now - lastDraw < gap) return;
    if (lastDraw && !modal) DR.sample(now - lastDraw, now, Math.max(Q.gap, 1000 / 60));
    lastDraw = now;
    let moving = false;
    const dt = Math.max(0, Math.min(0.05, (now - (frameT || now)) / 1000)); frameT = now;
    const pulse = 0.6 + 0.4 * Math.sin(now / 260);
    for (const t of tiles) {
      t.topM.color.lerp(t.tc, 0.18);
      const g = t.glow, e = g ? g[0] : null, k = g ? g[1] * (g[2] ? pulse : 1) : 0;
      t.topM.emissive.lerp(e ? _c.copy(e).multiplyScalar(k) : t.hc && st.film ? _c.copy(t.hc).multiplyScalar(st.film.glaze) : BLACK, 0.25); t.side.emissive.copy(t.topM.emissive).multiplyScalar(0.5);
      t.rbm.color.lerp(t.rc, 0.25); const ro = t.ro * (t.rp ? 0.65 + 0.35 * pulse : 1); t.rbm.opacity += (ro - t.rbm.opacity) * 0.25; t.rb.visible = t.rbm.opacity > 0.01;
      const dy = (t.lift || 0) - t.y;
      if (dy) { moving = true; t.y = Math.abs(dy) < 0.002 ? t.lift || 0 : t.y + dy * Math.min(1, dt * 12); }
      if (t.pop > 0) { moving = true; t.pop = Math.max(0, t.pop - dt * 2.0); }
      const bounce = t.pop > 0 ? Math.sin((1 - t.pop) * Math.PI) * 0.7 : 0;
      t.mesh.position.y = t.y + bounce;
      if (t.inst) liftInstances(t);
      if (t.pop > 0) { const k2 = 1 - t.pop; t.dyn.scale.set(1, 0.4 + 0.6 * Math.min(1, k2 * 1.6), 1); } else if (t.dyn.scale.y !== 1) t.dyn.scale.set(1, 1, 1);
      for (const o of t.mk.children) if (o.userData.flame !== undefined) { const f = 1 + Math.sin(now / 90 + o.userData.flame) * 0.12 + Math.sin(now / 37 + o.userData.flame) * 0.06, b = o.userData.base || (o.userData.base = o.scale.x); o.scale.set(b / f, b * f, b / f); }
    }
    for (let j = fx.length - 1; j >= 0; j--) {
      const F = fx[j], s = F.s;
      if (F.kind === 'rise') { const a = (now - s.userData.t0) / 1400; if (a < 0) continue; s.visible = true; s.position.y += dt * 2.6; s.material.opacity = a < 0.15 ? a / 0.15 : Math.max(0, 1 - (a - 0.15) / 0.85); if (a >= 1) { root.remove(s); s.material.dispose(); fx.splice(j, 1); } }
      else if (F.kind === 'sparks') { const a = (now - s.userData.t0) / 1700; s.material.uniforms.uA.value = Math.max(0, a); s.material.uniforms.uPx.value = el.height / (2 * Math.tan(camera.fov * Math.PI / 360)); if (a >= 1) { root.remove(s); s.geometry.dispose(); s.material.dispose(); fx.splice(j, 1); } }
      else if (F.kind === 'ring') { const a = (now - s.userData.t0) / s.userData.dur; s.scale.setScalar(s.userData.r * (0.3 + 0.9 * Math.min(1, a))); s.material.opacity = Math.max(0, 0.9 * (1 - a)); if (a >= 1) { s.parent && s.parent.remove(s); s.material.dispose(); fx.splice(j, 1); } }
      else if (F.kind === 'puff') { const a = (now - s.userData.t0) / 2200; if (a < 0) continue; s.position.y += dt * 0.9; s.position.x += dt * s.userData.vx; s.position.z += dt * s.userData.vz; const sc = s.userData.sc * (1 + a * 1.4); s.scale.set(sc, sc, 1); s.material.opacity = Math.max(0, (a < 0.2 ? a / 0.2 : 1 - (a - 0.2) / 0.8) * 0.55); if (a >= 1) { root.remove(s); s.material.dispose(); fx.splice(j, 1); } }
    }
    // a little smoke from capitals and from territory in unrest
    if (Q.smoke && !reduce && S && now - smokeT > 900) { smokeT = now; for (let i = 0; i < NP; i++) { const v = S.pv[i]; if (v.o >= 0 && (v.un > 0 || (isCap(i) && Math.random() < 0.35))) puff(i, v.un > 0 ? '#5d5750' : '#ddd6c8', 1); } }
    for (const sh of ships) { if (!reduce) sh.a += sh.w * dt; const x = sh.cx + Math.cos(sh.a) * sh.r, z = sh.cz + Math.sin(sh.a) * sh.r; sh.m.position.set(x, 0.06 + Math.sin(now / 700 + sh.cx) * 0.04, z); sh.m.rotation.y = -sh.a + (sh.w > 0 ? -Math.PI / 2 : Math.PI / 2); }
    if (focusAnim) { const a = Math.min(1, (now - focusAnim.t0) / focusAnim.dur), e = a * a * (3 - 2 * a); const t = controls.target; const nx = focusAnim.from[0] + (focusAnim.to[0] - focusAnim.from[0]) * e, nz = focusAnim.from[1] + (focusAnim.to[1] - focusAnim.from[1]) * e; camera.position.x += nx - t.x; camera.position.z += nz - t.z; t.x = nx; t.z = nz; if (a >= 1) focusAnim = null; }
    if (st.film) st.film.eye(camera, controls.target); else controls.update();
    const pol = st.view === 'political' || showKnow, zf = zoomFactor();
    FX.tick(now, { view: { x: controls.target.x, z: controls.target.z, reach: camera.position.distanceTo(controls.target) * 0.42 }, calm: reduce, soft: pol });
    if (moving || flagDirty) layFlags();
    if (moving || homesDirty) layHomes();
    // the arms fade back when the pointer comes near or there are moves to choose between, so they never hide a province
    for (const t of tiles) if (t.arms) {
      if (zf !== armsZ) sizeArms(t, zf);
      let want = choosing ? 0.3 : 1;
      if (hovered >= 0 && lastMove) { t.arms.getWorldPosition(_pv).project(camera); const h = t.arms.scale.y * el.clientHeight / (2 * Math.tan(camera.fov * Math.PI / 360)), r = el.getBoundingClientRect(); if (Math.hypot(lastMove.clientX - r.left - (_pv.x + 1) / 2 * el.clientWidth, lastMove.clientY - r.top - (1 - _pv.y) / 2 * el.clientHeight + h * 0.56) < h * 0.5) want = 0.18; }
      t.arms.material.opacity += (want - t.arms.material.opacity) * 0.2;
    }
    armsZ = zf;
    if (moving || shadowDirty) { renderer.shadowMap.needsUpdate = true; shadowDirty = false; }
    if (!dry) draw(pol, zf);
    const sig = camera.matrixWorld.elements.map(x => x.toFixed(3)).join(',') + camera.aspect;
    if (sig !== camSig || needLabels) { camSig = sig; needLabels = false; if (window.LBL) LBL.place(project, zoomFactor()); if (window.MINI) MINI.view(); }
    if (home) { const z = (Math.round(zoomFactor() * 10) / 10) + '×'; if (z !== st.zl) { st.zl = z; const zl = $('#zLbl'); if (zl) zl.textContent = z; } }
  }
  function draw(pol, zf) {
    if (!lensOn) { camera.layers.enableAll(); renderer.render(scene, camera); return; }
    lens.render(scene, camera, { focus: camera.position.distanceTo(controls.target), mini: pol ? 0 : st.film ? st.film.mini : sstep(1.5, 3.6, zf) * 0.85, tone: st.film && st.film.tone, exposure: st.film ? EXPOSURE * st.film.light : EXPOSURE, flat: pol ? 1 : 0, radius: Math.max(0.7, ms * 0.42), samples: Q.msaa });
  }
  const _pv = new T.Vector3();
  // screen position of a territory's town, for labels (null when behind the camera or off screen)
  function project(i, lift = 0) {
    if (!tiles[i]) return null; const t = tiles[i];
    _pv.set(info[i].ax, t.top + t.y + lift, info[i].ay).project(camera);
    if (_pv.z > 1) return null;
    return [(_pv.x + 1) / 2 * el.clientWidth, (1 - _pv.y) / 2 * el.clientHeight, _pv.z];
  }
  function zoomFactor() { return home ? home / camera.position.distanceTo(controls.target) : 1; }
  // where the screen corners land on the ground, for the minimap's view box
  const _pl = new T.Plane(new T.Vector3(0, 1, 0), 0), _hit = new T.Vector3();
  function footprint() {
    if (!camera) return null; const out = [];
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      ndc.set(x, y); ray.setFromCamera(ndc, camera);
      if (ray.ray.intersectPlane(_pl, _hit)) out.push([_hit.x, _hit.z]); else { const d = ray.ray.direction; out.push([camera.position.x + d.x * 4000, camera.position.z + d.z * 4000]); }
    }
    return out;
  }
  function resize() {
    if (!renderer) return;
    if (DR.dpr !== devicePixelRatio) { DR.reset(); renderer.setPixelRatio(DR.ratio()); }   // moved to another screen
    const wrap = $('#mapwrap'), w = wrap.clientWidth || innerWidth, h = wrap.clientHeight || innerHeight;
    renderer.setSize(w, h, false); el.style.width = w + 'px'; el.style.height = h + 'px';
    camera.aspect = w / h; camera.updateProjectionMatrix(); needLabels = true;
  }
  function enable(on) {
    st.on = on && st.ok;
    if (st.on && !renderer) { try { init(); } catch (e) { console.error(e); st.ok = false; st.on = false; } }
    if (el) el.hidden = !st.on;
    cv.hidden = st.on;
    document.body.classList.toggle('three', st.on);
    if (st.on) { if (S && (st.built !== MAPD.id || st.builtQ !== Q)) build(); resize(); renderer.setAnimationLoop(st.film ? null : frame); sync(); }
    else if (renderer) renderer.setAnimationLoop(null);
  }
  function zoomBy(f) { const t = controls.target, off = camera.position.clone().sub(t); const d = Math.max(controls.minDistance, Math.min(controls.maxDistance, off.length() * f)); camera.position.copy(t).add(off.setLength(d)); controls.update(); }
  function turn(a) { const t = controls.target, off = camera.position.clone().sub(t); off.applyAxisAngle(new T.Vector3(0, 1, 0), a); camera.position.copy(t).add(off); controls.update(); }
  function pan(dx, dz) { const f = new T.Vector3(); camera.getWorldDirection(f); f.y = 0; f.normalize(); const r = new T.Vector3(-f.z, 0, f.x); const d = camera.position.distanceTo(controls.target) * 0.08; const m = r.multiplyScalar(dx * d).add(f.multiplyScalar(-dz * d)); camera.position.add(m); controls.target.add(m); controls.update(); }
  function focus(p, x, z) {
    if (!renderer || !controls) return;
    const tx = p >= 0 && info[p] ? info[p].ax : x, tz = p >= 0 && info[p] ? info[p].ay : z; if (tx === undefined) return;
    const from = [controls.target.x, controls.target.z];
    if (reduce) { camera.position.x += tx - from[0]; camera.position.z += tz - from[1]; controls.target.set(tx, 0, tz); controls.update(); return; }
    focusAnim = { from, to: [tx, tz], t0: performance.now(), dur: 520 };
  }
  window.__pick = (x, y) => (st.on && el ? pick({ clientX: x, clientY: y }) : -2);
  // tests step the clock by hand with this: one frame at a given time (ms), drawn or not
  st.step = (ms, noDraw) => { lastDraw = 0; dry = !!noDraw; try { frame(ms); } finally { dry = false; } };
  // the long Watch mode (js/watch-tv.js) films the board: it draws each frame itself and holds the camera. `film` is its
  // camera: { eye(camera, target), wash (how much of its owner's colour the land takes) and glaze (how brightly), mini, tone, light }
  st.film = null;
  st.shoot = (ms, noDraw) => { dry = !!noDraw; try { frame(ms); } finally { dry = false; } };
  // give back the graphics memory of every country but this one; anything used again is simply sent to the card again
  st.tidy = id => {
    if (MD) { for (const k in MD.pic) if (!k.startsWith(id + '-')) MD.pic[k].dispose(); for (const k in MD.geo) if (!k.startsWith(id + '-')) MD.geo[k].dispose(); }
    for (const k in tex) if (/^(arms|seal|b\d)/.test(k) && !k.startsWith('arms' + id) && !k.startsWith('seal' + id)) tex[k].dispose();
  };
  window.__v3 = () => ({ scene, tiles, info, ships: ships.length, buildMs: st.buildMs, calls: renderer && renderer.info.render.calls, tris: renderer && renderer.info.render.triangles, q: Q, renderer, camera, controls });
  st.retext = () => { for (const k of Object.keys(tex)) if (/^(tok|b|r)/.test(k)) { tex[k].dispose(); delete tex[k]; } for (const k of Object.keys(tokMat)) { tokMat[k][1].dispose(); delete tokMat[k]; } for (const t of tiles) t.key = ''; if (st.on) sync(); };
  st.setView = v => { st.view = v; if (st.on) sync(); };
  st.setQuality = () => { DR.plain = false; DR.slow = 0; Q = QUAL[qualityNow()] || QUAL.medium; if (renderer) applyQuality(); if (st.on && S) { build(); sync(); } };
  st.rebuild = () => { st.built = null; if (st.on && S) { build(); sync(); } };
  if (MD) MD.onReady = id => { if (st.built === id && !st.sculpted) st.rebuild(); };
  st.motion = () => { if (waterMat) waterMat.uniforms.uMotion.value = reduce ? 0.15 : 1; };
  Object.assign(st, { sync, resize, enable, zoomBy, turn, pan, focus, project, footprint, zoomFactor, burst: (i, c) => burst(i, c, 1.3), ring, reset: () => { if (renderer) reset(); } });
  return st;
})();
