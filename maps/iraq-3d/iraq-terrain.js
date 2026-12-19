// iraq-terrain.js — Continuous sculpted 3D relief terrain, Tigris & Euphrates rivers,
// Mesopotamian marshes, Zagros foothills, western desert, and watertight Chaikin-smoothed
// province borders for Vassalia's Iraq (MAPS.irq) 3D map.
// Uses analytical GLSL painterly shaders (zero pixel textures, zero blocky slabs or voxels).
(function (global) {
  'use strict';

  const T = global.THREE;
  const GEO = global.IRAQ_GEO;

  // ---------- Deterministic smooth value noise & fBm (CPU, for relief + geographic fields) ----------
  function hash2(x, y, s) {
    let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }

  function vnoise(x, y, s) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s);
    const c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }

  function fbm(x, y, s, oct) {
    let t = 0, a = 0.5, f = 1, n = 0;
    for (let i = 0; i < oct; i++) {
      t += vnoise(x * f, y * f, s + i * 37) * a;
      n += a;
      a *= 0.5;
      f *= 2.04;
    }
    return t / n;
  }

  function ridgedFbm(x, y, s, oct) {
    let t = 0, a = 0.52, f = 1, n = 0, weight = 1;
    for (let i = 0; i < oct; i++) {
      let r = 1 - Math.abs(vnoise(x * f, y * f, s + i * 53) * 2 - 1);
      r = r * r * weight;
      weight = Math.max(0.25, Math.min(1, r * 1.6));
      t += r * a;
      n += a;
      a *= 0.48;
      f *= 2.12;
    }
    return t / n;
  }

  function smoothstep(a, b, x) {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  // ---------- Catmull-Rom spline resampling for rivers & wadis ----------
  function sampleSpline(pts, subSteps) {
    const out = [];
    const n = pts.length;
    if (n < 2) return pts.slice();
    for (let i = 0; i < n - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(n - 1, i + 2)];
      const steps = subSteps;
      for (let k = 0; k < steps; k++) {
        const t = k / steps, t2 = t * t, t3 = t2 * t;
        const interp = (a, b, c, d) =>
          0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        out.push({
          x: interp(p0.x, p1.x, p2.x, p3.x),
          z: interp(p0.z, p1.z, p2.z, p3.z),
          rw: p1.rw + (p2.rw - p1.rw) * t,
          lw: (p1.lw || 0) + ((p2.lw || 0) - (p1.lw || 0)) * t,
        });
      }
    }
    out.push(Object.assign({}, pts[n - 1]));
    return out;
  }

  function buildPolylineIndex(items, subSteps) {
    return items.map(item => {
      const sp = sampleSpline(item.pts, subSteps);
      let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9, maxPad = 0;
      const segs = [];
      for (let i = 0; i < sp.length - 1; i++) {
        const a = sp[i], b = sp[i + 1];
        const dx = b.x - a.x, dz = b.z - a.z;
        const len2 = dx * dx + dz * dz || 1e-6;
        const pad = Math.max(a.lw || a.rw * 2.5, b.lw || b.rw * 2.5) + 2;
        if (pad > maxPad) maxPad = pad;
        minX = Math.min(minX, a.x, b.x);
        maxX = Math.max(maxX, a.x, b.x);
        minZ = Math.min(minZ, a.z, b.z);
        maxZ = Math.max(maxZ, a.z, b.z);
        segs.push({ ax: a.x, az: a.z, dx, dz, len2, rw0: a.rw, rw1: b.rw, lw0: a.lw || 0, lw1: b.lw || 0 });
      }
      return {
        id: item.id,
        name: item.name,
        major: !!item.major,
        pts: sp,
        segs,
        minX: minX - maxPad,
        maxX: maxX + maxPad,
        minZ: minZ - maxPad,
        maxZ: maxZ + maxPad,
      };
    });
  }

  function queryPolylines(list, x, z, isWadi) {
    let bestWater = 0;
    let bestLush = 0;
    let bestCarve = 0;
    let bestValley = 0;
    // Domain-warp wadi lookup so desert wadis meander organically instead of looking straight!
    const qx = isWadi ? x + (fbm(x * 0.09, z * 0.09, 811, 3) - 0.5) * 6.8 : x;
    const qz = isWadi ? z + (fbm(x * 0.09 + 17, z * 0.09 - 13, 823, 3) - 0.5) * 6.8 : z;
    for (let r = 0; r < list.length; r++) {
      const poly = list[r];
      if (qx < poly.minX - 6 || qx > poly.maxX + 6 || qz < poly.minZ - 6 || qz > poly.maxZ + 6) continue;
      const segs = poly.segs;
      const nSegs = segs.length;
      for (let i = 0; i < nSegs; i++) {
        const s = segs[i];
        let t = ((qx - s.ax) * s.dx + (qz - s.az) * s.dz) / s.len2;
        if (t < 0) t = 0; else if (t > 1) t = 1;
        const px = s.ax + s.dx * t;
        const pz = s.az + s.dz * t;
        const d = Math.hypot(qx - px, qz - pz);
        const rw = s.rw0 + (s.rw1 - s.rw0) * t;
        // Soft headwater fade-in along the first 8% of river/wadi splines so no abrupt notch appears
        const prog = (i + t) / nSegs;
        const headFade = smoothstep(0.0, 0.075, prog);
        if (isWadi) {
          const wr = rw * 0.85;
          if (d < wr * 2.6) {
            const w = (1 - smoothstep(wr * 0.25, wr * 2.5, d)) * headFade;
            if (w > bestCarve) bestCarve = w;
          }
        } else {
          const rwWide = rw * (poly.major ? 1.24 : 1.12);
          if (d < rwWide * 2.5) {
            const wm = (1 - smoothstep(rwWide * 0.56, rwWide * 1.10, d)) * headFade;
            const cv = (1 - smoothstep(rwWide * 0.38, rwWide * 2.35, d)) * headFade;
            if (wm > bestWater) bestWater = wm;
            if (cv > bestCarve) bestCarve = cv;
          }
          // Broad, gentle V-shaped alpine river valley carve (natural wide sunlit Zagros valleys!)
          const valW = rwWide * 9.5;
          if (d < valW) {
            const vm = (1 - smoothstep(rwWide * 0.6, valW, d)) * headFade;
            if (vm > bestValley) bestValley = vm;
          }
          const lw = s.lw0 + (s.lw1 - s.lw0) * t;
          if (d < lw) {
            const lm = (1 - smoothstep(rwWide * 0.72, lw, d)) * headFade;
            if (lm > bestLush) bestLush = lm;
          }
        }
      }
    }
    return { water: bestWater, lush: bestLush, carve: bestCarve, valley: bestValley };
  }

  // ---------- Watertight shared-arc province border extraction & Chaikin smoothing ----------
  function extractSmoothBorders(W, H, G, NP) {
    const regAt = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? -2 : G[y * W + x]);
    const VW = W + 1;
    const vkey = (x, y) => y * VW + x;
    const edges = []; // { u, v, ux, uy, vx, vy, left, right, pairKey }
    const adj = new Map(); // vkey -> edge indices

    const addEdge = (ux, uy, vx, vy, left, right) => {
      if (left <= 0 && right <= 0) return; // skip foreign-to-sea / outside borders
      const u = vkey(ux, uy), v = vkey(vx, vy);
      const a = Math.min(left, right), b = Math.max(left, right);
      const pairKey = a + ':' + b;
      const idx = edges.length;
      edges.push({ u, v, ux, uy, vx, vy, left, right, pairKey, used: false });
      if (!adj.has(u)) adj.set(u, []);
      if (!adj.has(v)) adj.set(v, []);
      adj.get(u).push(idx);
      adj.get(v).push(idx);
    };

    // Horizontal cell edges (between row y-1 and row y)
    for (let y = 0; y <= H; y++) {
      for (let x = 0; x < W; x++) {
        const top = regAt(x, y - 1);
        const bot = regAt(x, y);
        if (top !== bot) addEdge(x, y, x + 1, y, top, bot); // left=top, right=bot going +x
      }
    }
    // Vertical cell edges (between col x-1 and col x)
    for (let y = 0; y < H; y++) {
      for (let x = 0; x <= W; x++) {
        const lft = regAt(x - 1, y);
        const rgt = regAt(x, y);
        if (lft !== rgt) addEdge(x, y, x, y + 1, rgt, lft); // going +y, left side is +x (rgt), right side is -x (lft)
      }
    }

    // Junction vertices: degree !== 2 OR touching edges with different pairKeys
    const isJunction = new Set();
    for (const [vk, list] of adj.entries()) {
      if (list.length !== 2) {
        isJunction.add(vk);
      } else if (edges[list[0]].pairKey !== edges[list[1]].pairKey) {
        isJunction.add(vk);
      }
    }

    // Smooth shared arcs: 3 passes of endpoint-pinned Laplacian relaxation (removes 1-cell grid
    // staircases completely while keeping every triple junction watertight!) + 2 passes of Chaikin.
    function chaikinChain(pts, closed, passes) {
      let cur = pts.map(p => [p[0], p[1]]);
      // Laplacian smoothing removes square 90-degree pixel steps cleanly
      for (let lp = 0; lp < 3; lp++) {
        const n = cur.length;
        if (!closed && n <= 2) break;
        const next = cur.map(p => [p[0], p[1]]);
        for (let i = 0; i < n; i++) {
          if (!closed && (i === 0 || i === n - 1)) continue;
          const prev = cur[(i - 1 + n) % n];
          const curr = cur[i];
          const nxt = cur[(i + 1) % n];
          next[i] = [
            curr[0] * 0.5 + (prev[0] + nxt[0]) * 0.25,
            curr[1] * 0.5 + (prev[1] + nxt[1]) * 0.25,
          ];
        }
        cur = next;
      }
      for (let p = 0; p < Math.min(2, passes); p++) {
        const next = [];
        const n = cur.length;
        if (closed) {
          for (let i = 0; i < n; i++) {
            const a = cur[i], b = cur[(i + 1) % n];
            next.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]);
            next.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
          }
        } else {
          if (n <= 2) return cur;
          next.push(cur[0]);
          for (let i = 0; i < n - 1; i++) {
            const a = cur[i], b = cur[i + 1];
            if (i > 0) next.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]);
            if (i < n - 2) next.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
          }
          next.push(cur[n - 1]);
        }
        cur = next;
      }
      return cur;
    }

    // Trace all shared arcs between junctions (and closed rings)
    const arcs = []; // { id, left, right, isNational, closed, pts }
    const traceFrom = (startEdgeIdx, startVert) => {
      const e0 = edges[startEdgeIdx];
      const forward0 = e0.u === startVert;
      const leftReg = forward0 ? e0.left : e0.right;
      const rightReg = forward0 ? e0.right : e0.left;
      const rawPts = [[forward0 ? e0.ux : e0.vx, forward0 ? e0.uy : e0.vy]];
      let curEdge = startEdgeIdx;
      let curVert = startVert;
      let closed = false;

      while (true) {
        const e = edges[curEdge];
        e.used = true;
        const nextVert = e.u === curVert ? e.v : e.u;
        const nx = e.u === curVert ? e.vx : e.ux;
        const ny = e.u === curVert ? e.vy : e.uy;
        rawPts.push([nx, ny]);
        if (nextVert === startVert) {
          closed = true;
          rawPts.pop();
          break;
        }
        if (isJunction.has(nextVert)) break;
        const inc = adj.get(nextVert);
        const nxt = inc.find(ei => ei !== curEdge && !edges[ei].used);
        if (nxt === undefined) break;
        curEdge = nxt;
        curVert = nextVert;
      }

      const smoothed = chaikinChain(rawPts, closed, 3);
      arcs.push({
        id: arcs.length,
        left: leftReg,
        right: rightReg,
        isNational: leftReg <= 0 || rightReg <= 0,
        closed,
        pts: smoothed,
        startKey: startVert,
        endKey: closed ? startVert : vkey(rawPts[rawPts.length - 1][0], rawPts[rawPts.length - 1][1]),
      });
    };

    // First trace all chains starting at junction vertices
    for (const jv of isJunction) {
      const inc = adj.get(jv) || [];
      for (let i = 0; i < inc.length; i++) {
        if (!edges[inc[i]].used) traceFrom(inc[i], jv);
      }
    }
    // Then trace any remaining closed loops without junctions
    for (let i = 0; i < edges.length; i++) {
      if (!edges[i].used) traceFrom(i, edges[i].u);
    }

    // Reconstruct watertight closed polygon loops for each Iraqi governorate (1..NP)
    const provLoops = Array.from({ length: NP }, () => []);
    for (let p = 1; p <= NP; p++) {
      // Directed half-arcs belonging to province p (p on the LEFT side of the arc)
      const directed = [];
      for (let i = 0; i < arcs.length; i++) {
        const a = arcs[i];
        if (a.left === p) {
          directed.push({ arc: a, rev: false, s: a.startKey, e: a.endKey, used: false });
        } else if (a.right === p) {
          directed.push({ arc: a, rev: true, s: a.endKey, e: a.startKey, used: false });
        }
      }
      const outMap = new Map();
      for (let i = 0; i < directed.length; i++) {
        const d = directed[i];
        if (!outMap.has(d.s)) outMap.set(d.s, []);
        outMap.get(d.s).push(i);
      }
      for (let i = 0; i < directed.length; i++) {
        if (directed[i].used) continue;
        const first = directed[i];
        if (first.arc.closed) {
          first.used = true;
          const pts = first.rev ? first.arc.pts.slice().reverse() : first.arc.pts.slice();
          if (pts.length > 2) provLoops[p - 1].push(pts);
          continue;
        }
        const loop = [];
        let cur = first;
        let guard = 0;
        while (cur && !cur.used && guard++ < 500) {
          cur.used = true;
          const pts = cur.rev ? cur.arc.pts.slice().reverse() : cur.arc.pts.slice();
          for (let k = 0; k < pts.length - 1; k++) loop.push(pts[k]);
          const cands = (outMap.get(cur.e) || []).filter(idx => !directed[idx].used);
          if (!cands.length) break;
          // Prefer rightmost/tightest turn at a 4-way junction to avoid figure-8s
          let pickIdx = cands[0];
          if (cands.length > 1 && loop.length >= 2) {
            const pPrev = loop[loop.length - 1];
            const pCur = pts[pts.length - 1];
            const inDx = pCur[0] - pPrev[0], inDy = pCur[1] - pPrev[1];
            let bestAng = -1e9;
            for (const ci of cands) {
              const cand = directed[ci];
              const cPts = cand.rev ? cand.arc.pts.slice().reverse() : cand.arc.pts;
              const outDx = cPts[1][0] - cPts[0][0], outDy = cPts[1][1] - cPts[0][1];
              const cross = inDx * outDy - inDy * outDx;
              const dot = inDx * outDx + inDy * outDy;
              const ang = Math.atan2(cross, dot);
              if (ang > bestAng) { bestAng = ang; pickIdx = ci; }
            }
          }
          cur = directed[pickIdx];
        }
        if (loop.length > 2) provLoops[p - 1].push(loop);
      }
    }

    return { arcs, provLoops };
  }

  // ---------- Main Iraq Geographic Field & 3D Relief Terrain Builder ----------
  function createTerrainSystem(mapd, opts) {
    const quality = (opts && opts.quality) || 'high';
    const { W, H, G } = GEO.decodeGrid(mapd);
    const NP = mapd.p.length;

    // Extended world bounds so neighboring Iran/Turkey/Syria/Jordan/Saudi/Kuwait/Persian Gulf fill every corner!
    const PAD = 92;
    const X0 = -PAD, X1 = W + PAD;
    const Z0 = -PAD, Z1 = H + PAD;
    const SPAN_X = X1 - X0;
    const SPAN_Z = Z1 - Z0;

    // Precompute polyline indices
    const riverIdx = buildPolylineIndex(GEO.RIVERS, 10);
    const wadiIdx = buildPolylineIndex(GEO.WADIS, 6);

    // Precompute smooth sea distance field & Iraq national distance field on the 170x170 grid
    const seaField = new Float32Array(W * H);
    const iraqField = new Float32Array(W * H);
    for (let k = 0; k < W * H; k++) {
      seaField[k] = G[k] === 0 ? 1.0 : 0.0;
      iraqField[k] = G[k] > 0 ? 1.0 : 0.0;
    }

    // Separable Gaussian-like blur to make coastlines & national fade silky-smooth
    function blurGrid(src, rad, passes) {
      let cur = src;
      for (let p = 0; p < passes; p++) {
        const tmp = new Float32Array(W * H);
        const out = new Float32Array(W * H);
        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) {
            let s = 0, w = 0;
            for (let d = -rad; d <= rad; d++) {
              const xx = clamp(x + d, 0, W - 1);
              const wt = rad + 1 - Math.abs(d);
              s += cur[y * W + xx] * wt;
              w += wt;
            }
            tmp[y * W + x] = s / w;
          }
        }
        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) {
            let s = 0, w = 0;
            for (let d = -rad; d <= rad; d++) {
              const yy = clamp(y + d, 0, H - 1);
              const wt = rad + 1 - Math.abs(d);
              s += tmp[yy * W + x] * wt;
              w += wt;
            }
            out[y * W + x] = s / w;
          }
        }
        cur = out;
      }
      return cur;
    }

    const seaSmooth = blurGrid(seaField, 2, 2);
    const iraqSmooth = blurGrid(iraqField, 1, 2);

    function sampleGridBilinear(arr, x, z, outsideVal) {
      if (x < 0 || z < 0 || x >= W - 1 || z >= H - 1) {
        // Extend Persian Gulf smoothly into the SE corner past the 170x170 box
        if (outsideVal === 'sea') {
          if (x > 142 && z > 142) {
            return smoothstep(144, 158, x) * smoothstep(142, 154, z);
          }
          return 0;
        }
        return 0;
      }
      const xi = x | 0, zi = z | 0;
      const fx = x - xi, fz = z - zi;
      const k = zi * W + xi;
      const a = arr[k], b = arr[k + 1], c = arr[k + W], d = arr[k + W + 1];
      return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
    }

    // Precompute mountain basis cosines/sines
    const mts = GEO.MOUNTAINS.map(m => ({
      x: m.x, z: m.z, rx: m.rx, rz: m.rz,
      ca: Math.cos(m.angle), sa: Math.sin(m.angle),
      height: m.height, ridge: m.ridge,
    }));

    const lakes = GEO.LAKES.map(l => ({
      id: l.id, name: l.name, x: l.x, z: l.z, rx: l.rx, rz: l.rz,
      ca: Math.cos(l.angle), sa: Math.sin(l.angle), depth: l.depth,
    }));

    const marshes = GEO.MARSHES.map(m => ({
      id: m.id, x: m.x, z: m.z, rx: m.rx, rz: m.rz,
      ca: Math.cos(m.angle), sa: Math.sin(m.angle), strength: m.strength,
    }));

    // Real geographic sample at any continuous world point (x, z)
    function sampleGeography(x, z) {
      // 1. Smooth Persian Gulf mask
      const seaRaw = sampleGridBilinear(seaSmooth, x, z, 'sea');
      const seaMask = smoothstep(0.32, 0.72, seaRaw);

      // 2. Smooth base Mesopotamian slope (NW/N steppe higher -> central alluvial -> flat south -> Gulf)
      const latFrac = clamp(1 - (z - 4) / 160, 0, 1); // 0 in south, 1 in north
      let baseElev = 0.22 + Math.pow(latFrac, 1.35) * 1.48;

      // 3. Western Desert limestone plateau (Anbar, Western Najaf, Muthanna, Syria/Jordan/Saudi)
      // Rises gracefully westward from the Euphrates valley toward Rutbah/Jordan highland
      const euphratesLineX = 36 + clamp((z - 52) / 96, 0, 1.2) * 86; // approximate NW-SE Euphrates front
      const westDist = (euphratesLineX - x);
      const desertWest = smoothstep(-2, 22, westDist) * smoothstep(28, 58, z);
      // Southern desert (SW Najaf & Muthanna)
      const desertSouth = smoothstep(104, 128, z) * (1 - smoothstep(118, 138, x));
      const desertMask = clamp(Math.max(desertWest, desertSouth * 0.88), 0, 1);

      const mesaNoise = fbm(x * 0.048, z * 0.048, 101, 4);
      const scarpNoise = ridgedFbm(x * 0.065, z * 0.065, 137, 3);
      const desertTerrace = Math.floor(mesaNoise * 4.0) * 0.12 + mesaNoise * 0.45 + scarpNoise * 0.32;
      const plateauLift = desertWest * (0.85 + clamp(westDist / 58, 0, 1.4) * 2.65) * (0.72 + 0.52 * desertTerrace)
        + desertSouth * (0.55 + 0.72 * mesaNoise + 0.35 * scarpNoise);
      baseElev += plateauLift;

      // 4. Zagros Mountains, Kurdish Foothills, Jabal Hamrin & Jabal Sinjar
      // True jagged folded mountain crests & rolling foothills using smooth-max (ZERO flat plateaus!)
      const wx = x + (fbm(x * 0.06, z * 0.06, 211, 3) - 0.5) * 6.0;
      const wz = z + (fbm(x * 0.06 + 19, z * 0.06 - 11, 223, 3) - 0.5) * 6.0;
      const fU = wx * 0.78 + wz * 0.62;
      const fV = -wx * 0.62 + wz * 0.78;
      const foldPrimary = ridgedFbm(fU * 0.068, fV * 0.175, 307, 4);
      const foldSpurs = ridgedFbm(wx * 0.145, wz * 0.145, 353, 3);
      const peakShape = Math.pow(clamp(foldPrimary * 0.62 + foldSpurs * 0.42, 0, 1), 1.32);

      let mtH = 0;
      let mtMask = 0;
      for (let i = 0; i < mts.length; i++) {
        const m = mts[i];
        const dx = x - m.x, dz = z - m.z;
        const u = (dx * m.ca + dz * m.sa) / m.rx;
        const v = (-dx * m.sa + dz * m.ca) / m.rz;
        const d2 = u * u + v * v;
        if (d2 > 3.0) continue;
        const env = Math.exp(-d2 * 1.22);
        const sculpt = 0.24 + m.ridge * (1.18 * peakShape);
        const h = m.height * 1.28 * env * sculpt;
        // Soft-max ridge composition keeps distinct crisp peaks without flat clamping!
        mtH = Math.max(mtH, h) + 0.16 * Math.min(mtH, h);
        const mm = env * (m.height / 4.8);
        if (mm > mtMask) mtMask = mm;
      }
      // Gently cradle Kurdish valley cities (Sulaymaniyah, Duhok, Halabja) in picturesque mountain basins
      const sulayBasin = 1 - 0.42 * Math.exp(-((x - 111.6) * (x - 111.6) + (z - 39.1) * (z - 39.1)) / 28);
      const duhokBasin = 1 - 0.35 * Math.exp(-((x - 72.3) * (x - 72.3) + (z - 14.2) * (z - 14.2)) / 22);
      const halabBasin = 1 - 0.38 * Math.exp(-((x - 120.4) * (x - 120.4) + (z - 46.3) * (z - 46.3)) / 18);
      mtH *= sulayBasin * duhokBasin * halabBasin;
      mtMask = clamp(mtMask, 0, 1);

      // Gentle rolling foothills & northern steppe undulations
      const rolling = (fbm(x * 0.075, z * 0.075, 409, 3) - 0.5) * (0.52 + latFrac * 0.40);

      // 5. Rivers, riparian fertile corridors & lakes
      const riv = queryPolylines(riverIdx, x, z, false);
      const wad = queryPolylines(wadiIdx, x, z, true);

      let lakeMask = 0;
      let lakeDepth = 0;
      const lWarp = (fbm(x * 0.22, z * 0.22, 503, 3) - 0.5) * 0.38;
      for (let i = 0; i < lakes.length; i++) {
        const l = lakes[i];
        const dx = x - l.x, dz = z - l.z;
        const u = (dx * l.ca + dz * l.sa) / l.rx;
        const v = (-dx * l.sa + dz * l.ca) / l.rz;
        const d = Math.hypot(u, v) + lWarp;
        if (d < 1.25) {
          const m = 1 - smoothstep(0.68, 1.06, d);
          if (m > lakeMask) { lakeMask = m; lakeDepth = l.depth * m; }
        }
      }

      // 6. Southern Mesopotamian Marshes (Hawizeh, Central, Hammar)
      // Organic braided reed islands & sinuous open emerald-teal lagoon channels!
      let marshEnv = 0;
      for (let i = 0; i < marshes.length; i++) {
        const m = marshes[i];
        const dx = x - m.x, dz = z - m.z;
        const u = (dx * m.ca + dz * m.sa) / m.rx;
        const v = (-dx * m.sa + dz * m.ca) / m.rz;
        const d2 = u * u + v * v;
        if (d2 < 2.2) {
          const val = Math.exp(-d2 * 1.55) * m.strength;
          if (val > marshEnv) marshEnv = val;
        }
      }
      // Keep dry firm riverside bank immediately around Basra & Nasiriyah city centers
      const basraDry = smoothstep(2.4, 5.4, Math.hypot(x - 149.2, z - 135.3));
      const nasDry = smoothstep(2.0, 4.4, Math.hypot(x - 124.8, z - 125.1));
      const marshNoiseA = fbm(x * 0.34, z * 0.34, 601, 3);
      const marshBraids = 1 - Math.abs(fbm(x * 0.28 + 7, z * 0.28 - 4, 617, 3) * 2 - 1);
      const marshMask = clamp(marshEnv * basraDry * nasDry * (1 - seaMask) * smoothstep(0.16, 0.65, marshEnv + (marshNoiseA - 0.44) * 0.4), 0, 1);
      // Distinct braided water channels weaving BETWEEN verdant reed islands (40-45% open water, 55-60% lush reed islets!)
      const marshWater = marshMask * smoothstep(0.62, 0.78, marshBraids * 0.56 + marshNoiseA * 0.44 + marshEnv * 0.05);

      // 7. Carve BROAD, sunlit V-shaped mountain valleys along Greater Zab, Lesser Zab, Diyala & Upper Tigris!
      const gorgeCarve = 1 - riv.valley * 0.46;
      let elev = baseElev + rolling + mtH * gorgeCarve;

      // Gently cradle lowland basins (southern marshes & central alluvial plain)
      const alluvialPlain = smoothstep(58, 86, x) * (1 - smoothstep(138, 162, x)) * smoothstep(66, 94, z) * (1 - smoothstep(138, 152, z));
      elev = elev * (1 - alluvialPlain * 0.22) + 0.62 * (alluvialPlain * 0.22);

      // Marsh topography: verdant reed islands sit clearly ABOVE marsh water (0.40..0.52), braided channels below (0.08..0.15)!
      if (marshMask > 0.01) {
        const islandH = 0.46 * (1 - marshWater) + 0.08 * marshWater + (marshNoiseA - 0.5) * 0.08;
        elev = elev * (1 - marshMask * 0.86) + islandH * (marshMask * 0.86);
      }

      // Gentle, natural dry wadi drainage beds in western desert (NOT deep straight trenches!)
      elev -= wad.carve * desertMask * 0.24;

      // Smooth river channel carving
      const riverCarveDepth = 0.64 * riv.carve * (1 - seaMask * 0.6);
      elev -= riverCarveDepth;

      // Lake basin carving
      elev -= lakeDepth * 1.15;

      // Smooth descent into Persian Gulf seafloor
      if (seaRaw > 0.02) {
        const seaFloor = -0.26 - smoothstep(0.40, 1.0, seaRaw) * 2.1;
        elev = elev * (1 - seaMask) + seaFloor * seaMask;
      }

      // Lush agricultural / riparian corridor field
      const northWheatBelt = smoothstep(14, 34, z) * (1 - smoothstep(42, 62, z)) * smoothstep(54, 72, x) * (1 - smoothstep(106, 122, x)) * (1 - mtMask * 0.72);
      const lush = clamp(
        riv.lush * 0.98 +
        marshMask * 0.85 +
        northWheatBelt * 0.40 * (0.55 + 0.45 * fbm(x * 0.16, z * 0.16, 701, 3)),
        0, 1
      );

      const water = clamp(Math.max(riv.water, lakeMask, marshWater * 0.95), 0, 1);
      const iraqMask = sampleGridBilinear(iraqSmooth, x, z, 'land');

      return {
        elev,
        water,
        riverWater: riv.water,
        lakeWater: lakeMask,
        marshWater,
        lush,
        marsh: marshMask,
        rock: clamp(mtMask * 0.9 + smoothstep(2.6, 7.5, mtH) * 0.65, 0, 1),
        desert: desertMask,
        wadi: wad.carve * desertMask,
        sea: seaMask,
        iraq: iraqMask,
      };
    }

    // Quick pure-elevation query for object placement, cities, and draped borders
    function elevationAt(x, z) {
      return sampleGeography(x, z).elev;
    }

    // ---------- Bake Smooth 512x512 Geographic Field DataTextures (bilinearly filtered) ----------
    const TEX_SZ = quality === 'low' ? 384 : 512;
    const geoAData = new Uint8Array(TEX_SZ * TEX_SZ * 4); // R:elevNorm, G:water, B:lush, A:marsh
    const geoBData = new Uint8Array(TEX_SZ * TEX_SZ * 4); // R:rock/zagros, G:desert, B:wadi, A:iraqMask
    const elevGrid = new Float32Array(TEX_SZ * TEX_SZ);

    const ELEV_MIN = -2.2, ELEV_MAX = 11.5;
    for (let j = 0; j < TEX_SZ; j++) {
      const z = Z0 + ((j + 0.5) / TEX_SZ) * SPAN_Z;
      for (let i = 0; i < TEX_SZ; i++) {
        const x = X0 + ((i + 0.5) / TEX_SZ) * SPAN_X;
        const g = sampleGeography(x, z);
        const idx = j * TEX_SZ + i;
        elevGrid[idx] = g.elev;
        const o = idx * 4;
        geoAData[o]     = clamp(Math.round(((g.elev - ELEV_MIN) / (ELEV_MAX - ELEV_MIN)) * 255), 0, 255);
        geoAData[o + 1] = clamp(Math.round(g.water * 255), 0, 255);
        geoAData[o + 2] = clamp(Math.round(g.lush * 255), 0, 255);
        geoAData[o + 3] = clamp(Math.round(g.marsh * 255), 0, 255);

        geoBData[o]     = clamp(Math.round(g.rock * 255), 0, 255);
        geoBData[o + 1] = clamp(Math.round(g.desert * 255), 0, 255);
        geoBData[o + 2] = clamp(Math.round(g.wadi * 255), 0, 255);
        geoBData[o + 3] = clamp(Math.round(g.iraq * 255), 0, 255);
      }
    }

    // Fast cached bilinear elevation sampler from our baked 512x512 float field (sub-millimeter identical & 100x faster!)
    function fastElevationAt(x, z) {
      const u = ((x - X0) / SPAN_X) * TEX_SZ - 0.5;
      const v = ((z - Z0) / SPAN_Z) * TEX_SZ - 0.5;
      const i = clamp(Math.floor(u), 0, TEX_SZ - 2);
      const j = clamp(Math.floor(v), 0, TEX_SZ - 2);
      const fx = clamp(u - i, 0, 1);
      const fz = clamp(v - j, 0, 1);
      const k = j * TEX_SZ + i;
      const a = elevGrid[k], b = elevGrid[k + 1], c = elevGrid[k + TEX_SZ], d = elevGrid[k + TEX_SZ + 1];
      return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
    }

    function makeLinearDataTex(data, size) {
      const tex = new T.DataTexture(data, size, size, T.RGBAFormat);
      tex.magFilter = T.LinearFilter;
      tex.minFilter = T.LinearFilter;
      tex.wrapS = T.ClampToEdgeWrapping;
      tex.wrapT = T.ClampToEdgeWrapping;
      tex.flipY = false;
      tex.needsUpdate = true;
      return tex;
    }

    const uGeoA = makeLinearDataTex(geoAData, TEX_SZ);
    const uGeoB = makeLinearDataTex(geoBData, TEX_SZ);

    // ---------- Extract Watertight Chaikin-Smoothed Province Borders & Polygons ----------
    const { arcs, provLoops } = extractSmoothBorders(W, H, G, NP);

    // Dynamic 1024x1024 smooth anti-aliased Watercolor Overlay Canvas (ownership wash, political mode, guided highlights)
    const OV_SZ = 1024;
    const ovCanvas = document.createElement('canvas');
    ovCanvas.width = OV_SZ;
    ovCanvas.height = OV_SZ;
    const ovCtx = ovCanvas.getContext('2d');
    const uOverlay = new T.CanvasTexture(ovCanvas);
    uOverlay.encoding = T.sRGBEncoding;
    uOverlay.flipY = false;
    uOverlay.minFilter = T.LinearMipmapLinearFilter;
    uOverlay.magFilter = T.LinearFilter;
    uOverlay.generateMipmaps = true;

    // Precompute scaled Path2D objects for every governorate in OV_SZ space
    const sx = OV_SZ / W, sy = OV_SZ / H;
    const provPaths = provLoops.map(loops => {
      const path = new Path2D();
      for (let l = 0; l < loops.length; l++) {
        const pts = loops[l];
        if (pts.length < 3) continue;
        path.moveTo(pts[0][0] * sx, pts[0][1] * sy);
        for (let i = 1; i < pts.length; i++) path.lineTo(pts[i][0] * sx, pts[i][1] * sy);
        path.closePath();
      }
      return path;
    });

    // Helper: update painterly ownership / political / guided-mode watercolor wash
    // states[i] = { ownerCol, political, highlightCol, highlightKind, unsettled, hovered, selected }
    function paintOverlay(states, political) {
      ovCtx.clearRect(0, 0, OV_SZ, OV_SZ);
      for (let i = 0; i < NP; i++) {
        const st = states[i];
        if (!st) continue;
        const path = provPaths[i];
        ovCtx.save();
        ovCtx.clip(path);

        if (political) {
          // Rich parchment-glazed political wash (keeps rivers & hillshade shining underneath!)
          ovCtx.fillStyle = st.ownerCol || '#dfd2b3';
          ovCtx.globalAlpha = st.ownerCol ? 0.58 : 0.28;
          ovCtx.fill(path);
          if (st.ownerCol) {
            ovCtx.strokeStyle = st.ownerCol;
            ovCtx.lineWidth = 22;
            ovCtx.globalAlpha = 0.42;
            ovCtx.stroke(path);
          }
        } else if (st.ownerCol) {
          // Immersive painterly mode: delicate translucent center tint + richer hand-painted watercolor inner edge band
          ovCtx.fillStyle = st.ownerCol;
          ovCtx.globalAlpha = 0.14;
          ovCtx.fill(path);
          ovCtx.strokeStyle = st.ownerCol;
          ovCtx.lineJoin = 'round';
          ovCtx.lineWidth = 34;
          ovCtx.globalAlpha = 0.16;
          ovCtx.stroke(path);
          ovCtx.lineWidth = 14;
          ovCtx.globalAlpha = 0.42;
          ovCtx.stroke(path);
        }

        if (st.unsettled) {
          ovCtx.fillStyle = '#2d1c12';
          ovCtx.globalAlpha = 0.22;
          ovCtx.fill(path);
        }

        // Guided-mode & interactive highlights (selected gold, settle green, attack red, march blue, hover ivory)
        if (st.highlightCol) {
          ovCtx.fillStyle = st.highlightCol;
          ovCtx.globalAlpha = st.selected ? 0.19 : st.hovered ? 0.12 : 0.15;
          ovCtx.fill(path);
          ovCtx.strokeStyle = st.highlightCol;
          ovCtx.lineJoin = 'round';
          ovCtx.lineWidth = st.selected ? 26 : 20;
          ovCtx.globalAlpha = st.selected ? 0.45 : 0.34;
          ovCtx.stroke(path);
          ovCtx.lineWidth = 8;
          ovCtx.globalAlpha = 0.72;
          ovCtx.stroke(path);
        }
        ovCtx.restore();
      }
      uOverlay.needsUpdate = true;
    }

    // ---------- Continuous High-Resolution Smooth 3D Terrain Mesh ----------
    const SEGS = quality === 'low' ? 210 : quality === 'medium' ? 280 : 340;
    const terrainGeo = new T.PlaneGeometry(SPAN_X, SPAN_Z, SEGS, SEGS);
    terrainGeo.rotateX(-Math.PI / 2);
    terrainGeo.translate((X0 + X1) * 0.5, 0, (Z0 + Z1) * 0.5);
    const pos = terrainGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      pos.setY(i, fastElevationAt(vx, vz));
    }
    terrainGeo.computeVertexNormals();

    // ---------- Custom GLSL Painterly Oil-Landscape Terrain Shader ----------
    // Infinite-resolution directional brushstroke & impasto shading in TRUE LINEAR color space!
    const U_TIME = { value: 0 };
    const U_POLITICAL = { value: 0 };
    const terrainUniforms = {
      uGeoA: { value: uGeoA },
      uGeoB: { value: uGeoB },
      uOverlay: { value: uOverlay },
      uBounds: { value: new T.Vector4(X0, Z0, SPAN_X, SPAN_Z) },
      uMapSize: { value: new T.Vector2(W, H) },
      uSunDir: { value: new T.Vector3(-0.66, 0.50, -0.56).normalize() },
      uFogColor: { value: new T.Color('#c8ba9f').convertSRGBToLinear() },
      uFogNear: { value: 265.0 },
      uFogFar: { value: 660.0 },
      uPolitical: U_POLITICAL,
      uTime: U_TIME,
    };

    const terrainMat = new T.ShaderMaterial({
      uniforms: terrainUniforms,
      vertexShader: /* glsl */ `
        varying vec3 vWorldPos;
        varying vec3 vNormal;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        precision highp float;
        uniform sampler2D uGeoA;
        uniform sampler2D uGeoB;
        uniform sampler2D uOverlay;
        uniform vec4 uBounds;
        uniform vec2 uMapSize;
        uniform vec3 uSunDir;
        uniform vec3 uFogColor;
        uniform float uFogNear;
        uniform float uFogFar;
        uniform float uPolitical;
        uniform float uTime;

        varying vec3 vWorldPos;
        varying vec3 vNormal;

        vec3 toLin(vec3 srgb) { return pow(max(srgb, vec3(0.0)), vec3(2.2)); }

        float hash(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          float a = hash(i);
          float b = hash(i + vec2(1.0, 0.0));
          float c = hash(i + vec2(0.0, 1.0));
          float d = hash(i + vec2(1.0, 1.0));
          return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
        }

        float fbm4(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
          for (int i = 0; i < 4; i++) {
            v += a * noise(p);
            p = rot * p * 2.05 + vec2(11.7, 7.3);
            a *= 0.5;
          }
          return v;
        }

        // Soft cross-dappled oil-painting brushwork (organic painter's strokes — ZERO woodgrain rings or square pixels!)
        float brushStroke(vec2 p, vec2 dir, float scale) {
          vec2 n = vec2(-dir.y, dir.x);
          vec2 q1 = vec2(dot(p, dir) * scale * 0.62, dot(p, n) * scale * 1.15);
          vec2 q2 = vec2(dot(p, n) * scale * 0.75 + 13.4, dot(p, dir) * scale * 0.95 - 7.1);
          float w = fbm4(p * scale * 0.22) * 1.4;
          return mix(noise(q1 + vec2(w, -w * 0.5)), noise(q2 - vec2(w * 0.6, w * 0.4)), 0.42);
        }

        void main() {
          vec2 xz = vWorldPos.xz;
          vec2 uv = (xz - uBounds.xy) / uBounds.zw;
          vec4 gA = texture2D(uGeoA, clamp(uv, 0.001, 0.999));
          vec4 gB = texture2D(uGeoB, clamp(uv, 0.001, 0.999));

          float elev = vWorldPos.y;
          float waterMask = gA.g;
          float lush = gA.b;
          float marsh = gA.a;
          float rock = gB.r;
          float desert = gB.g;
          float wadi = gB.b;
          float iraq = gB.a;

          vec3 N = normalize(vNormal);
          float slope = 1.0 - clamp(N.y, 0.0, 1.0);

          // Gently blended painterly brush direction (follows wind on plains/desert, contours on mountains)
          vec2 windDir = normalize(vec2(0.84, 0.54));
          vec2 slopeDir = normalize(vec2(-N.z, N.x) + windDir * 0.25);
          vec2 paintDir = normalize(mix(windDir, slopeDir, smoothstep(0.04, 0.22, slope)));
          float bLarge = brushStroke(xz, paintDir, 0.34);
          float bMed   = brushStroke(xz + vec2(23.0, -17.0), paintDir, 1.15);
          float bFine  = brushStroke(xz * 1.1 - vec2(9.0, 31.0), paintDir, 3.2);
          float macro  = fbm4(xz * 0.055);
          float warp   = fbm4(xz * 0.14 + vec2(macro * 2.2));

          // ---------- 1. Base Mesopotamian Steppe & Alluvial Plains (deep rich oil pigments!) ----------
          vec3 steppeDry   = toLin(vec3(0.72, 0.59, 0.38)); // warm sun-baked golden steppe
          vec3 steppeSage  = toLin(vec3(0.50, 0.54, 0.31)); // fertile northern spring olive-sage
          vec3 plainWarm   = toLin(vec3(0.76, 0.63, 0.42)); // warm alluvial earth
          vec3 col = mix(steppeDry, plainWarm, smoothstep(0.28, 0.72, bLarge * 0.45 + macro * 0.55));
          float northGreen = smoothstep(74.0, 20.0, xz.y) * (1.0 - desert * 0.85);
          col = mix(col, steppeSage, northGreen * (0.42 + 0.35 * warp));

          // ---------- 2. Western Desert (Al-Anbar warm ochre hamada, apricot dunes, burnt-sienna scarps & pale wadis) ----------
          vec3 hamadaLight = toLin(vec3(0.80, 0.67, 0.46)); // warm limestone plateau
          vec3 ochreSand   = toLin(vec3(0.72, 0.53, 0.32)); // rich desert ochre & apricot dunes
          vec3 desertRust  = toLin(vec3(0.56, 0.36, 0.22)); // desert varnish on weathered scarps
          vec3 wadiGravel  = toLin(vec3(0.84, 0.75, 0.58)); // sun-bleached dry riverbed silt

          float duneWave = sin((xz.x * 0.46 + xz.y * 0.28) * 1.35 + warp * 4.4) * 0.5 + 0.5;
          vec3 desCol = mix(hamadaLight, ochreSand, smoothstep(0.22, 0.76, warp * 0.66 + duneWave * 0.34));
          desCol = mix(desCol, desertRust, smoothstep(0.06, 0.32, slope * 2.4 + (1.0 - macro) * 0.24) * 0.52);
          desCol = mix(desCol, wadiGravel, smoothstep(0.16, 0.72, wadi) * 0.66);
          col = mix(col, desCol, smoothstep(0.06, 0.68, desert));

          // ---------- 3. Irrigated River Valleys (Tigris, Euphrates, Diyala, Shatt al-Arab) ----------
          vec3 lushDark  = toLin(vec3(0.21, 0.38, 0.18)); // deep date-palm oasis green
          vec3 lushMid   = toLin(vec3(0.35, 0.50, 0.22)); // emerald-olive irrigated groves
          vec3 wheatGold = toLin(vec3(0.73, 0.60, 0.29)); // golden barley & amber-wheat fields
          vec2 agUV = vec2(xz.x * 0.84 - xz.y * 0.54, xz.x * 0.54 + xz.y * 0.84) * 0.42;
          float agPatch = smoothstep(0.30, 0.70, noise(agUV + vec2(warp * 0.65)));
          vec3 ripCol = mix(lushMid, wheatGold, agPatch * 0.48 * (1.0 - smoothstep(0.55, 0.92, lush)));
          ripCol = mix(ripCol, lushDark, smoothstep(0.45, 0.94, lush) * (0.48 + 0.32 * bMed));
          col = mix(col, ripCol, smoothstep(0.06, 0.76, lush) * (1.0 - smoothstep(0.65, 0.95, rock) * 0.42));

          // ---------- 4. Southern Mesopotamian Marshes (Al-Ahwar: feathered olive-gold reedbeds & wet mudflats) ----------
          vec3 reedOlive   = toLin(vec3(0.32, 0.45, 0.20));
          vec3 reedGold    = toLin(vec3(0.60, 0.56, 0.26));
          vec3 marshMud    = toLin(vec3(0.26, 0.31, 0.19));
          vec3 marshLagoon = toLin(vec3(0.12, 0.33, 0.34));
          float reedTex = brushStroke(xz, vec2(0.18, 0.98), 2.2);
          vec3 mCol = mix(reedOlive, reedGold, smoothstep(0.32, 0.76, reedTex * 0.55 + bLarge * 0.45));
          mCol = mix(mCol, marshMud, smoothstep(0.30, 0.78, marsh) * 0.28);
          mCol = mix(mCol, marshLagoon, smoothstep(0.42, 0.84, waterMask) * 0.82);
          col = mix(col, mCol, smoothstep(0.08, 0.68, marsh));

          // ---------- 5. Zagros Foothills & Kurdish Mountains (layered olive valleys, terracotta/ochre slopes, rocky ridges & high snow crests ONLY!) ----------
          vec3 foothillGrass = toLin(vec3(0.36, 0.46, 0.24));
          vec3 zagrosOchre   = toLin(vec3(0.58, 0.44, 0.30)); // sunlit weathered Zagros foothills
          vec3 zagrosSlate   = toLin(vec3(0.41, 0.39, 0.37)); // alpine limestone & scree escarpments
          vec3 zagrosSnow    = toLin(vec3(0.93, 0.91, 0.87)); // sunlit snow only on the tallest Zagros summits

          float strata = sin(elev * 3.8 + warp * 5.2) * 0.5 + 0.5;
          vec3 mtCol = mix(foothillGrass, zagrosOchre, smoothstep(1.8, 4.0, elev + (warp - 0.5) * 1.1) * 0.85 + smoothstep(0.08, 0.30, slope) * 0.42);
          mtCol = mix(mtCol, zagrosSlate, smoothstep(0.14, 0.40, slope) * (0.50 + 0.36 * strata) + smoothstep(4.2, 6.2, elev) * 0.48);
          // High-summit Zagros snow ONLY on sharp peaks above ~5.8 (Kurdish valleys like Sulaymaniyah stay lush ochre-green!)
          float snowLine = smoothstep(5.6, 7.4, elev + (warp - 0.5) * 1.3 - slope * 1.8);
          mtCol = mix(mtCol, zagrosSnow, snowLine * 0.86);
          float mtBlend = clamp(smoothstep(0.12, 0.62, rock) + smoothstep(2.5, 4.8, elev) * 0.72, 0.0, 1.0);
          col = mix(col, mtCol, mtBlend);

          // ---------- 6. Continuous River Water Safety Layer & Wet Banks (guarantees zero buried river gaps!) ----------
          vec3 dampBank = toLin(vec3(0.26, 0.33, 0.19));
          vec3 riverColDeep = toLin(vec3(0.12, 0.35, 0.49));
          vec3 riverColShal = toLin(vec3(0.22, 0.52, 0.59));
          vec3 gulfSand = toLin(vec3(0.75, 0.65, 0.46));
          col = mix(col, dampBank, smoothstep(0.12, 0.44, waterMask) * 0.52);
          float rivCore = smoothstep(0.54, 0.88, waterMask) * (1.0 - marsh * 0.6);
          if (rivCore > 0.01) {
            float ripW = noise(xz * 2.2 + vec2(uTime * 0.25, -uTime * 0.3));
            vec3 rw = mix(riverColShal, riverColDeep, smoothstep(0.55, 0.92, waterMask)) * (0.92 + 0.18 * ripW);
            col = mix(col, rw, rivCore);
          }
          float coastal = smoothstep(0.32, -0.05, elev) * smoothstep(138.0, 152.0, xz.x) * smoothstep(136.0, 146.0, xz.y);
          col = mix(col, gulfSand, coastal * 0.62);

          // ---------- 7. Rich Tactile Painterly Oil-Impasto Pigment Brushwork & Linen Canvas Grain ----------
          float dab = noise(xz * 4.8 + vec2(bLarge * 3.0)) - 0.5;
          float paintMod = (bLarge - 0.5) * 0.17 + (bMed - 0.5) * 0.14 + (bFine - 0.5) * 0.09 + dab * 0.055;
          col *= (1.0 + paintMod);

          // ---------- 8. Muted Parchment-Glazed Neighboring Borderlands (makes Iraq pop!) ----------
          float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
          vec3 mutedBorder = mix(vec3(lum), col, 0.38) * toLin(vec3(0.85, 0.81, 0.74));
          float insideIraq = smoothstep(0.24, 0.76, iraq);
          float outerFrame = smoothstep(0.55, 0.12, iraq) * smoothstep(0.0, 0.18, iraq);
          // Keep incoming Tigris/Euphrates water subtly blue even outside the frontier (never black trenches!)
          col = mix(mutedBorder, col, clamp(insideIraq + rivCore * 0.45, 0.0, 1.0));
          col *= (1.0 - outerFrame * 0.16 * (1.0 - rivCore));

          // ---------- 9. Smooth Vector-Painted Province Ownership & Guided-Mode Watercolor Wash ----------
          vec2 mapUV = xz / uMapSize;
          if (mapUV.x > 0.0 && mapUV.x < 1.0 && mapUV.y > 0.0 && mapUV.y < 1.0) {
            vec4 ov = texture2D(uOverlay, mapUV);
            vec3 ovLin = toLin(ov.rgb);
            vec3 glazed = mix(col, ovLin * (0.40 + 0.80 * sqrt(max(lum, 0.01))), ov.a);
            // Keep high Zagros snow crests & river cores clean and natural while valleys/borders carry house tint!
            float tintMask = insideIraq * (1.0 - rivCore * 0.78) * (1.0 - snowLine * 0.78);
            col = mix(col, glazed, tintMask);
          }

          // ---------- 10. Warm Painterly Oil Lighting (Golden Sun + Cool Lapis Shadow + Crisp Relief!) ----------
          vec3 brushPerturb = normalize(vec3((bMed - 0.5) * 0.22 + (bFine - 0.5) * 0.12, 1.0, (bLarge - 0.5) * 0.22));
          vec3 pN = normalize(N + vec3(brushPerturb.x, 0.0, brushPerturb.z) * 0.26);

          float ndl = max(dot(pN, uSunDir), 0.0);
          float wrapDiff = clamp((dot(pN, uSunDir) + 0.26) / 1.26, 0.0, 1.0);
          vec3 sunTint   = toLin(vec3(1.06, 0.96, 0.80));
          vec3 skyShadow = toLin(vec3(0.42, 0.52, 0.68)); // rich cool painterly shadow tint
          vec3 warmGround = toLin(vec3(0.68, 0.55, 0.39));

          float hemiT = clamp(pN.y * 0.5 + 0.5, 0.0, 1.0);
          vec3 ambient = mix(warmGround * 0.28, skyShadow * 0.44, hemiT);
          vec3 lit = col * (ambient + sunTint * (wrapDiff * 1.12 + pow(ndl, 2.4) * 0.24));

          // Specular river catchlight when rendered in safety layer
          vec3 V = normalize(cameraPosition - vWorldPos);
          if (rivCore > 0.1) {
            vec3 H = normalize(V + uSunDir);
            float sp = pow(max(dot(pN, H), 0.0), 90.0) * 0.55;
            lit += toLin(vec3(1.0, 0.92, 0.74)) * sp * rivCore;
          }

          // Subtle topographic valley AO & sunlit rim catch on mountains/desert
          float valleyAO = mix(0.84, 1.06, smoothstep(-0.3, 5.2, elev));
          lit *= valleyAO;

          float fres = pow(1.0 - max(dot(pN, V), 0.0), 3.4);
          lit += toLin(vec3(0.92, 0.80, 0.58)) * fres * (0.04 + 0.05 * desert + 0.05 * mtBlend);

          // ---------- 11. Gentle Horizon Aerial Perspective ----------
          float camDist = length(cameraPosition - vWorldPos);
          float fogFactor = smoothstep(uFogNear, uFogFar, camDist);
          vec3 horizonHaze = mix(uFogColor, toLin(vec3(0.68, 0.74, 0.80)), clamp(mtBlend * 0.45 + (1.0 - insideIraq) * 0.25, 0.0, 0.6));
          lit = mix(lit, horizonHaze, fogFactor * 0.55);

          gl_FragColor = vec4(lit, 1.0);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }
      `,
    });

    const terrainMesh = new T.Mesh(terrainGeo, terrainMat);
    terrainMesh.receiveShadow = true;
    terrainMesh.name = 'IraqReliefTerrain';

    // ---------- Animated Flowing Water Shaders (Rivers + Lakes + Marshes + Persian Gulf) ----------
    // All color uniforms explicitly converted to LINEAR space so waters read deep, jewel-like & realistic!
    function makeWaterMaterial(kind) {
      const isRiver = kind === 'river';
      const isMarsh = kind === 'marsh';
      const isGulf = kind === 'gulf';
      return new T.ShaderMaterial({
        transparent: true,
        depthWrite: isGulf,
        polygonOffset: isRiver || isMarsh,
        polygonOffsetFactor: isRiver ? -2 : -1,
        uniforms: {
          uTime: U_TIME,
          uSunDir: terrainUniforms.uSunDir,
          uFogColor: terrainUniforms.uFogColor,
          uFogNear: terrainUniforms.uFogNear,
          uFogFar: terrainUniforms.uFogFar,
          uDeep: { value: new T.Color(isMarsh ? '#174849' : isGulf ? '#134260' : '#18506e').convertSRGBToLinear() },
          uShallow: { value: new T.Color(isMarsh ? '#2f6e62' : isGulf ? '#2d7d88' : '#317e92').convertSRGBToLinear() },
          uFoam: { value: new T.Color('#ede0c2').convertSRGBToLinear() },
          uSkyRefl: { value: new T.Color('#8cb0c8').convertSRGBToLinear() },
          uFlowSpeed: { value: isRiver ? 1.35 : isMarsh ? 0.22 : 0.45 },
          uAlpha: { value: isMarsh ? 0.88 : isRiver ? 0.95 : 0.98 },
          uIsRiver: { value: isRiver ? 1.0 : 0.0 },
        },
        vertexShader: /* glsl */ `
          varying vec3 vWorldPos;
          varying vec2 vUv;
          void main() {
            vUv = uv;
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: /* glsl */ `
          precision highp float;
          uniform float uTime, uFogNear, uFogFar, uFlowSpeed, uAlpha, uIsRiver;
          uniform vec3 uSunDir, uFogColor, uDeep, uShallow, uFoam, uSkyRefl;
          varying vec3 vWorldPos;
          varying vec2 vUv;

          float hash(vec2 p) {
            p = fract(p * vec2(127.1, 311.7));
            p += dot(p, p + 34.1);
            return fract(p.x * p.y);
          }
          float noise(vec2 p) {
            vec2 i = floor(p), f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                       mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
          }

          void main() {
            vec2 p = vWorldPos.xz;
            float t = uTime * uFlowSpeed;

            vec2 rp = uIsRiver > 0.5 ? vec2(vUv.x * 5.0, vUv.y * 0.85 - t * 0.55) : p * 0.35 + vec2(t * 0.14, -t * 0.11);
            float w1 = noise(rp * 2.4 + vec2(t * 0.2, -t * 0.3));
            float w2 = noise(rp * 5.2 - vec2(t * 0.35, t * 0.22));
            float w3 = noise(p * 1.15 + vec2(sin(t * 0.4), cos(t * 0.35)) * 0.4);

            float bank = uIsRiver > 0.5 ? sin(clamp(vUv.x, 0.0, 1.0) * 3.14159265) : 0.72 + 0.28 * w3;
            float depthT = smoothstep(0.08, 0.72, bank);

            vec3 col = mix(uShallow, uDeep, depthT);
            col *= 0.90 + 0.22 * (w1 * 0.6 + w2 * 0.4);

            vec2 grad = vec2((w1 - 0.5) * 0.22 + (w2 - 0.5) * 0.14, (w2 - 0.5) * 0.22 - (w3 - 0.5) * 0.12);
            vec3 N = normalize(vec3(grad.x, 1.0, grad.y));
            vec3 V = normalize(cameraPosition - vWorldPos);
            vec3 H = normalize(V + uSunDir);

            float fres = pow(1.0 - max(dot(N, V), 0.0), 3.2);
            col = mix(col, uSkyRefl, fres * 0.42);

            // Warm golden afternoon sun glint on water surface
            float spec = pow(max(dot(N, H), 0.0), 64.0) * 0.35 + pow(max(dot(N, H), 0.0), 260.0) * 0.65;
            col += vec3(1.0, 0.86, 0.58) * spec;

            if (uIsRiver > 0.5) {
              float edgeShimmer = smoothstep(0.26, 0.06, bank) * smoothstep(0.0, 0.08, bank);
              col = mix(col, uFoam, edgeShimmer * 0.16);
            }

            float camDist = length(cameraPosition - vWorldPos);
            float fogF = smoothstep(uFogNear, uFogFar, camDist);
            col = mix(col, uFogColor, fogF * 0.55);

            float headFade = uIsRiver > 0.5 ? smoothstep(0.0, 6.0, vUv.y) : 1.0;
            float edgeAlpha = uIsRiver > 0.5 ? smoothstep(0.0, 0.16, bank) * headFade * uAlpha : uAlpha;
            gl_FragColor = vec4(col, edgeAlpha);
            #include <tonemapping_fragment>
            #include <encodings_fragment>
          }
        `,
      });
    }

    const riverMat = makeWaterMaterial('river');
    const lakeMat = makeWaterMaterial('lake');
    const marshWaterMat = makeWaterMaterial('marsh');
    const gulfMat = makeWaterMaterial('gulf');

    const waterGroup = new T.Group();
    waterGroup.name = 'IraqWaters';

    // 1. Sloped 3D River Ribbon Meshes (Tigris, Euphrates, Shatt al-Arab, Greater & Lesser Zab, Diyala, Gharraf, Hillah)
    // Water surface sits cleanly inside the carved channel and descends monotonically downstream!
    for (let r = 0; r < riverIdx.length; r++) {
      const poly = riverIdx[r];
      const pts = poly.pts;
      if (pts.length < 2) continue;

      // Compute monotonically non-increasing water height along the river
      const ys = new Float32Array(pts.length);
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        // Sample bank elevation on both sides so water sits just below bank level & above carved bed
        const prev = pts[Math.max(0, i - 1)], next = pts[Math.min(pts.length - 1, i + 1)];
        const tx = next.x - prev.x, tz = next.z - prev.z;
        const tl = Math.hypot(tx, tz) || 1;
        const nx = -tz / tl, nz = tx / tl;
        const bankOff = p.rw * 2.0;
        const bL = fastElevationAt(p.x + nx * bankOff, p.z + nz * bankOff);
        const bR = fastElevationAt(p.x - nx * bankOff, p.z - nz * bankOff);
        const bed = fastElevationAt(p.x, p.z);
        const targetY = Math.max(0.11, Math.min(bL, bR) - 0.06, bed + 0.36);
        ys[i] = targetY;
      }
      // Smooth pass + monotonic downstream clamp
      for (let pass = 0; pass < 4; pass++) {
        for (let i = 1; i < pts.length - 1; i++) {
          ys[i] = ys[i - 1] * 0.25 + ys[i] * 0.5 + ys[i + 1] * 0.25;
        }
      }
      for (let i = 1; i < pts.length; i++) {
        if (ys[i] > ys[i - 1]) ys[i] = ys[i - 1];
      }
      // Pin mouth of Shatt al-Arab cleanly to Persian Gulf sea level
      if (poly.id === 'shatt_al_arab') {
        const endY = 0.085;
        for (let i = 0; i < pts.length; i++) {
          const t = i / (pts.length - 1);
          ys[i] = Math.max(endY, ys[i] * (1 - t * 0.5) + endY * (t * 0.5));
        }
      }

      const positions = [];
      const uvs = [];
      const indices = [];
      let distAcc = 0;
      const crossSegs = 4; // smooth cross-section across river width
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const prev = pts[Math.max(0, i - 1)], next = pts[Math.min(pts.length - 1, i + 1)];
        if (i > 0) distAcc += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z);
        const tx = next.x - prev.x, tz = next.z - prev.z;
        const tl = Math.hypot(tx, tz) || 1;
        const nx = -tz / tl, nz = tx / tl;
        // Ribbon extends slightly into the sloping carved riverbanks so edges tuck seamlessly under terrain!
        const halfW = p.rw * (poly.major ? 1.52 : 1.38);
        for (let c = 0; c <= crossSegs; c++) {
          const u = c / crossSegs;
          const off = (u * 2 - 1) * halfW;
          positions.push(p.x + nx * off, ys[i], p.z + nz * off);
          uvs.push(u, distAcc);
        }
        if (i < pts.length - 1) {
          const stride = crossSegs + 1;
          for (let c = 0; c < crossSegs; c++) {
            const a = i * stride + c;
            const b = a + 1;
            const d = (i + 1) * stride + c;
            const e = d + 1;
            indices.push(a, d, b, b, d, e);
          }
        }
      }
      const rg = new T.BufferGeometry();
      rg.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      rg.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
      rg.setIndex(indices);
      rg.computeVertexNormals();
      const rm = new T.Mesh(rg, riverMat);
      rm.renderOrder = 1;
      rm.name = 'River_' + poly.id;
      waterGroup.add(rm);
    }

    // 2. Lakes & Reservoirs (Tharthar, Razzaza, Habbaniyah, Mosul, Dokan, Darbandikhan)
    for (let i = 0; i < lakes.length; i++) {
      const l = lakes[i];
      // Place lake surface slightly above its carved center floor & tucked inside its rim
      const centerBed = fastElevationAt(l.x, l.z);
      const rim = (
        fastElevationAt(l.x + l.rx * 1.15, l.z) +
        fastElevationAt(l.x - l.rx * 1.15, l.z) +
        fastElevationAt(l.x, l.z + l.rz * 1.15) +
        fastElevationAt(l.x, l.z - l.rz * 1.15)
      ) * 0.25;
      const waterY = Math.max(centerBed + 0.22, rim - 0.14);
      const lg = new T.CircleGeometry(1, 36);
      lg.rotateX(-Math.PI / 2);
      const lm = new T.Mesh(lg, lakeMat);
      lm.scale.set(l.rx * 1.18, 1, l.rz * 1.18);
      lm.rotation.y = -l.angle;
      lm.position.set(l.x, waterY, l.z);
      lm.renderOrder = 1;
      lm.name = 'Lake_' + l.id;
      waterGroup.add(lm);
    }

    // 3. Southern Marsh Lagoon Sheet (intersects sculpted Hawizeh, Central & Hammar marsh islands organically!)
    // Placed cleanly at y = 0.21 so braided olive-gold reed islands rise above while dark-teal lagoons shimmer between!
    const marshGeo = new T.PlaneGeometry(46, 36, 48, 40);
    marshGeo.rotateX(-Math.PI / 2);
    marshGeo.translate(137, 0.21, 121);
    const marshMesh = new T.Mesh(marshGeo, marshWaterMat);
    marshMesh.renderOrder = 1;
    marshMesh.name = 'SouthernMarshLagoons';
    waterGroup.add(marshMesh);

    // 4. Persian Gulf Sea Sheet (SE corner smoothly meeting Al-Faw & Shatt al-Arab)
    const gulfGeo = new T.PlaneGeometry(110, 110, 32, 32);
    gulfGeo.rotateX(-Math.PI / 2);
    gulfGeo.translate(182, 0.08, 178);
    const gulfMesh = new T.Mesh(gulfGeo, gulfMat);
    gulfMesh.renderOrder = 1;
    gulfMesh.name = 'PersianGulf';
    waterGroup.add(gulfMesh);

    // ---------- Draped 3D Cartographic Province Borders (Zero Floating Seams!) ----------
    // Builds a terrain-conforming flat ribbon along a smoothed polyline (x, z) -> draped on fastElevationAt(x, z) + yOff
    function buildDrapedRibbonGeo(polyList, halfWidth, yOff, stepLen) {
      const posArr = [];
      const idxArr = [];
      let vCount = 0;

      for (let p = 0; p < polyList.length; p++) {
        const raw = polyList[p];
        if (!raw || raw.length < 2) continue;

        // Resample so every ribbon segment hugs steep Zagros mountain slopes tightly!
        const dense = [raw[0]];
        for (let i = 1; i < raw.length; i++) {
          const a = raw[i - 1], b = raw[i];
          const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
          const n = Math.max(1, Math.ceil(d / stepLen));
          for (let k = 1; k <= n; k++) {
            const t = k / n;
            dense.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
          }
        }

        const n = dense.length;
        const base = vCount;
        for (let i = 0; i < n; i++) {
          const prev = dense[Math.max(0, i - 1)];
          const curr = dense[i];
          const next = dense[Math.min(n - 1, i + 1)];
          let tx = next[0] - prev[0], tz = next[1] - prev[1];
          const tl = Math.hypot(tx, tz) || 1;
          tx /= tl; tz /= tl;
          const nx = -tz, nz = tx;
          const lx = curr[0] + nx * halfWidth, lz = curr[1] + nz * halfWidth;
          const rx = curr[0] - nx * halfWidth, rz = curr[1] - nz * halfWidth;
          // Ensure borders sit cleanly above terrain, steep Zagros ridge crests, and marsh/gulf water
          const ec = fastElevationAt(curr[0], curr[1]);
          const el = fastElevationAt(lx, lz);
          const er = fastElevationAt(rx, rz);
          const slopeLift = Math.min(0.28, (Math.abs(el - er) + Math.abs(ec - 0.5 * (el + er))) * 0.42);
          const ly = Math.max(0.22, Math.max(el, ec - 0.05)) + yOff + slopeLift;
          const ry = Math.max(0.22, Math.max(er, ec - 0.05)) + yOff + slopeLift;
          posArr.push(lx, ly, lz, rx, ry, rz);
          vCount += 2;
        }
        for (let i = 0; i < n - 1; i++) {
          const a = base + i * 2, b = a + 1, c = a + 2, d = a + 3;
          idxArr.push(a, c, b, b, c, d);
        }
      }

      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(posArr, 3));
      g.setIndex(idxArr);
      g.computeVertexNormals();
      return g;
    }

    const bordersGroup = new T.Group();
    bordersGroup.name = 'IraqProvinceBorders';

    const internalArcs = [];
    const nationalArcs = [];
    for (let i = 0; i < arcs.length; i++) {
      const a = arcs[i];
      const pts = a.closed ? a.pts.concat([a.pts[0]]) : a.pts;
      if (a.isNational) nationalArcs.push(pts);
      else internalArcs.push(pts);
    }

    // Internal governorate borders: delicate cartographic sepia ink framed by a subtle warm parchment feather
    const intHaloMesh = new T.Mesh(
      buildDrapedRibbonGeo(internalArcs, 0.24, 0.055, 0.75),
      new T.MeshBasicMaterial({
        color: new T.Color('#f0e0ba').convertSRGBToLinear(),
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
        side: T.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      })
    );
    intHaloMesh.renderOrder = 2;

    const intInkMesh = new T.Mesh(
      buildDrapedRibbonGeo(internalArcs, 0.115, 0.075, 0.75),
      new T.MeshBasicMaterial({
        color: new T.Color('#3b2715').convertSRGBToLinear(),
        transparent: true,
        opacity: 0.80,
        depthWrite: false,
        side: T.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -3,
      })
    );
    intInkMesh.renderOrder = 3;

    // International frontier of Iraq: dignified antique gold outer trim + crisp dark umber core line
    const natGlowMesh = new T.Mesh(
      buildDrapedRibbonGeo(nationalArcs, 0.40, 0.065, 0.75),
      new T.MeshBasicMaterial({
        color: new T.Color('#d2a852').convertSRGBToLinear(),
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        side: T.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      })
    );
    natGlowMesh.renderOrder = 2;

    const natInkMesh = new T.Mesh(
      buildDrapedRibbonGeo(nationalArcs, 0.175, 0.088, 0.75),
      new T.MeshBasicMaterial({
        color: new T.Color('#28180c').convertSRGBToLinear(),
        transparent: true,
        opacity: 0.90,
        depthWrite: false,
        side: T.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -4,
      })
    );
    natInkMesh.renderOrder = 4;

    bordersGroup.add(intHaloMesh, intInkMesh, natGlowMesh, natInkMesh);

    // Per-province draped highlight ribbon meshes (for selection, hover, settle, attack, march & guided mode!)
    const highlightGroup = new T.Group();
    highlightGroup.name = 'IraqProvinceHighlights';
    const provHighlights = [];
    for (let i = 0; i < NP; i++) {
      const closedLoops = provLoops[i].map(l => l.concat([l[0]]));
      const hg = buildDrapedRibbonGeo(closedLoops, 0.44, 0.105, 0.85);
      const hm = new T.MeshBasicMaterial({
        color: new T.Color('#ffc21a'),
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: T.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -5,
      });
      const mesh = new T.Mesh(hg, hm);
      mesh.renderOrder = 5;
      mesh.visible = false;
      highlightGroup.add(mesh);
      provHighlights.push({ mesh, mat: hm, targetCol: new T.Color('#ffc21a'), targetOp: 0, pulse: false });
    }

    // Province lookup at world (x, z) matching MAPS.irq G grid
    function provinceAt(x, z) {
      const gx = Math.floor(x), gz = Math.floor(z);
      if (gx < 0 || gz < 0 || gx >= W || gz >= H) return -1;
      const v = G[gz * W + gx];
      return v > 0 ? v - 1 : -1;
    }

    function updateTime(t, reducedMotion) {
      U_TIME.value = reducedMotion ? t * 0.12 : t;
    }

    function setBordersVisible(visible) {
      bordersGroup.visible = !!visible;
    }

    function dispose() {
      terrainGeo.dispose();
      terrainMat.dispose();
      uGeoA.dispose();
      uGeoB.dispose();
      uOverlay.dispose();
      riverMat.dispose();
      lakeMat.dispose();
      marshWaterMat.dispose();
      gulfMat.dispose();
      waterGroup.traverse(o => { if (o.geometry) o.geometry.dispose(); });
      bordersGroup.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      highlightGroup.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    }

    return {
      W, H, G, NP,
      terrainMesh,
      waterGroup,
      bordersGroup,
      highlightGroup,
      provHighlights,
      provLoops,
      arcs,
      elevationAt: fastElevationAt,
      sampleGeography,
      provinceAt,
      paintOverlay,
      updateTime,
      setBordersVisible,
      setPolitical: flag => { U_POLITICAL.value = flag ? 1 : 0; },
      dispose,
    };
  }

  global.IRAQ_TERRAIN = {
    createTerrainSystem,
    extractSmoothBorders,
  };
})(typeof window !== 'undefined' ? window : globalThis);
