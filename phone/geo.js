// geo.js: turns a campaign's real map raster (from js/maps.js) into the phone board's 12 regions.
// Each land cell goes to the nearest of the campaign's 12 seed places, so every region keeps the
// country's true coastline and borders while inner borders stay simple and every region is big
// enough to tap. Pure functions: works in the browser and in node (for the balance tests).
const PhoneGeo = (() => {
  const b64 = s => typeof atob === 'function' ? atob(s) : Buffer.from(s, 'base64').toString('binary');

  function decode(M) {
    const G = new Int16Array(M.W * M.H), bin = b64(M.g);
    let k = 0;
    for (let i = 0; i < bin.length; i += 2) { const v = bin.charCodeAt(i), n = bin.charCodeAt(i + 1), val = v === 255 ? -1 : v; for (let j = 0; j < n; j++) G[k++] = val; }
    return G; // 0 sea, -1 foreign land, >0 province index + 1
  }

  // c: campaign from data.js. Returns labels, adjacency, anchors and the raster.
  function build(c, M) {
    const W = M.W, H = M.H, G = decode(M), N = W * H, R = c.regions, n = R.length;
    const lab = new Int16Array(N).fill(-1);
    for (let k = 0; k < N; k++) {
      if (G[k] <= 0) continue;
      const x = k % W, y = (k / W) | 0;
      let best = -1, bd = 1e9;
      for (let i = 0; i < n; i++) { const dx = x - R[i].x, dy = y - R[i].y, d = dx * dx + dy * dy * (c.yWeight || 1); if (d < bd) { bd = d; best = i; } }
      lab[k] = best;
    }
    // adjacency: regions that share a land edge, plus any sea crossings the campaign lists
    const adj = R.map(() => new Set());
    for (let k = 0; k < N; k++) {
      const a = lab[k]; if (a < 0) continue;
      const x = k % W;
      if (x < W - 1) { const b = lab[k + 1]; if (b >= 0 && b !== a) { adj[a].add(b); adj[b].add(a); } }
      if (k + W < N) { const b = lab[k + W]; if (b >= 0 && b !== a) { adj[a].add(b); adj[b].add(a); } }
    }
    for (const [a, b] of c.links || []) { const i = R.findIndex(r => r.id === a), j = R.findIndex(r => r.id === b); if (i >= 0 && j >= 0) { adj[i].add(j); adj[j].add(i); } }
    // anchor: the cell deepest inside each region, nudged toward its seed (figurines and buildings stand here)
    const dist = new Int16Array(N).fill(-1), q = [];
    for (let k = 0; k < N; k++) {
      if (lab[k] < 0) continue;
      const x = k % W, y = (k / W) | 0;
      const nb = [x > 0 ? k - 1 : -1, x < W - 1 ? k + 1 : -1, y > 0 ? k - W : -1, y < H - 1 ? k + W : -1];
      if (nb.some(j => j < 0 || lab[j] !== lab[k])) { dist[k] = 0; q.push(k); }
    }
    for (let h = 0; h < q.length; h++) {
      const k = q[h], x = k % W, y = (k / W) | 0;
      for (const j of [x > 0 ? k - 1 : -1, x < W - 1 ? k + 1 : -1, y > 0 ? k - W : -1, y < H - 1 ? k + W : -1]) if (j >= 0 && lab[j] === lab[k] && dist[j] < 0) { dist[j] = dist[k] + 1; q.push(j); }
    }
    const anchor = R.map(() => null), score = R.map(() => -1e9), size = R.map(() => 0);
    for (let k = 0; k < N; k++) {
      const r = lab[k]; if (r < 0) continue; size[r]++;
      const x = k % W, y = (k / W) | 0, d = Math.min(dist[k], 9), s = d * 4 - Math.hypot(x - R[r].x, y - R[r].y) * 0.5;
      if (s > score[r]) { score[r] = s; anchor[r] = { x: x + 0.5, y: y + 0.5, d: dist[k] }; }
    }
    return { W, H, G, lab, adj: adj.map(s => [...s].sort((a, b) => a - b)), anchor, size };
  }

  // boundary loops of one region, in raster units, after carving a one-cell groove between regions
  function loops(geo, r) {
    const { W, H, lab } = geo, N = W * H, own = new Uint8Array(N);
    for (let k = 0; k < N; k++) {
      if (lab[k] !== r) continue;
      const x = k % W, y = (k / W) | 0, rt = x < W - 1 ? lab[k + 1] : -1, dn = y < H - 1 ? lab[k + W] : -1;
      if ((rt >= 0 && rt !== r) || (dn >= 0 && dn !== r)) continue; // the groove
      own[k] = 1;
    }
    const at = (x, y) => x >= 0 && y >= 0 && x < W && y < H && own[y * W + x];
    const out = new Map(); // "x,y" -> list of [x2,y2]
    const add = (x1, y1, x2, y2) => { const key = x1 + ',' + y1; if (!out.has(key)) out.set(key, []); out.get(key).push([x2, y2]); };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!own[y * W + x]) continue;
      if (!at(x, y - 1)) add(x, y, x + 1, y);
      if (!at(x + 1, y)) add(x + 1, y, x + 1, y + 1);
      if (!at(x, y + 1)) add(x + 1, y + 1, x, y + 1);
      if (!at(x - 1, y)) add(x, y + 1, x, y);
    }
    const res = [];
    for (const [k0, list] of out) {
      while (list.length) {
        const [sx, sy] = k0.split(',').map(Number), pts = [[sx, sy]];
        let [cx, cy] = list.pop(), px = sx, py = sy, guard = 0;
        while (!(cx === sx && cy === sy) && guard++ < 100000) {
          pts.push([cx, cy]);
          const nx = out.get(cx + ',' + cy); if (!nx || !nx.length) break;
          let pick = 0;
          if (nx.length > 1) { // at a pinch point, take the right-hand turn so loops never cross
            const dx = cx - px, dy = cy - py;
            pick = nx.findIndex(([ax, ay]) => (ax - cx) === -dy && (ay - cy) === dx); if (pick < 0) pick = 0;
          }
          const [ax, ay] = nx.splice(pick, 1)[0]; px = cx; py = cy; cx = ax; cy = ay;
        }
        if (pts.length >= 4) res.push(pts);
      }
    }
    return res.map(p => smooth(simplify(p))).filter(p => Math.abs(area(p)) > 6);
  }
  const area = p => { let a = 0; for (let i = 0; i < p.length; i++) { const [x1, y1] = p[i], [x2, y2] = p[(i + 1) % p.length]; a += x1 * y2 - x2 * y1; } return a / 2; };
  // Douglas-Peucker on a closed loop: turns raster staircases into straight diagonals
  function simplify(p, tol = 0.9) {
    if (p.length < 8) return p;
    let far = 0, fd = -1; for (let i = 1; i < p.length; i++) { const d = (p[i][0] - p[0][0]) ** 2 + (p[i][1] - p[0][1]) ** 2; if (d > fd) { fd = d; far = i; } }
    const dp = (a) => {
      if (a.length < 3) return a;
      const [x1, y1] = a[0], [x2, y2] = a[a.length - 1], L = Math.hypot(x2 - x1, y2 - y1) || 1;
      let mi = 0, md = -1; for (let i = 1; i < a.length - 1; i++) { const d = Math.abs((x2 - x1) * (y1 - a[i][1]) - (x1 - a[i][0]) * (y2 - y1)) / L; if (d > md) { md = d; mi = i; } }
      if (md <= tol) return [a[0], a[a.length - 1]];
      const l = dp(a.slice(0, mi + 1)), r = dp(a.slice(mi)); return l.slice(0, -1).concat(r);
    };
    const A = dp(p.slice(0, far + 1)), B = dp(p.slice(far).concat([p[0]]));
    return A.slice(0, -1).concat(B.slice(0, -1));
  }
  // Chaikin corner cutting, twice: soft painted edges
  function smooth(p, it = 2) {
    for (let k = 0; k < it; k++) {
      const q = []; for (let i = 0; i < p.length; i++) { const [x1, y1] = p[i], [x2, y2] = p[(i + 1) % p.length]; q.push([x1 * 0.75 + x2 * 0.25, y1 * 0.75 + y2 * 0.25], [x1 * 0.25 + x2 * 0.75, y1 * 0.25 + y2 * 0.75]); }
      p = q;
    }
    return p;
  }
  return { decode, build, loops, area };
})();
if (typeof module !== 'undefined') module.exports = PhoneGeo;
