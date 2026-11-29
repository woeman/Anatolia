// title3d.js: the living harbour behind the main menu (Three.js r147, the same local copy the board uses).
// A great port of no one country at golden hour: a quay and a hill city of mixed rooftops (tiled hips, gables,
// flat terraces, copper and gold domes, spires, a pagoda, a fortress and windmills on the crest), warehouses,
// cranes that swing their loads, moles and jetties, crowds on the waterfront, a lighthouse on the breakwater,
// tall ships, steamers, junks, dhows and rowing boats coming and going with wakes behind them, gulls, a starling
// flock, an airship, chimney and funnel smoke, and a painted sky whose light slowly sinks to dusk, when the
// windows, quay lamps, ship lanterns and the lighthouse beam come on, and returns. The open sea fills the left,
// so the menu sits over calm water and sky. The camera drifts and leans with the pointer.
// Nothing here touches the rules. When WebGL is missing, graphics are set to Low, or the context is lost, ui.js
// shows the engraved chart (titleChart) instead, as it always did.
const TITLE3D = (() => {
  const T = window.THREE;
  const st = { ok: false, failed: false, running: false };
  try { const c = document.createElement('canvas'); st.ok = !!(T && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { st.ok = false; }
  let renderer, scene, world, surf, camera, rt, canvas, host = null, sky, water, sun, hemi, lamps;
  let t0 = 0, last = 0, px = 0, py = 0, tpx = 0, tpy = 0, raf = 0, built = false, mainGround = null, reflGround = null;
  // dynamic resolution, as on the 3D board: with "Auto" quality, if the harbour keeps running well under 60 frames
  // a second the pixel ratio steps down a quarter at a time (never below 1), so the menu stays smooth on laptops
  const DR = { k: 1, iv: [], hold: 0, base: () => Math.min(devicePixelRatio || 1, qualityNow() === 'high' ? 1.5 : 1) };
  DR.ratio = () => Math.max(Math.min(1, DR.base()), DR.base() * DR.k);
  DR.reset = () => { DR.k = 1; DR.iv.length = 0; DR.hold = performance.now() + 3000; };
  const lin = h => new T.Color(h).convertSRGBToLinear();
  const mixC = (a, b, k) => a.clone().lerp(b, k);
  const anim = [];        // per-frame updaters: f(t, dt, night)
  const lights = [];      // fixed night lights [x, y, z]
  const nightMats = [];   // materials whose opacity follows the night: [material, max]
  const smokeCol = [];    // smoke sprite materials, tinted by the hour

  // ---------- noise (seeded, so the port is the same every visit) ----------
  const R = (k => () => (k = (k * 16807) % 2147483647) / 2147483647)(1981);
  const rr = (a, b) => a + R() * (b - a), pick = a => a[Math.floor(R() * a.length)];
  // the fine detail (windows, balconies, vines, rigging) draws from its own stream, so the layout above never shifts
  const R2 = (k => () => (k = (k * 48271) % 2147483647) / 2147483647)(8181), r2 = (a, b) => a + R2() * (b - a), p2 = a => a[Math.floor(R2() * a.length)];
  const perm = new Uint8Array(512); { const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) perm[i] = p[i & 255]; }
  const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
  const grad = (h, x, y) => { const g = h & 7, u = g < 4 ? x : y, v = g < 4 ? y : x; return ((g & 1) ? -u : u) + ((g & 2) ? -2 * v : 2 * v); };
  function noise(x, y) {
    const X = Math.floor(x) & 255, Y = Math.floor(y) & 255; x -= Math.floor(x); y -= Math.floor(y);
    const u = fade(x), v = fade(y), a = perm[X] + Y, b = perm[X + 1] + Y;
    const l1 = grad(perm[a], x, y) + u * (grad(perm[b], x - 1, y) - grad(perm[a], x, y));
    const l2 = grad(perm[a + 1], x, y - 1) + u * (grad(perm[b + 1], x - 1, y - 1) - grad(perm[a + 1], x, y - 1));
    return (l1 + v * (l2 - l1)) * 0.35; // about -1..1
  }
  const fbm = (x, y, o = 5) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * noise(x * f, y * f); f *= 2.03; a *= 0.5; } return s; };
  const ridged = (x, y, o = 6) => { let s = 0, a = 0.5, f = 1, w = 1; for (let i = 0; i < o; i++) { let n = 1 - Math.abs(noise(x * f, y * f)); n *= n; s += n * a * w; w = Math.min(1, n * 1.6); f *= 2.1; a *= 0.5; } return s; };
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // ---------- the lie of the land ----------
  // the camera floats over the harbour looking north (-z). The open sea fills the left and runs to the horizon.
  // On the right a straight stone quay (x = QX) runs away from the camera to a breakwater with the lighthouse
  // at its tip; the city climbs the hill behind the quay; a far shore with a town and blue ranges closes the bay.
  const QX = 58, APRON = 2.4, BWZ = -306, LH = { x: -6, z: -306 }, WATER = 0;
  const shoreX = z => z > BWZ - 4 ? QX : QX + 10 + fbm(z * 0.02, 3.1) * 26;
  const northZ = x => -560 + fbm(x * 0.006, 8.2) * 70 - sm(-20, -420, x) ** 1.5 * 700;
  function height(x, z) {
    const dR = x - shoreX(z), dN = northZ(x) - z, d = Math.max(dR, dN);
    if (d < 0) return Math.max(-12, d * 0.9 - 1);
    if (z > BWZ - 4 && dR >= 0 && dR < 16 && dN < 0) return APRON;     // the quay apron (a paved slab hides it anyway)
    let h = APRON + sm(0, 30, d) * (5 + fbm(x * 0.01, z * 0.01) * 8) + Math.abs(fbm(x * 0.035 + 3, z * 0.035)) * 3 * sm(0, 20, d);
    h += sm(QX + 14, QX + 230, x) * (48 + fbm(x * 0.008 + 11, z * 0.008) * 26) * sm(-520, -380, z + (dN > 0 ? 9999 : 0));  // the city's hill
    h += sm(0, 120, dN) * (12 + fbm(x * 0.005 + 9, z * 0.005) * 22) * sm(-420, -60, x);                                              // the far shore's hills
    h += sm(-700, -880, z) * (16 + ridged(x * 0.0034 + 2.3, z * 0.0034) * 150) * sm(-700, -200, x);                                    // the blue ranges
    return h;
  }

  function terrain(detail) {
    const W = 2600, D = 2100, nx = Math.round(330 * detail), nz = Math.round(280 * detail);
    const g = new T.PlaneGeometry(W, D, nx, nz); g.rotateX(-Math.PI / 2); g.translate(200, 0, -D / 2 + 160);
    const p = g.attributes.position, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    const n = g.attributes.normal;
    const C = { sand: lin('#c2aa80'), town: lin('#a08f72'), mead: lin('#748443'), mead2: lin('#55703a'), wood: lin('#2f4a26'), rock: lin('#8a7e6b'), rock2: lin('#625a4f'), snow: lin('#f4f1ea'), bed: lin('#33463f') };
    const c = new T.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), up = n.getY(i), k = fbm(x * 0.05, z * 0.05, 3);
      if (y < WATER - 0.5) c.copy(C.bed);
      else if (y < WATER + 2 + k * 1.2 && up > 0.8) c.copy(C.sand);
      else {
        c.copy(C.mead).lerp(C.mead2, sm(-0.3, 0.4, k));
        c.lerp(C.wood, sm(-0.2, 0.08, fbm(x * 0.012 + 5, z * 0.012, 3)) * sm(90, 50, y) * 0.8);
        c.lerp(C.town, inCity(x, z) * 0.75);
        const rocky = Math.max(sm(0.8, 0.6, up) * sm(20, 50, y), sm(70, 110, y + k * 20));
        c.lerp(C.rock, rocky); if (rocky > 0.5) c.lerp(C.rock2, sm(0.2, 0.6, k + 0.3) * 0.6);
        c.lerp(C.snow, sm(110, 140, y + k * 26) * sm(0.45, 0.7, up));
      }
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new T.BufferAttribute(col, 3));
    // Triangles wholly under the sea can never be seen: the water is opaque from above, and the mirrored pass clips
    // everything below the waterline. Leaving them out saves about a quarter of the ground's triangles.
    const ix = g.index.array, py = i => p.getY(i) < WATER - 0.6, wet = i => py(i) && Math.abs(p.getX(i)) < 1490 && p.getZ(i) > -1890 && p.getZ(i) < 290;
    const keep = []; for (let i = 0; i < ix.length; i += 3) if (!(wet(ix[i]) && wet(ix[i + 1]) && wet(ix[i + 2]))) keep.push(ix[i], ix[i + 1], ix[i + 2]);
    g.setIndex(keep);
    const mesh = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true }));
    // the reflection is drawn at half resolution and broken up by the waves, so it uses the same ground with every
    // other row and column of the grid: a quarter of the triangles, the same heights and colours
    const cols = [], rows = []; for (let i = 0; i <= nx; i += 2) cols.push(i); if (cols[cols.length - 1] !== nx) cols.push(nx); for (let j = 0; j <= nz; j += 2) rows.push(j); if (rows[rows.length - 1] !== nz) rows.push(nz);
    const lp = new Float32Array(cols.length * rows.length * 3), lc = new Float32Array(lp.length), li = [];
    rows.forEach((j, b) => cols.forEach((i, a) => { const s = j * (nx + 1) + i, d = (b * cols.length + a) * 3; for (let k = 0; k < 3; k++) { lp[d + k] = p.array[s * 3 + k]; lc[d + k] = col[s * 3 + k]; } }));
    const lwet = v => lp[v * 3 + 1] < WATER - 0.6 && Math.abs(lp[v * 3]) < 1490 && lp[v * 3 + 2] > -1890 && lp[v * 3 + 2] < 290;
    for (let b = 0; b < rows.length - 1; b++) for (let a = 0; a < cols.length - 1; a++) {
      const v0 = b * cols.length + a, v1 = v0 + 1, v2 = v0 + cols.length, v3 = v2 + 1;
      if (!(lwet(v0) && lwet(v2) && lwet(v1))) li.push(v0, v2, v1);
      if (!(lwet(v2) && lwet(v3) && lwet(v1))) li.push(v2, v3, v1);
    }
    const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(lp, 3)); lg.setAttribute('color', new T.BufferAttribute(lc, 3)); lg.setIndex(li); lg.computeVertexNormals();
    reflGround = new T.Mesh(lg, mesh.material); reflGround.visible = false; mainGround = mesh;
    const grp = new T.Group(); grp.add(mesh, reflGround); return grp;
  }
  // how much a point belongs to the city (the hill behind the quay) or to the far town across the bay
  const inCity = (x, z) => sm(QX + 8, QX + 16, x) * sm(330, 250, x) * sm(-330, -300, z) * sm(40, 10, z);
  const inFar = (x, z) => { const dN = northZ(x) - z; return sm(0, 6, dN) * sm(80, 30, dN) * sm(-40, -10, x) * sm(380, 300, x); };

  // ---------- instanced building blocks: one draw call per shape for the whole city ----------
  function geoBase(g) { g.translate(0, 0.5, 0); return g; }
  function prism() { // a unit gable roof: ridge along z
    const g = new T.BufferGeometry(), v = [-0.5, 0, -0.5, 0.5, 0, -0.5, 0, 1, -0.5, -0.5, 0, 0.5, 0, 1, 0.5, 0.5, 0, 0.5];
    const ix = [0, 2, 1, 3, 5, 4, 0, 3, 4, 0, 4, 2, 1, 2, 4, 1, 4, 5, 0, 1, 5, 0, 5, 3];
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix); const ng = g.toNonIndexed(); ng.computeVertexNormals(); return ng;
  }
  const SHAPES = {
    box: () => geoBase(new T.BoxGeometry(1, 1, 1)),
    hip: () => { const g = new T.ConeGeometry(0.71, 1, 4, 1); g.rotateY(Math.PI / 4); return geoBase(g); },
    gable: prism,
    dome: () => new T.SphereGeometry(0.5, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2),
    onion: () => { const pts = []; for (let i = 0; i <= 10; i++) { const a = i / 10; pts.push(new T.Vector2(0.5 * Math.sin(a * Math.PI * 1.15) * (1 - a * 0.25) + 0.02, a)); } pts.push(new T.Vector2(0, 1.25)); return new T.LatheGeometry(pts, 12); },
    spire: () => geoBase(new T.ConeGeometry(0.5, 1, 8, 1)),
    cyl: () => geoBase(new T.CylinderGeometry(0.5, 0.5, 1, 10, 1)),
    flare: () => { const g = new T.CylinderGeometry(0.12, 0.72, 1, 4, 1); g.rotateY(Math.PI / 4); return geoBase(g); },   // a pagoda tier
    cone: () => { const g = new T.ConeGeometry(1, 1, 7); g.translate(0, 0.5, 0); return g; },
    ball: () => { const g = new T.IcosahedronGeometry(1, 1); g.translate(0, 1, 0); return g; },
    rock: () => new T.DodecahedronGeometry(1, 0),
    pane: () => new T.PlaneGeometry(1, 1),                                        // a window, shutter or door: faces +z
    blob: () => new T.IcosahedronGeometry(1, 0),
    disc: () => new T.CircleGeometry(0.5, 14),                                    // an arch head, a rose window, a clock face: faces +z                                  // a clump of leaves or flowers
  };
  const BATCH = {}, PANEMAT = {};
  function put(shape, x, y, z, sx, sy, sz, color, ry = 0) {
    (BATCH[shape] = BATCH[shape] || []).push([x, y, z, sx, sy, sz, ry, typeof color === 'string' ? lin(color) : color]);
  }
  function flush(into) {
    const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), s = new T.Vector3(), v = new T.Vector3();
    for (const k in BATCH) {
      // windows, shutters and doors are unlit and tinted by the hour, so they read clearly on walls in shade
      const mat = k === 'pane' ? (PANEMAT.m = PANEMAT.m || new T.MeshBasicMaterial({ color: 0xffffff, fog: true })) : new T.MeshLambertMaterial({ color: 0xffffff });
      const L = BATCH[k], im = new T.InstancedMesh(SHAPES[k](), mat, L.length);
      L.forEach((b, i) => { v.set(b[0], b[1], b[2]); s.set(b[3], b[4], b[5]); q.setFromEuler(e.set(0, b[6], 0)); m.compose(v, q, s); im.setMatrixAt(i, m); im.setColorAt(i, b[7]); });
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; into.add(im);
      delete BATCH[k];
    }
  }

  // ---------- palettes: whitewash and ochre, harbour pastels, brick and stone, from every coast at once ----------
  const WALLS = ['#e9dfca', '#e4d2ad', '#efe6d4', '#d9b98a', '#c98f55', '#b86a45', '#a6b9c0', '#8fa9b6', '#d9a594', '#c7ba8f', '#ab9f8a', '#e0c56e', '#9fae8c', '#cdb7a0', '#b5806a'];
  const ROOFS = ['#9a4f31', '#ab5a36', '#8c4630', '#b8693e', '#5b5f66', '#4b5058', '#6a3f30', '#7e7366'];
  const DOMES = ['#5f9e8a', '#6aa894', '#d6b04e', '#c9a046', '#e8e2d4', '#4e7f9a'];

  // one house: walls, and a hip, gable, flat or dome roof; returns its roof height
  function house(x, z, w, d, h, ry, opts = {}) {
    const y = height(x, z) - 0.3, wc = opts.wall || pick(WALLS), rc = opts.roof || pick(ROOFS);
    put('box', x, y - 6, z, w, h + 6, d, wc, ry);
    const top = y + h, kind = opts.kind || (R() < 0.42 ? 'hip' : R() < 0.6 ? 'gable' : R() < 0.75 ? 'flat' : 'hip');
    if (kind === 'hip') put('hip', x, top, z, w * 1.08, Math.min(w, d) * rr(0.35, 0.55), d * 1.08, rc, ry);
    else if (kind === 'gable') put('gable', x, top, z, w * 1.08, Math.min(w, d) * rr(0.4, 0.6), d * 1.06, rc, ry);
    else { put('box', x, top, z, w + 0.3, 0.45, d + 0.3, wc, ry); if (R() < 0.35) put('box', x + rr(-0.3, 0.3) * w, top + 0.45, z, w * 0.4, 1.4, d * 0.4, wc, ry); }
    if (opts.far) { const c = Math.cos(ry), sn = Math.sin(ry); for (let i = 0; i < 2; i++) if (R2() < 0.7) lights.push([x - (w / 2 + 0.1) * c + r2(-0.3, 0.3) * d * sn, y + r2(1.2, Math.max(1.4, h - 0.8)), z + (w / 2 + 0.1) * sn + r2(-0.3, 0.3) * d * c]); return top; }
    facade(x, y, z, w, d, h, ry, wc, kind, top);
    return top;
  }
  // the faces you see from the harbour (west, towards the water, and south, towards the camera): rows of windows
  // with frames, shutters and flower boxes, a door, balconies with iron rails, climbing vines and bougainvillea,
  // chimneys on the pitched roofs and pot gardens on the flat ones. Each piece is a few triangles in a shared batch.
  const SHUT = ['#3e6b5a', '#2f5f8f', '#6b3a2e', '#4a5a3a', '#7a8a6a', '#5a7a8a', '#8a5a3a', '#2f4a4a'], FRAME = '#f2ece0', GLASS = '#33475a';
  const LEAF = ['#3e5a2c', '#4a6a30', '#35502a', '#56723a', '#2f4a26'], BLOOM = ['#b8327a', '#c94a8a', '#d8642a', '#e0b23a', '#a83246', '#e9dfca'];
  function facade(x, y, z, w, d, h, ry, wc, kind, top) {
    const c = Math.cos(ry), sn = Math.sin(ry), W = (lx, ly, lz) => [x + lx * c + lz * sn, y + ly, z - lx * sn + lz * c];
    const floors = Math.max(1, Math.floor((h - 0.2) / 2.3)), shut = R2() < 0.55 ? p2(SHUT) : null, framed = R2() < 0.6, boxes = R2() < 0.3, lit = r2(0.2, 0.5);
    // faces: [normal yaw, along-face length, half depth to the face]
    for (const [yaw, len, off, lx0, lz0] of [[-Math.PI / 2, d, w / 2, -1, 0], [0, w, d / 2, 0, 1]]) {
      const cols = Math.max(1, Math.floor((len - 0.4) / 1.4)), step = (len - 0.4) / cols, fy = ry + yaw, door = Math.floor(R2() * cols);
      const at = (u, ly, out) => lx0 ? W(-(off + out), ly, u) : W(u, ly, off + out);
      for (let f = 0; f < floors; f++) for (let k = 0; k < cols; k++) {
        const u = -len / 2 + 0.2 + step * (k + 0.5), ly = 1.35 + f * 2.3;
        if (f === 0 && k === door) { const p = at(u, 1.05, 0.06); put('pane', p[0], p[1], p[2], 1.0, 2.1, 1, p2(['#4a3324', '#5a3a2a', '#2f4a5a', '#6b3a2e']), fy); continue; }
        if (R2() < 0.08) continue;
        if (framed) { const p = at(u, ly, 0.05); put('pane', p[0], p[1], p[2], 1.08, 1.7, 1, FRAME, fy); }
        const p = at(u, ly, 0.08); put('pane', p[0], p[1], p[2], 0.8, 1.38, 1, GLASS, fy);
        if (shut) for (const sd of [-0.6, 0.6]) { const q = at(u + sd, ly, 0.07); put('pane', q[0], q[1], q[2], 0.36, 1.4, 1, shut, fy); }
        if (boxes && f > 0) { const q = at(u, ly - 0.72, 0.22); put('box', q[0], q[1] - 0.25, q[2], 1.1, 0.4, 0.5, p2(BLOOM), fy); }
        if (R2() < lit) { const q = at(u, ly, 0.2); lights.push(q); }
      }
      // a balcony across part of the face on the first floor, its rail dark iron, sometimes spilling with plants
      if (floors > 1 && R2() < 0.38) {
        const u = r2(-len * 0.15, len * 0.15), bl = Math.min(len * 0.6, r2(2.2, 4)), ly = 2.55 + 2.6 * Math.floor(R2() * (floors - 1));
        const sl = at(u, ly, 0.5), rl = at(u, ly + 0.45, 1.0); put('box', sl[0], sl[1], sl[2], lx0 ? 1.0 : bl, 0.16, lx0 ? bl : 1.0, '#cdbf9f', ry);
        put('box', rl[0], rl[1], rl[2], lx0 ? 0.08 : bl, 0.75, lx0 ? bl : 0.08, '#2a2522', ry);
        if (R2() < 0.6) for (let i = 0; i < 3; i++) { const q = at(u + r2(-bl / 2, bl / 2), ly + 0.6, 0.85); const sc = r2(0.35, 0.6); put('blob', q[0], q[1], q[2], sc, sc * 0.8, sc, R2() < 0.5 ? p2(BLOOM) : p2(LEAF)); }
      }
      // climbing vines: a column of leafy clumps up the wall, some flowering
      if (R2() < 0.36) {
        const u = r2(-len * 0.4, len * 0.4), hi = h * r2(0.45, 0.95), flower = R2() < 0.4;
        for (let ly = 0.4; ly < hi; ly += r2(0.55, 0.9)) { const sp = 0.4 + ly / hi * 0.9, q = at(u + r2(-sp, sp), ly, 0.12); const sc = r2(0.6, 1.1); put('blob', q[0], q[1], q[2], lx0 ? sc * 0.35 : sc, sc, lx0 ? sc : sc * 0.35, flower && R2() < 0.55 ? p2(BLOOM) : p2(LEAF), ry); }
      }
    }
    if (kind !== 'flat' && R2() < 0.5) { const q = W(r2(-w * 0.3, w * 0.3), h + 0.2, r2(-d * 0.3, d * 0.3)); put('box', q[0], q[1], q[2], 0.6, 1.9, 0.6, R2() < 0.5 ? wc : '#8a5040', ry); }
    if (kind === 'flat' && R2() < 0.55) for (let i = 0; i < 3; i++) { const q = W(r2(-w * 0.35, w * 0.35), h + 0.45, r2(-d * 0.35, d * 0.35)); put('cyl', q[0], q[1], q[2], 0.5, 0.5, 0.5, '#a8603e'); const sc = r2(0.4, 0.8); put('blob', q[0], q[1] + 0.5 + sc * 0.7, q[2], sc, sc, sc, R2() < 0.3 ? p2(BLOOM) : p2(LEAF)); }
  }

  // ---------- the fine work on the big towers ----------
  // a stepped plinth, string courses at every stage, a cornice, quoins at the corners, pilaster strips, a slit
  // window at each stage and arched belfry openings at the top (with a balcony), weathering stains, sometimes a
  // clock face on every side, battlements and a trail of ivy. Everything goes in the shared batches.
  const shade = (c, k) => { const v = lin(c).multiplyScalar(k); v.r = Math.min(1, v.r); v.g = Math.min(1, v.g); v.b = Math.min(1, v.b); return v; };
  const OPEN = '#1f252b';
  // a point on face f (0 south +z, 1 east +x, 2 north, 3 west) of a square block: u along the face, out from it
  const onFace = (x, z, half, f) => { const yaw = f * Math.PI / 2, sn = Math.sin(yaw), c = Math.cos(yaw); return { yaw, at: (u, y, out) => [x + sn * (half + out) + c * u, y, z + c * (half + out) - sn * u] }; };
  function arch(F, u, y, wd, ht, out, col) { const p = F.at(u, y, out), q = F.at(u, y + ht / 2, out); put('pane', p[0], p[1], p[2], wd, ht, 1, col, F.yaw); put('disc', q[0], q[1], q[2], wd, wd, 1, col, F.yaw); }
  function towerDetail(x, y, z, w, h, wall, o = {}) {
    const dark = shade(wall, 0.78), light = shade(wall, 1.1), stain = shade(wall, 0.66);
    put('box', x, y - 1, z, w * 1.16, 2.6, w * 1.16, dark); put('box', x, y + 1.6, z, w * 1.08, 0.35, w * 1.08, light);         // plinth
    const stage = Math.max(3, Math.min(4.2, h / 6)), bel = h - stage * 1.15;
    for (let yy = stage + 1.5; yy < bel - 0.5; yy += stage) put('box', x, y + yy, z, w * 1.07, 0.3, w * 1.07, light);             // string courses
    put('box', x, y + bel - 0.4, z, w * 1.14, 0.45, w * 1.14, light);                                                              // the belfry ledge
    put('box', x, y + h - 0.8, z, w * 1.12, 0.5, w * 1.12, light); put('box', x, y + h - 0.35, z, w * 1.18, 0.3, w * 1.18, dark); // cornice
    // quoins: long and short stones alternating up every corner
    for (let k = 0, yy = 2.2; yy < h - 1.2; k++, yy += 0.85) for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const a = (k + (sx * sz > 0 ? 0 : 1)) % 2; put('box', x + sx * (w / 2 - (a ? 0.3 : 0.2)), y + yy, z + sz * (w / 2 - (a ? 0.2 : 0.3)), a ? 0.62 : 0.42, 0.4, a ? 0.42 : 0.62, light); }
    for (let f = 0; f < 4; f++) {
      const F = onFace(x, z, w / 2, f);
      // pilaster strips framing each face, and a recessed panel between them
      for (const u of [-w * 0.3, w * 0.3]) { const p = F.at(u, y + (bel + 2) / 2, 0.08); put('box', p[0], p[1] - (bel - 2) / 2, p[2], f % 2 ? 0.22 : 0.3, bel - 2, f % 2 ? 0.3 : 0.22, light, 0); }
      const pp = F.at(0, y + (bel + 2.2) / 2, 0.03); put('pane', pp[0], pp[1], pp[2], w * 0.5, bel - 3, 1, dark, F.yaw);
      // stone coursing: fine mortar joints every course, with staggered upright joints, so the masonry reads as blocks
      const joint = shade(wall, 0.86);
      for (let k = 0, yy = 2.4; yy < h - 1.3; k++, yy += 0.62) { const jp = F.at(0, y + yy, 0.025); put('pane', jp[0], jp[1], jp[2], w * 0.97, 0.06, 1, joint, F.yaw);
        if (w > 3.5) for (let u = -w / 2 + (k % 2 ? 0.55 : 1.1); u < w / 2 - 0.3; u += 1.1) { const vp = F.at(u, y + yy + 0.31, 0.025); put('pane', vp[0], vp[1], vp[2], 0.06, 0.62, 1, joint, F.yaw); } }
      // a slit window at each stage
      for (let yy = stage + 0.2; yy < bel - stage * 0.6; yy += stage) arch(F, 0, y + yy, Math.max(0.35, w * 0.1), stage * 0.38, 0.06, OPEN);
      // belfry: two (or one, on a slim tower) arched openings with a rail across them
      const n = w > 3.5 ? 2 : 1, ow = w * (n > 1 ? 0.26 : 0.42), oh = stage * 0.62;
      for (let i = 0; i < n; i++) arch(F, n > 1 ? (i - 0.5) * w * 0.4 : 0, y + bel + oh * 0.45, ow, oh, 0.06, OPEN);
      const rl = F.at(0, y + bel + 0.25, 0.28); put('box', rl[0], rl[1], rl[2], f % 2 ? 0.1 : w * 0.95, 0.5, f % 2 ? w * 0.95 : 0.1, '#2a2522', 0);
      // a clock face below the belfry
      if (o.clock) { const c = F.at(0, y + bel - stage * 0.55, 0.07), d = Math.min(w * 0.6, 3.2); put('disc', c[0], c[1], c[2], d * 1.15, d * 1.15, 1, '#3a3028', F.yaw); const c2 = F.at(0, y + bel - stage * 0.55, 0.1); put('disc', c2[0], c2[1], c2[2], d, d, 1, '#f2ece0', F.yaw);
        const hd = F.at(0.08 * d, y + bel - stage * 0.55 + 0.18 * d, 0.13); put('pane', hd[0], hd[1], hd[2], 0.07 * d, 0.42 * d, 1, '#1f1a16', F.yaw + Math.PI / 2 * 0 ); const hm = F.at(0.18 * d, y + bel - stage * 0.55, 0.13); put('pane', hm[0], hm[1], hm[2], 0.36 * d, 0.06 * d, 1, '#1f1a16', F.yaw); }
      // weathering: darker streaks below the ledges and a damp band near the ground
      for (let i = 0; i < 3; i++) { const u = r2(-w * 0.35, w * 0.35), sh = r2(1, 3.5), sy = R2() < 0.5 ? r2(2.4, 5) : r2(stage + 1, bel - 1), p = F.at(u, y + sy, 0.05); put('pane', p[0], p[1] - sh / 2, p[2], r2(0.3, 0.8), sh, 1, stain, F.yaw); }
    }
    // battlements
    if (o.cren) for (let f = 0; f < 4; f++) { const F = onFace(x, z, w * 0.56, f), n = Math.max(3, Math.round(w / 0.9)); for (let i = 0; i < n; i += 2) { const u = -w * 0.56 + (i + 0.5) * (w * 1.12 / n), p = F.at(u, y + h, -0.15); put('box', p[0], p[1], p[2], 0.6, 0.9, 0.6, light, 0); } }
    // ivy trailing up one or two faces
    for (let f = 0; f < 4; f++) if (R2() < 0.6) { const F = onFace(x, z, w / 2, f); let u = r2(-w * 0.3, w * 0.3); const top = h * r2(0.35, 0.8);
      for (let yy = 0.5; yy < top; yy += r2(0.4, 0.75)) { u = Math.max(-w * 0.45, Math.min(w * 0.45, u + r2(-0.5, 0.5))); const sc = r2(0.5, 0.95) * (1.3 - yy / top * 0.6), p = F.at(u, y + yy, 0.15); put('blob', p[0], p[1], p[2], f % 2 ? sc * 0.35 : sc, sc, f % 2 ? sc : sc * 0.35, p2(LEAF)); } }
    if (o.flag) { put('cyl', x, y + h, z, 0.15, 6, 0.15, '#2a2522'); put('pane', x + 1.1, y + h + 4.9, z, 2.2, 1.3, 1, o.flag, 0); put('pane', x + 1.1, y + h + 4.9, z, 2.2, 1.3, 1, o.flag, Math.PI); }
  }
  // a run of buttresses, lancet windows and a rose window on a long hall
  function hallDetail(x, y, z, w, d, h, wall, o = {}) {
    const light = shade(wall, 1.1), dark = shade(wall, 0.8);
    put('box', x, y + h - 0.2, z, w * 1.04, 0.45, d * 1.02, light); put('box', x, y + 0.6, z, w * 1.05, 1.4, d * 1.03, dark);
    for (const f of [1, 3]) { const F = onFace(x, z, w / 2, f), n = Math.floor(d / 4.2);
      for (let i = 0; i < n; i++) { const u = -d / 2 + (i + 0.5) * d / n;
        if (o.buttress) { const b = F.at(u - d / n / 2 + 0.3, y + h * 0.42, 0.5); put('box', b[0], b[1] - h * 0.42, b[2], 1.1, h * 0.85, 0.8, light, 0); const bt = F.at(u - d / n / 2 + 0.3, y + h * 0.85, 0.5); put('spire', bt[0], bt[1], bt[2], 0.9, 1.6, 0.9, light); }
        if (o.arcade) { arch(F, u, y + 2.3, d / n * 0.55, 3.2, 0.05, OPEN); arch(F, u, y + h * 0.64, d / n * 0.3, 2.0, 0.05, OPEN); }
        else arch(F, u, y + h * 0.42, 1.2, h * 0.38, 0.06, '#33475a');
      }
    }
    if (o.rose) { const F = onFace(x, z, d / 2, 2), p = F.at(0, y + h * 0.66, 0.06); put('disc', p[0], p[1], p[2], w * 0.5, w * 0.5, 1, light, F.yaw); const q = F.at(0, y + h * 0.66, 0.09); put('disc', q[0], q[1], q[2], w * 0.38, w * 0.38, 1, '#5a3a5a', F.yaw); }
    if (o.arcade) for (const f of [0, 2]) { const F = onFace(x, z, d / 2, f), n = Math.floor(w / 4.2); for (let i = 0; i < n; i++) arch(F, -w / 2 + (i + 0.5) * w / n, y + 2.3, w / n * 0.55, 3.2, 0.05, OPEN); }
  }
  function tower(x, z, w, h, cap, wall, capC, o = {}) {
    const y = height(x, z) - 0.3; put('box', x, y - 4, z, w, h + 4, w, wall);
    if (!o.far) towerDetail(x, y, z, w, h, wall, o);
    put('box', x, y + h, z, w * 1.15, 0.6, w * 1.15, wall);
    if (cap === 'spire') put('spire', x, y + h + 0.6, z, w * 1.05, w * 3.2, w * 1.05, capC);
    else if (cap === 'dome') put('dome', x, y + h + 0.6, z, w * 1.1, w * 1.1, w * 1.1, capC);
    else if (cap === 'onion') put('onion', x, y + h + 0.6, z, w * 1.1, w * 1.2, w * 1.1, capC);
    else put('hip', x, y + h + 0.6, z, w * 1.2, w * 1.0, w * 1.2, capC);
    lights.push([x + w * 0.56, y + h * 0.8, z]);
    return y + h;
  }

  // a tree in a garden or street: a round crown on a trunk, a dark cypress, a palm or a flowering tree
  function cityTree(x, z, k) {
    if (inCity(x, z) < 0.5) return; const y = height(x, z) - 0.2, r = R2();
    if (r < 0.4) { const s = r2(1.4, 2.4) * k; put('cyl', x, y, z, 0.35, 2.2 * k, 0.35, '#5a4634'); put('blob', x, y + 2.2 * k + s * 0.7, z, s, s * 0.85, s, p2(LEAF)); if (R2() < 0.5) put('blob', x + s * 0.5, y + 2.2 * k + s * 1.1, z - s * 0.3, s * 0.7, s * 0.6, s * 0.7, p2(LEAF)); }
    else if (r < 0.7) { const s = r2(0.8, 1.2) * k; put('cone', x, y - 0.3, z, 1.1 * s, 7 * s, 1.1 * s, '#203a22'); }
    else if (r < 0.85) PALMS.push([x, y, z, r2(0.7, 1) * k, r2(-0.25, 0.25), R2() * 6.28]);
    else { const s = r2(1.2, 1.9) * k; put('cyl', x, y, z, 0.3, 1.8 * k, 0.3, '#5a4634'); put('blob', x, y + 1.8 * k + s * 0.6, z, s, s * 0.8, s, p2(['#c94a8a', '#e0b23a', '#d9a5c0', '#b8327a'])); }
  }

  // the city: streets on a loose grid climbing the hill, taller merchants' houses along the waterfront
  function city() {
    const S = 7.2;
    for (let ix = 0; ix < 40; ix++) for (let iz = 0; iz < 50; iz++) {
      const bx = QX + 18 + ix * S, bz = 26 - iz * S;
      if (ix % 4 === 3 || iz % 5 === 4) { if (R2() < 0.3) cityTree(bx + r2(-1, 1), bz + r2(-1, 1), 0.7); continue; }   // streets, some lined with trees
      const x = bx + rr(-0.9, 0.9) + Math.sin(bz * 0.03) * 4, z = bz + rr(-0.9, 0.9), k = inCity(x, z);
      if (k < 0.5 || R() > 0.25 + 0.75 * k * sm(340, 140, x)) continue;
      if (fbm(x * 0.03 + 1.7, z * 0.03) > 0.22) { for (let i = 0, n = 1 + Math.floor(R2() * 3); i < n; i++) cityTree(x + r2(-3, 3), z + r2(-3, 3), 1); continue; }   // gardens and squares
      const hgt = height(x, z); if (hgt > 95) continue;
      const nearQ = sm(QX + 60, QX + 20, x), w = rr(4.2, 6.4), d = rr(4.2, 6.4), h = rr(3.4, 6.5) + nearQ * rr(2, 6);
      house(x, z, w, d, h, rr(-0.08, 0.08) + (R() < 0.1 ? 0.4 : 0));
    }
    // the far town across the bay, small and hazy
    for (let i = 0; i < 260; i++) {
      const x = rr(-40, 380), dz = rr(4, 75), z = northZ(x) - dz;
      if (inFar(x, z) < 0.4 || height(x, z) > 60) continue;
      house(x, z, rr(3.5, 6), rr(3.5, 6), rr(3, 6.5), rr(-0.3, 0.3), { far: true });
    }
    for (const [x, c] of [[40, 'spire'], [120, 'dome'], [210, 'hip'], [300, 'spire']]) { const z = northZ(x) - 26; tower(x, z, 3, rr(12, 18), c, '#d9ccb0', c === 'dome' ? '#6aa894' : '#7a5040', { far: true }); }
  }

  // the landmarks: a cathedral spire, a gold-domed hall with twin towers, a pagoda, a bell tower,
  // slender towers with onion caps, a fortress on the crest and windmills turning on the skyline
  function landmarks() {
    const L = [];
    // cathedral
    { const x = 150, z = -205, y = height(x, z) - 0.3; put('box', x, y - 5, z, 11, 17, 26, '#cbbd9e'); put('gable', x, y + 12, z, 11.6, 6, 26.6, '#5b5f66'); hallDetail(x, y, z, 11, 26, 12, '#cbbd9e', { buttress: true, rose: true });
      tower(x, z + 15, 6, 26, 'spire', '#cbbd9e', '#5b5f66', { cren: true, clock: true }); for (let i = -1; i <= 1; i++) lights.push([x - 5.6, y + 6, z + i * 7]); }
    // the gold dome
    { const x = 118, z = -120, y = height(x, z) - 0.3; put('box', x, y - 5, z, 18, 14, 18, '#e6dcc6'); put('cyl', x, y + 9, z, 11, 4, 11, '#e6dcc6'); put('dome', x, y + 13, z, 12, 12, 12, '#d6b04e'); hallDetail(x, y, z, 18, 18, 9, '#e6dcc6', { arcade: true });
      put('cyl', x, y + 12.7, z, 11.8, 0.5, 11.8, '#f2ece0'); put('cyl', x, y + 8.8, z, 11.6, 0.4, 11.6, '#f2ece0');
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, wx = x + Math.sin(a) * 5.55, wz = z + Math.cos(a) * 5.55, ux = x + Math.sin(a) * 5.62, uz = z + Math.cos(a) * 5.62; put('pane', wx, y + 10.8, wz, 0.9, 1.9, 1, OPEN, a); put('disc', ux, y + 11.75, uz, 0.9, 0.9, 1, OPEN, a); }
      for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { put('cyl', x + sx * 8.6, y + 9, z + sz * 8.6, 1.4, 2.4, 1.4, '#e6dcc6'); put('onion', x + sx * 8.6, y + 11.4, z + sz * 8.6, 1.5, 1.6, 1.5, '#d6b04e'); }
      put('spire', x, y + 18.5, z, 0.8, 4, 0.8, '#d6b04e'); tower(x - 12, z - 9, 2.6, 26, 'onion', '#e6dcc6', '#d6b04e'); tower(x + 12, z + 9, 2.6, 26, 'onion', '#e6dcc6', '#d6b04e'); }
    // pagoda of five tiers
    { const x = 210, z = -262, y0 = height(x, z) - 0.3; let y = y0, w = 10;
      for (let i = 0; i < 5; i++) { put('box', x, y - (i ? 0 : 4), z, w * 0.62, 3.2 + (i ? 0 : 4), w * 0.62, '#b8563c'); put('flare', x, y + 3.2, z, w * 1.15, 1.6, w * 1.15, '#3f4a47'); lights.push([x + w * 0.32, y + 1.8, z]);
        for (let f = 0; f < 4; f++) { const F = onFace(x, z, w * 0.31, f); for (const u of [-w * 0.17, 0, w * 0.17]) { const p = F.at(u, y + 1.7, 0.04); put('pane', p[0], p[1], p[2], w * 0.09, 1.6, 1, u ? '#e9d9b0' : OPEN, F.yaw); }
          const rl = F.at(0, y + 0.5, 0.45); put('box', rl[0], rl[1], rl[2], f % 2 ? 0.08 : w * 0.7, 0.55, f % 2 ? w * 0.7 : 0.08, '#6a2a1e', 0); }
        for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) put('blob', x + sx * w * 0.55, y + 3.1, z + sz * w * 0.55, 0.22, 0.3, 0.22, '#c9a046'); y += 4.6; w *= 0.84; }
      put('spire', x, y + 0.2, z, 0.9, 5, 0.9, '#c9a046'); }
    // bell tower on the waterfront square, and two slim towers up the hill
    tower(QX + 22, -58, 4.5, 24, 'hip', '#d4c3a0', '#9a4f31', { clock: true, flag: '#b8322a' });
    tower(186, -150, 2.4, 22, 'onion', '#e9dfca', '#5f9e8a');
    tower(98, -252, 2.6, 20, 'spire', '#d9b98a', '#6a3f30');
    tower(240, -95, 3, 17, 'dome', '#efe6d4', '#4e7f9a', { cren: true });
    // a fortress with round towers on the crest
    { const cx = 286, cz = -185, r = 22, y = height(cx, cz) - 0.3;
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r * 0.8; put('cyl', x, height(x, z) - 4, z, 6, 20, 6, '#9c917c'); put('spire', x, height(x, z) + 17, z, 6.4, 4, 6.4, '#6a3f30');
        { const ty = height(x, z); put('cyl', x, ty + 15.2, z, 7, 0.6, 7, '#b0a48c'); for (let k = 0; k < 10; k++) { const b = k / 10 * Math.PI * 2; put('box', x + Math.sin(b) * 3.3, ty + 15.8, z + Math.cos(b) * 3.3, 0.9, 1.1, 0.9, '#b0a48c', b); if (k % 2) for (const sy of [5, 10]) put('pane', x + Math.sin(b) * 3.03, ty + sy, z + Math.cos(b) * 3.03, 0.3, 1.4, 1, OPEN, b); }
          put('cyl', x, ty - 3.5, z, 6.8, 2.2, 6.8, '#857a69'); }
        const a2 = (i + 0.5) / 8 * Math.PI * 2, mx = cx + Math.cos(a2) * r * 0.93, mz = cz + Math.sin(a2) * r * 0.74; put('box', mx, height(mx, mz) - 4, mz, 3, 15, 15.5, '#a59a84', -a2);
        { const wy = height(mx, mz) + 11, c = Math.cos(-a2), sn = Math.sin(-a2); for (let k = -3; k <= 3; k++) put('box', mx + sn * k * 2.1, wy, mz + c * k * 2.1, 3.2, 1.1, 0.9, '#b0a48c', -a2); } }
      put('box', cx, y - 4, cz, 12, 26, 12, '#a59a84'); put('box', cx, y + 22, cz, 13, 1, 13, '#a59a84'); lights.push([cx - 6.2, y + 14, cz]); towerDetail(cx, y, cz, 12, 22, '#a59a84', { cren: true, flag: '#2f5f8f' }); }
    // windmills on the skyline: a stone drum, a cap and four turning sails
    const sailG = new T.BoxGeometry(0.25, 7, 1.5); sailG.translate(0, 3.8, 0); const sailM = new T.MeshLambertMaterial({ color: lin('#efe3c8') });
    for (const [x, z] of [[262, -40], [318, -120], [252, -318]]) {
      const y = height(x, z) - 0.3; put('cyl', x, y - 3, z, 5, 13, 5, '#e4d8c0'); put('spire', x, y + 10, z, 5.4, 3, 5.4, '#7a5040');
      const hub = new T.Group(); hub.position.set(x - 3, y + 9.5, z); hub.rotation.y = -0.35;
      const rot = new T.Group(); hub.add(rot); for (let i = 0; i < 4; i++) { const s = new T.Mesh(sailG, sailM); s.rotation.x = i * Math.PI / 2; rot.add(s); }
      world.add(hub); anim.push(t => { rot.rotation.x = t * 0.6 + x; });
    }
    return L;
  }

  // ---------- the waterfront: the quay, moles, jetties, warehouses, cranes, stalls, cargo, lamps ----------
  function waterfront() {
    const stone = '#a89c84', stone2 = '#8f846f', wood = '#6b5038';
    put('box', QX + 6, -8, -105, 16, APRON + 8.1, 438, stone);                       // the quay apron and its wall
    put('box', QX - 0.6, APRON, -105, 1.2, 0.35, 438, stone2);                       // the coping stones
    // two stone moles and two timber jetties reaching into the harbour
    for (const z of [-128, -214]) { put('box', QX - 14, -8, z, 30, APRON + 8, 9, stone); put('box', QX - 29.5, -8, z, 3, APRON + 9.5, 10, stone2); lights.push([QX - 29.5, APRON + 4.8, z]); put('cyl', QX - 29.5, APRON + 1.5, z, 0.3, 3, 0.3, '#2a2622'); }
    for (const z of [-34, -268]) {
      put('box', QX - 13, 1.15, z, 26, 0.45, 4.2, '#7c6046');
      for (let i = 0; i <= 8; i++) for (const sd of [-1.8, 1.8]) put('cyl', QX - 1 - i * 3.1, -4, z + sd, 0.45, 5.4, 0.45, wood);
    }
    // the breakwater: a rubble mound and a paved top running out to the lighthouse
    put('box', (LH.x + QX) / 2 + 2, -8, BWZ, QX - LH.x + 4, 10.6, 9, stone2);
    for (let i = 0; i < 70; i++) { const x = rr(LH.x, QX + 10), s = rr(1.5, 3.4); put('rock', x, rr(-0.5, 1.2), BWZ + pick([-1, 1]) * rr(4.2, 6), s, s * 0.7, s, pick(['#857a69', '#6f665a', '#968a76']), R() * 6); }
    for (let i = 0; i < 16; i++) { const a = R() * 6.28, s = rr(2, 4); put('rock', LH.x + Math.cos(a) * 9, rr(-1, 0.8), BWZ + Math.sin(a) * 9, s, s * 0.7, s, '#7a7062', R() * 6); }
    put('cyl', LH.x, -6, LH.z, 15, 8.6, 15, stone2);
    // warehouses in a row along the back of the apron, gabled and colourful, with big doors
    for (let z = 30; z > -300; z -= rr(11, 17)) {
      if (Math.abs(z + 58) < 9 || Math.abs(z + 120) < 14) continue;     // the bell tower square, the harbour hall
      const d = rr(9, 13), h = rr(6, 10), x = QX + 12.5;
      put('box', x, -2, z, 7, h + 2 + APRON, d, pick(['#b86a45', '#c98f55', '#9c5a3c', '#d9b98a', '#a6b9c0', '#e4d2ad', '#8a5a44']));
      put('gable', x, APRON + h, z, 7.6, 3, d + 0.5, pick(ROOFS));
      put('box', x - 3.55, APRON + 1.6, z, 0.1, 3.2, d * 0.35, '#3a2a20');
      for (let f = 0; f < Math.floor((h - 1.5) / 2.6); f++) for (let k = 0; k < 4; k++) { const wz = z + (k - 1.5) * d * 0.22; if (f === 0 && Math.abs(k - 1.5) < 1) continue; put('pane', x - 3.56, APRON + 4.4 + f * 2.6, wz, 1.1, 1.7, 1, FRAME, -Math.PI / 2); put('pane', x - 3.6, APRON + 4.4 + f * 2.6, wz, 0.8, 1.4, 1, GLASS, -Math.PI / 2); if (R2() < 0.4) lights.push([x - 3.7, APRON + 4.4 + f * 2.6, wz]); }
      if (R2() < 0.6) put('box', x - 4.4, APRON + 3.4, z, 1.8, 0.12, d * 0.4, p2(['#c0392b', '#2f6f8f', '#3e7d4f', '#d6a43a']));
      lights.push([x - 3.6, APRON + h * 0.7, z + d * 0.3]);
    }
    // market stalls with striped awnings near the jetty and the bell tower square
    const AW = ['#c0392b', '#e8e2d4', '#2f6f8f', '#d6a43a', '#3e7d4f', '#9b3d6b'];
    for (let i = 0; i < 16; i++) { const z = (i < 8 ? -22 : -52) - (i % 8) * 4.2 + rr(-0.5, 0.5), x = QX + rr(3.5, 6); put('box', x, APRON, z, 3, 1.1, 3, '#7c6046'); put('gable', x, APRON + 2.2, z, 3.6, 0.9, 3.6, pick(AW), Math.PI / 2); for (const c of [-1.4, 1.4]) put('box', x + c, APRON, z + c, 0.15, 2.2, 0.15, '#3a2a20'); }
    // cargo: crates, bales and barrels stacked along the apron and the moles
    const CR = ['#8a6a48', '#7a5a3c', '#9c7a52', '#5f6f7a', '#7f3b2e', '#4f6a4a', '#b08a5a'];
    const stack = (x, z) => { const n = 1 + Math.floor(R() * 3); for (let k = 0; k < n; k++) { const s = rr(1.3, 2); put('box', x + rr(-0.3, 0.3), APRON + k * 1.7, z + rr(-0.3, 0.3), s, 1.7, s, pick(CR), rr(-0.3, 0.3)); } };
    for (let i = 0; i < 90; i++) { const z = rr(-300, 30); if (z > -60 && z < -18) continue; stack(QX + rr(2.5, 8.5), z); }
    for (const z of [-128, -214]) for (let i = 0; i < 10; i++) stack(QX - rr(4, 26), z + rr(-2.5, 2.5));
    for (let i = 0; i < 60; i++) put('cyl', QX + rr(2, 8.5), APRON, rr(-300, 30), 1.0, 1.3, 1.0, pick(['#6b4a2e', '#5a3e28', '#7a5a3a']));
    // bollards and quay lamps
    for (let z = 34; z > -300; z -= 9) { put('cyl', QX + 0.6, APRON, z, 0.6, 0.8, 0.6, '#2b2724'); }
    for (let z = 32; z > -300; z -= 15) { put('cyl', QX + 1.6, APRON, z, 0.22, 5, 0.22, '#25221f'); lights.push([QX + 1.6, APRON + 5.3, z]); }
    // palms and plane trees along the waterfront promenade
    for (let z = 28; z > -295; z -= rr(9, 16)) palm(QX + rr(9.5, 10.5), APRON, z, rr(0.8, 1.15));
    // flower beds at the palms' feet, and bunting strung between the quay lamps
    for (const p of PALMS) for (let i = 0; i < 3; i++) { const sc = r2(0.5, 0.9); put('blob', p[0] + r2(-1.2, 1.2), p[1] + sc * 0.5, p[2] + r2(-1.2, 1.2), sc, sc * 0.7, sc, R2() < 0.5 ? p2(BLOOM) : p2(LEAF)); }
    { const v = [], c = [], col = ['#c0392b', '#e0b23a', '#2f6f8f', '#e9dfca', '#3e7d4f', '#b8327a'].map(lin), line = [];
      for (let z0 = 32; z0 - 15 > -300; z0 -= 15) for (let i = 0; i < 12; i++) {
        const k = (i + 0.5) / 12, z = z0 - 15 * k, y = APRON + 5.2 - Math.sin(k * Math.PI) * 1.3, x = QX + 1.6, cc = col[((i + Math.round(z0 / 15)) % 6 + 6) % 6];
        v.push(x, y, z - 0.45, x, y, z + 0.45, x, y - 0.9, z); c.push(cc.r, cc.g, cc.b, cc.r, cc.g, cc.b, cc.r, cc.g, cc.b);
        if (i < 11) { const k2 = (i + 1.5) / 12; line.push(x, y, z, x, APRON + 5.2 - Math.sin(k2 * Math.PI) * 1.3, z0 - 15 * k2); }
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
      world.add(new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })));
      const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(line, 3)); world.add(new T.LineSegments(lg, new T.LineBasicMaterial({ color: lin('#2a221c'), fog: true }))); }
  }
  const PALMS = [];
  function palm(x, y, z, s) { PALMS.push([x, y, z, s, rr(-0.25, 0.25), R() * 6.28]); }
  function palmsMesh() {
    if (!PALMS.length) return;
    const trunk = new T.CylinderGeometry(0.22, 0.34, 9, 6, 4); trunk.translate(0, 4.5, 0);
    const fr = []; for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); const tip = [c * 4.2, -1.6, s * 4.2], mid = [c * 2.2, 0.6, s * 2.2], sx = -s * 0.7, sz = c * 0.7; fr.push(0, 0, 0, mid[0] + sx, mid[1], mid[2] + sz, tip[0], tip[1], tip[2], 0, 0, 0, tip[0], tip[1], tip[2], mid[0] - sx, mid[1], mid[2] - sz); }
    const crown = new T.BufferGeometry(); crown.setAttribute('position', new T.Float32BufferAttribute(fr, 3)); crown.computeVertexNormals(); crown.translate(0, 9, 0);
    const mT = new T.InstancedMesh(trunk, new T.MeshLambertMaterial({ color: lin('#6b5a44') }), PALMS.length), mC = new T.InstancedMesh(crown, new T.MeshLambertMaterial({ color: lin('#3e5a2a'), side: T.DoubleSide }), PALMS.length);
    const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), sv = new T.Vector3(), v = new T.Vector3();
    PALMS.forEach((p, i) => { v.set(p[0], p[1], p[2]); sv.setScalar(p[3]); q.setFromEuler(e.set(p[4], p[5], p[4] * 0.5)); m.compose(v, q, sv); mT.setMatrixAt(i, m); mC.setMatrixAt(i, m); });
    world.add(mT, mC);
  }

  // trees on the hills around the city and on the far shore: cypresses and round crowns
  function trees(count) {
    const cone = SHAPES.cone(), ball = SHAPES.ball();
    const mC = new T.InstancedMesh(cone, new T.MeshLambertMaterial({ color: lin('#203a22') }), count), mB = new T.InstancedMesh(ball, new T.MeshLambertMaterial({ color: lin('#3a552c') }), count);
    const m = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3(), v = new T.Vector3();
    let a = 0, b = 0, tries = 0;
    while ((a < count || b < count) && tries++ < count * 40) {
      const x = rr(QX + 14, 700), z = rr(-900, 60), y = height(x, z);
      if (y < WATER + 3 || y > 110) continue;
      const city = inCity(x, z), far = inFar(x, z);
      if (R() < city * 0.88 || R() < far * 0.7) continue;
      if (fbm(x * 0.02 + 5, z * 0.02, 3) < -0.12 && city < 0.1) continue;
      const big = 0.8 + R() * 0.7;
      if (R() < 0.55 && a < count) { s.set(1.3 * big, 7.5 * big, 1.3 * big); v.set(x, y - 0.4, z); m.compose(v, q, s); mC.setMatrixAt(a++, m); }
      else if (b < count) { s.set(2.4 * big, 2.2 * big, 2.4 * big); v.set(x, y - 0.6, z); m.compose(v, q, s); mB.setMatrixAt(b++, m); }
    }
    mC.count = a; mB.count = b;
    return [mC, mB];
  }

  // soft round textures, drawn once on a canvas: a glow for lamps and a puff for smoke and mist
  function softTex(inner, outer) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, inner); gr.addColorStop(0.4, outer); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
  }
  let GLOW, PUFF;
  function glow(size, color, max = 1) {
    const m = new T.SpriteMaterial({ map: GLOW, color: lin(color), transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0 });
    nightMats.push([m, max]); const s = new T.Sprite(m); s.scale.setScalar(size); return s;
  }

  // ---------- the Meshy models (js/port-models.js), with hand-built stand-ins if they can't be read ----------
  const MODEL = {};
  function loadModels() {
    if (typeof PORT_MODELS === 'undefined' || typeof MODELS3D === 'undefined' || !MODELS3D.parse) return;
    for (const k in PORT_MODELS) {
      try { const b = atob(PORT_MODELS[k]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); MODEL[k] = MODELS3D.parse(u.buffer); } catch (e) { console.warn('port model', k, e); }
    }
  }
  const modelMat = () => new T.MeshLambertMaterial({ vertexColors: true });
  // a model scaled so its longest footprint side is `len`, its bow turned to +z (the Meshy ships come bow to -x)
  function modelMesh(key, len, yaw = 0) {
    const g = MODEL[key]; if (!g) return null;
    const m = new T.Mesh(g, modelMat()); m.scale.setScalar(len); m.rotation.y = yaw; const o = new T.Group(); o.add(m); return o;
  }

  // ---------- ships ----------
  // a hull from a segmented box: pointed bow at +z, a fuller stern, sheer rising at both ends, a coloured band
  const HULLS = {};
  function hullGeo(kind) {
    if (HULLS[kind]) return HULLS[kind];
    const g = new T.BoxGeometry(1, 1, 1, 4, 3, 12), p = g.attributes.position, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const bow = z > 0 ? Math.sqrt(Math.max(0, 1 - (z / 0.5) ** 2.2)) : 1 - (-z / 0.5) ** 6 * 0.25;
      x *= bow * (0.45 + 0.55 * (y + 0.5)); y += (2 * z) ** 2 * (kind === 'junk' ? 0.35 : 0.14) + (z < -0.3 ? 0.12 : 0);
      p.setXYZ(i, x, y, z);
    }
    g.computeVertexNormals(); g.translate(0, 0.2, 0); return (HULLS[kind] = g);
  }
  const SAILC = ['#efe6d2', '#e9dcc0', '#f3eee2', '#d9c9a6'];
  function sailQuad(w, h, bulge, color) {
    const g = new T.PlaneGeometry(w, h, 4, 3), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) / w * 2, y = p.getY(i) / h * 2; p.setZ(i, bulge * (1 - x * x) * (1 - 0.4 * y * y)); }
    g.computeVertexNormals(); return new T.Mesh(g, new T.MeshLambertMaterial({ color: lin(color), side: T.DoubleSide }));
  }
  function tri(a, b, c, color) {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...c], 3)); g.computeVertexNormals();
    return new T.Mesh(g, new T.MeshLambertMaterial({ color: lin(color), side: T.DoubleSide }));
  }
  const spar = (len, r, color) => { const m = new T.Mesh(new T.CylinderGeometry(r, r * 1.2, len, 5), new T.MeshLambertMaterial({ color: lin(color) })); return m; };
  function flag(color) {
    const g = new T.PlaneGeometry(1.8, 1.1, 4, 1); g.translate(0.9, 0, 0);
    const m = new T.Mesh(g, new T.MeshLambertMaterial({ color: lin(color), side: T.DoubleSide })); m.rotation.y = rr(-0.8, 0.1); return m;
  }
  const FLAGS = ['#b8322a', '#2f5f8f', '#e0b23a', '#2f7a4a', '#efe6d4', '#7a2f5f', '#d8642a'];
  // kinds: tall (square-rigged), brig, schooner (fore-and-aft), junk (battened), dhow (lateen), sloop, steamer, row
  function ship(kind, len) {
    const g = new T.Group(), dark = pick(['#3c2b1e', '#2a2724', '#4a3524', '#23303a', '#5a2f24']), band = pick(['#c9a046', '#e9dfca', '#b8322a', '#2f5f8f', '#d9b98a']);
    const beam = len * (kind === 'junk' ? 0.3 : kind === 'row' ? 0.36 : kind === 'steamer' ? 0.2 : 0.26), depth = len * (kind === 'row' ? 0.14 : 0.16);
    const hull = new T.Mesh(hullGeo(kind === 'junk' ? 'junk' : 'std'), new T.MeshLambertMaterial({ color: lin(dark) })); hull.scale.set(beam, depth, len); g.add(hull);
    const bandM = new T.Mesh(hullGeo(kind === 'junk' ? 'junk' : 'std'), new T.MeshLambertMaterial({ color: lin(band) })); bandM.scale.set(beam * 1.02, depth * 0.18, len * 0.985); bandM.position.y = depth * 0.42; g.add(bandM);
    const deck = new T.Mesh(new T.BoxGeometry(beam * 0.8, 0.15, len * 0.78), new T.MeshLambertMaterial({ color: lin('#8a6c4a') })); deck.position.set(0, depth * 0.68, -len * 0.04); g.add(deck);
    const top = depth * 0.72, sc = pick(SAILC), mast = '#4a3524';
    const tops = [];
    const addMast = (z, h, sails) => {
      tops.push([z, top + h]);
      const m = spar(h, len * 0.009 + 0.05, mast); m.position.set(0, top + h / 2, z); g.add(m);
      sails(z, h); const f = flag(pick(FLAGS)); f.position.set(0, top + h + 0.4, z); f.scale.setScalar(len / 26); g.add(f);
    };
    if (kind === 'tall' || kind === 'brig') {
      const ms = kind === 'tall' ? [[0.27, 0.86], [0.0, 1.0], [-0.27, 0.78]] : [[0.18, 0.92], [-0.18, 0.84]];
      for (const [zf, hf] of ms) addMast(zf * len, len * 0.95 * hf, (z, h) => {
        for (let k = 0; k < 3; k++) { const w = len * (0.34 - k * 0.06) * hf, sh = h * 0.22, s = sailQuad(w, sh, len * 0.03, sc); s.position.set(0, top + h * (0.3 + k * 0.24), z + 0.2); g.add(s);
          const y = spar(w * 1.08, 0.08, mast); y.rotation.z = Math.PI / 2; y.position.set(0, top + h * (0.3 + k * 0.24) + sh / 2, z); g.add(y); }
      });
      g.add(tri([0, top + 1, len * 0.75], [0, top + len * 0.7, len * 0.27], [0, top + 1.5, len * 0.3], sc));
      const bs = spar(len * 0.35, 0.12, mast); bs.rotation.x = Math.PI / 2 - 0.25; bs.position.set(0, top + 1, len * 0.58); g.add(bs);
      const sc2 = new T.Mesh(new T.BoxGeometry(beam * 0.9, depth * 0.6, len * 0.18), new T.MeshLambertMaterial({ color: lin(dark) })); sc2.position.set(0, top + depth * 0.2, -len * 0.4); g.add(sc2);
    } else if (kind === 'schooner' || kind === 'sloop') {
      const ms = kind === 'schooner' ? [0.16, -0.14] : [0.08];
      for (const zf of ms) addMast(zf * len, len * 0.9, (z, h) => { const s = tri([0, top + 1, z - 0.3], [0, top + h * 0.97, z - 0.3], [0, top + 1, z - len * 0.36], sc); g.add(s); });
      g.add(tri([0, top + 0.6, len * 0.62], [0, top + len * 0.82, len * 0.1], [0, top + 1, len * 0.12], sc));
    } else if (kind === 'junk') {
      const red = pick(['#a8452f', '#8f3a2a', '#b8693e', '#7a4a32']);
      for (const [zf, hf] of [[0.22, 0.7], [0, 0.9], [-0.25, 0.6]]) addMast(zf * len, len * hf, (z, h) => {
        const w = h * 0.55, s = sailQuad(w, h * 0.75, len * 0.015, red); s.rotation.y = Math.PI / 2 - 0.35; s.position.set(0, top + h * 0.52, z - w * 0.25); g.add(s);
        for (let k = 0; k < 5; k++) { const b = spar(w * 1.05, 0.06, '#3a2a20'); b.rotation.z = Math.PI / 2; b.rotation.y = Math.PI / 2 - 0.35; b.position.set(0, top + h * (0.18 + k * 0.17), z - w * 0.25); g.add(b); }
      });
      const st2 = new T.Mesh(new T.BoxGeometry(beam * 0.95, depth * 0.8, len * 0.2), new T.MeshLambertMaterial({ color: lin(dark) })); st2.position.set(0, top + depth * 0.3, -len * 0.38); g.add(st2);
    } else if (kind === 'dhow') {
      addMast(len * 0.12, len * 0.6, (z, h) => { const s = tri([0, top + 0.8, len * 0.5], [0, top + h * 1.45, -len * 0.4], [0, top + 0.6, -len * 0.1], sc); g.add(s); const y = spar(len * 1.05, 0.08, mast); y.position.set(0, top + h * 0.95, len * 0.05); y.rotation.x = Math.PI / 2 - 0.62; g.add(y); });
    } else if (kind === 'steamer') {
      const house = new T.Mesh(new T.BoxGeometry(beam * 0.8, depth * 1.1, len * 0.3), new T.MeshLambertMaterial({ color: lin('#ece6d8') })); house.position.set(0, top + depth * 0.55, -len * 0.05); g.add(house);
      const fun = new T.Mesh(new T.CylinderGeometry(beam * 0.17, beam * 0.19, len * 0.2, 10), new T.MeshLambertMaterial({ color: lin(pick(['#b8322a', '#d8642a', '#2a2724', '#c9a046'])) })); fun.position.set(0, top + depth * 1.1 + len * 0.1, -len * 0.03); fun.rotation.x = -0.12; g.add(fun);
      g.userData.funnel = new T.Vector3(0, top + depth * 1.1 + len * 0.21, -len * 0.05);
      for (const z of [0.3, -0.32]) { const m = spar(len * 0.3, 0.1, mast); m.position.set(0, top + len * 0.15, z * len); g.add(m); }
    }
    shipDetail(g, kind, len, beam, depth, top, band);
    bakeGroup(g);
    rigging(g, kind, len, beam, top, tops);
    if (kind !== 'row' && kind !== 'steamer') g.userData.lantern = new T.Vector3(0, top + 1.5, -len * 0.47);
    if (kind === 'steamer') g.userData.lantern = new T.Vector3(0, top + depth * 1.2, len * 0.1);
    return g;
  }

  // the finer work on a hand-built ship: gunports, rails, deck cargo, crew, and on a steamer portholes and lifeboats
  function shipDetail(g, kind, len, beam, depth, top, band) {
    const M = (geo, col, x, y, z, sx, sy, sz) => { const m = new T.Mesh(geo, new T.MeshLambertMaterial({ color: lin(col) })); m.position.set(x, y, z); m.scale.set(sx, sy, sz); g.add(m); return m; };
    const B = new T.BoxGeometry(1, 1, 1), hx = (zf, yf) => beam * 0.5 * (zf > 0 ? Math.sqrt(Math.max(0, 1 - (2 * zf) ** 2.2)) : 1 - (2 * -zf) ** 6 * 0.25) * (0.45 + 0.55 * (yf + 0.5));
    if (kind === 'row') return;
    if (kind === 'tall' || kind === 'brig') for (const sd of [-1, 1]) for (let zf = -0.3; zf <= 0.3; zf += 0.075) { const y = depth * (0.2 + 0.22 + (2 * zf) ** 2 * 0.14); M(B, '#1a1512', sd * (hx(zf, 0.22) + 0.03), y, zf * len, 0.12, len * 0.022, len * 0.028); }
    if (kind === 'steamer') {
      for (const sd of [-1, 1]) { for (let zf = -0.36; zf <= 0.36; zf += 0.06) M(B, '#1a1512', sd * (hx(zf, 0.1) + 0.03), depth * 0.42, zf * len, 0.1, len * 0.014, len * 0.014);
        M(B, '#efe9dc', sd * beam * 0.33, top + depth * 1.18, -len * 0.06, beam * 0.16, len * 0.025, len * 0.12); }
      for (const sd of [-1, 1]) for (let zf = -0.15; zf <= 0.08; zf += 0.045) M(B, '#29323c', sd * beam * 0.405, top + depth * 0.75, zf * len, 0.06, depth * 0.22, len * 0.022);
    }
    // rails along both sides
    for (const sd of [-1, 1]) M(B, band, sd * beam * 0.4, top + 0.45, -len * 0.04, 0.08, 0.08, len * 0.72);
    // deck cargo and a few hands at work
    for (let i = 0; i < 3; i++) { const z = r2(-0.25, 0.25) * len; M(R2() < 0.5 ? new T.CylinderGeometry(0.5, 0.5, 1, 8) : B, p2(['#6b4a2e', '#8a6a48', '#5f6f7a']), r2(-0.2, 0.2) * beam, top + 0.35, z, len * 0.03, len * 0.03, len * 0.03); }
    for (let i = 0, n = kind === 'sloop' || kind === 'dhow' ? 1 : 3; i < n; i++) { const f = person(p2(CLOTH)); f.scale.setScalar(Math.min(0.9, len / 28)); f.position.set(r2(-0.25, 0.25) * beam, top, r2(-0.3, 0.3) * len); g.add(f); }
  }
  // standing rigging: stays from each masthead to the bow and stern, shrouds down to the sides; thin dark lines
  const RIGMAT = {};
  function rigging(g, kind, len, beam, top, tops) {
    if (!tops.length) return;
    const v = [], bow = kind === 'tall' || kind === 'brig' ? len * 0.72 : len * 0.58;
    tops.forEach(([z, y], i) => {
      v.push(0, y, z, 0, top + 0.8, i === 0 ? bow : tops[i - 1][0]);
      v.push(0, y, z, 0, top + 0.8, i === tops.length - 1 ? -len * 0.47 : tops[i + 1][0]);
      for (const sd of [-1, 1]) for (const dz of [-0.04, 0.03]) v.push(0, y * 0.97, z, sd * beam * 0.45, top + 0.4, z + dz * len);
    });
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(v, 3));
    g.add(new T.LineSegments(geo, RIGMAT.m = RIGMAT.m || new T.LineBasicMaterial({ color: lin('#2a221c'), transparent: true, opacity: 0.7, fog: true })));
  }

  // fold a hand-built ship's many parts into one mesh with a colour per vertex, so each ship is one draw call
  const SHIPMAT = {};
  function bakeGroup(g) {
    g.updateMatrixWorld(true); const P = [], C = [], parts = [];
    g.traverse(o => { if (o.isMesh) parts.push(o); });
    for (const o of parts) {
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, pa = geo.attributes.position, v = new T.Vector3(), c = o.material.color;
      for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld); P.push(v.x, v.y, v.z); C.push(c.r, c.g, c.b); }
      o.parent.remove(o);
    }
    const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); bg.setAttribute('color', new T.Float32BufferAttribute(C, 3)); bg.computeVertexNormals();
    g.add(new T.Mesh(bg, SHIPMAT.m = SHIPMAT.m || new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })));
  }
  // a model ship (Meshy) or a hand-built one of the same kind
  function bigShip(kind, len) {
    if (kind === 'tall' && MODEL.tallship) { const g = modelMesh('tallship', len, Math.PI / 2); g.userData.lantern = new T.Vector3(0, len * 0.18, -len * 0.42); return g; }
    if (kind === 'steamer' && MODEL.steamer) { const g = modelMesh('steamer', len, Math.PI / 2); g.userData.funnel = new T.Vector3(0, len * 0.42, len * 0.02); g.userData.lantern = new T.Vector3(0, len * 0.3, len * 0.1); return g; }
    return ship(kind, len);
  }

  // ---------- smoke ----------
  // Every puff of smoke in the harbour (about 150) is drawn in one batch of camera-facing quads, sorted far to near
  // each frame just as separate sprites would be, with the same soft texture, colour, opacity, fog and clipping.
  // As separate sprites they cost two draw calls each per frame (the scene and its reflection).
  const SMOKE = [], PUFFS = []; let smokeMesh = null, smokeP = null, smokeC = null;
  function smokeBatch() {
    const n = PUFFS.length; if (!n) return;
    const q = new T.PlaneGeometry(1, 1), g = new T.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    smokeP = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); smokeC = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    smokeP.setUsage(T.DynamicDrawUsage); smokeC.setUsage(T.DynamicDrawUsage); g.setAttribute('iPos', smokeP); g.setAttribute('iCol', smokeC); g.instanceCount = n;
    const mat = new T.ShaderMaterial({
      uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { map: { value: null } }]), transparent: true, depthWrite: false, fog: true, clipping: true,
      vertexShader: `attribute vec4 iPos; attribute vec4 iCol; varying vec2 vUv; varying vec4 vCol;
        #include <fog_pars_vertex>
        #include <clipping_planes_pars_vertex>
        void main() {
          vUv = uv; vCol = iCol;
          vec4 mvPosition = modelViewMatrix * vec4(iPos.xyz, 1.0); mvPosition.xy += position.xy * iPos.w;
          gl_Position = projectionMatrix * mvPosition;
          #include <clipping_planes_vertex>
          #include <fog_vertex>
        }`,
      fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying vec4 vCol;
        #include <fog_pars_fragment>
        #include <clipping_planes_pars_fragment>
        void main() {
          #include <clipping_planes_fragment>
          gl_FragColor = vCol * texture2D(map, vUv);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
          #include <fog_fragment>
        }`,
    });
    mat.uniforms.map.value = PUFF;
    smokeMesh = new T.Mesh(g, mat); smokeMesh.frustumCulled = false; smokeMesh.renderOrder = 1; world.add(smokeMesh);
  }
  const _sv = new T.Vector3(), _sm = new T.Matrix4();
  function smokeDraw() {
    if (!smokeMesh) return;
    camera.updateMatrixWorld(); _sm.multiplyMatrices(camera.matrixWorldInverse, world.matrixWorld);
    for (const s of PUFFS) s.z = _sv.copy(s.position).applyMatrix4(_sm).z;
    PUFFS.sort((a, b) => a.z - b.z);
    const P = smokeP.array, Cc = smokeC.array;
    PUFFS.forEach((s, i) => { const k = i * 4, c = s.material.color; P[k] = s.position.x; P[k + 1] = s.position.y; P[k + 2] = s.position.z; P[k + 3] = s.scale.x; Cc[k] = c.r; Cc[k + 1] = c.g; Cc[k + 2] = c.b; Cc[k + 3] = s.material.opacity; });
    smokeP.needsUpdate = smokeC.needsUpdate = true;
  }
  function smoker(getPos, n, size, rise, dark = 0) {
    const ss = [];
    // each puff is a stand-in with a sprite's position, scale, colour and opacity; smokeDraw() draws them all at once
    for (let i = 0; i < n; i++) { const s = { position: new T.Vector3(), scale: new T.Vector3(1, 1, 1), material: { color: new T.Color(1, 1, 1), opacity: 0 }, z: 0 }; smokeCol.push([s.material, dark]); PUFFS.push(s); ss.push(s); }
    const p = new T.Vector3(), ph = R();
    SMOKE.push(t => {
      getPos(p);
      ss.forEach((s, i) => { const a = (t * 0.06 * (12 / rise) + i / n + ph) % 1; s.position.set(p.x + a * rise * 0.55 + Math.sin(t * 0.5 + i) * 0.5, p.y + a * rise, p.z + a * rise * 0.12); const sc = size * (1 + a * 4.5); s.scale.set(sc, sc, 1); s.material.opacity = Math.sin(Math.min(1, a * 1.4) * Math.PI) * 0.36 * (1 - a * 0.5); });
    });
  }

  // ---------- wakes: a soft white V drawn on the water behind each moving boat (not mirrored) ----------
  let WAKE;
  function wakeTex() {
    const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d');
    for (let j = 0; j < 256; j++) { const v = j / 255, half = 4 + v * 26, a = (1 - v) ** 1.6 * 0.9;
      const gr = x.createLinearGradient(32 - half, 0, 32 + half, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.12, `rgba(255,255,255,${a})`); gr.addColorStop(0.3, `rgba(255,255,255,${a * 0.15})`); gr.addColorStop(0.7, `rgba(255,255,255,${a * 0.15})`); gr.addColorStop(0.88, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = gr; x.fillRect(0, j, 64, 1); }
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
  }
  function wake(len, beam) {
    const g = new T.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); g.translate(0, 0, -0.5);
    const m = new T.Mesh(g, new T.MeshBasicMaterial({ map: WAKE, transparent: true, depthWrite: false, opacity: 0.32, fog: true })); m.scale.set(beam * 3.6, 1, len * 3.2); surf.add(m); return m;
  }

  // ---------- moving boats ----------
  // the shipping lane: in from the horizon on the left, past the lighthouse, up the harbour, round and out again
  const V3 = (x, z) => new T.Vector3(x, 0, z);
  let LANE;
  function vessels() {
    LANE = new T.CatmullRomCurve3([V3(-1150, -760), V3(-700, -640), V3(-360, -530), V3(-130, -440), V3(-44, -366), V3(-24, -300), V3(-6, -232), V3(10, -165), V3(22, -110), V3(18, -72), V3(0, -66),
      V3(-14, -100), V3(-28, -170), V3(-44, -240), V3(-62, -300), V3(-84, -370), V3(-180, -460), V3(-400, -575), V3(-740, -690), V3(-1150, -820)], true, 'centripetal');
    const L = LANE.getLength(), fleet = [['tall', 30], ['steamer', 26], ['junk', 22], ['tall', 28], ['schooner', 22], ['dhow', 16], ['brig', 24], ['steamer', 24], ['tall', 26]];
    fleet.forEach(([kind, len], i) => {
      const s = bigShip(kind, len); world.add(s);
      const w = wake(len, len * 0.25), ph = i / fleet.length + rr(-0.02, 0.02), sp = 3.4 / L;
      const lamp = s.userData.lantern ? glow(3.2, '#ffd18a') : null; if (lamp) { lamp.position.copy(s.userData.lantern); s.add(lamp); }
      const p = new T.Vector3(), tg = new T.Vector3();
      if (s.userData.funnel) { const f = s.userData.funnel.clone(); smoker(o => o.copy(f).applyMatrix4(s.matrixWorld), 10, 1.6, 26, 1); }
      anim.push(t => {
        const u = ((ph + t * sp) % 1 + 1) % 1; LANE.getPointAt(u, p); LANE.getTangentAt(u, tg);
        s.position.set(p.x, WATER + Math.sin(t * 1.1 + i) * 0.15 - 0.2, p.z); s.rotation.set(Math.sin(t * 0.9 + i) * 0.02, Math.atan2(tg.x, tg.z), Math.sin(t * 0.7 + i) * 0.035 + (kind === 'steamer' ? 0 : 0.04));
        w.position.set(p.x, WATER + 0.06, p.z); w.rotation.y = s.rotation.y;
      });
    });
    // harbour traffic: small sailing boats and rowing boats on slow loops inside the basin and off the jetties
    const small = [['sloop', 9], ['dhow', 10], ['sloop', 8], ['row', 5], ['row', 4.5], ['sloop', 7.5], ['junk', 9], ['row', 5], ['dhow', 8], ['row', 4]];
    small.forEach(([kind, len], i) => {
      const s = ship(kind, len); world.add(s); const w = wake(len, len * 0.3);
      const cx = rr(4, 26), cz = rr(-260, -50), ax = rr(6, 14), az = rr(16, 40), sp = rr(0.012, 0.03) * (R() < 0.5 ? 1 : -1), ph = R() * 6.28;
      if (kind === 'row') { const oar = spar(len * 0.9, 0.05, '#6b5038'); oar.rotation.z = Math.PI / 2; oar.position.y = len * 0.15; s.add(oar); const fig = person(pick(CLOTH)); fig.scale.setScalar(0.9); fig.position.y = len * 0.08; s.add(fig); anim.push(t => { oar.rotation.x = Math.sin(t * 2.2 + ph) * 0.5; }); }
      anim.push(t => {
        const a = t * sp + ph, x = cx + Math.sin(a) * ax, z = cz + Math.cos(a) * az, dx = Math.cos(a) * ax * sp, dz = -Math.sin(a) * az * sp;
        s.position.set(x, WATER + Math.sin(t * 1.7 + i) * 0.12 - 0.15, z); s.rotation.set(Math.sin(t * 1.3 + i) * 0.05, Math.atan2(dx, dz), Math.sin(t * 1.1 + i) * 0.06 + (kind === 'row' ? 0 : 0.08 * Math.sign(sp)));
        w.position.set(x, WATER + 0.06, z); w.rotation.y = s.rotation.y;
      });
    });
    // two fishing boats bobbing close to the camera, for depth
    [[-14, 6, 'row', 5.5], [-2, 22, 'sloop', 8]].forEach(([x, z, kind, len], i) => {
      const s = ship(kind, len); world.add(s); const ph = R() * 6;
      if (kind === 'row') { const fig = person(pick(CLOTH)); fig.position.y = len * 0.08; s.add(fig); }
      anim.push(t => { s.position.set(x + Math.sin(t * 0.02 + ph) * 3, WATER - 0.15 + Math.sin(t * 1.4 + ph) * 0.14, z); s.rotation.set(Math.sin(t * 1.2 + ph) * 0.06, 0.6 + i * 1.9 + Math.sin(t * 0.05 + ph) * 0.3, Math.sin(t * 0.9 + ph) * 0.07); });
    });
    // far sails on the horizon, drifting slowly: calm behind the menu
    for (let i = 0; i < 9; i++) {
      const s = ship(pick(['tall', 'schooner', 'brig', 'dhow']), rr(18, 28)); world.add(s); const x0 = rr(-1100, 200), z = rr(-1000, -760), sp = rr(0.8, 1.6) * (R() < 0.5 ? 1 : -1), ry = sp > 0 ? Math.PI / 2 : -Math.PI / 2;
      anim.push(t => { let x = x0 + t * sp; x = ((x + 1300) % 1600 + 1600) % 1600 - 1300; s.position.set(x, WATER - 0.3, z); s.rotation.set(0, ry, Math.sin(t * 0.6 + i) * 0.03); });
    }
  }
  // ships tied up along the quay and the moles: a forest of masts
  function moored() {
    const berths = [[QX - 4.5, -8, 0, 'tall', 30], [QX - 4.5, -80, 0, 'steamer', 28], [QX - 4.5, -175, 0, 'brig', 26], [QX - 4.5, -250, 0, 'tall', 30], [QX - 4.5, -290, 0, 'schooner', 20],
      [QX - 18, -121, Math.PI / 2, 'tall', 26], [QX - 18, -135, -Math.PI / 2, 'junk', 20], [QX - 16, -207, Math.PI / 2, 'steamer', 24], [QX - 16, -221, -Math.PI / 2, 'schooner', 22],
      [QX - 14, -28.5, Math.PI / 2, 'sloop', 9], [QX - 20, -39.5, -Math.PI / 2, 'dhow', 10], [QX - 8, -39.5, -Math.PI / 2, 'row', 5], [QX - 12, -262.5, Math.PI / 2, 'sloop', 8], [QX - 20, -273.5, -Math.PI / 2, 'row', 5], [QX - 6, -273.5, -Math.PI / 2, 'sloop', 7]];
    berths.forEach(([x, z, ry, kind, len], i) => {
      const s = len > 18 ? bigShip(kind, len) : ship(kind, len); s.position.set(x, WATER - 0.2, z); world.add(s);
      if (s.userData.lantern) { const l = glow(2.6, '#ffd18a'); l.position.copy(s.userData.lantern); s.add(l); }
      if (s.userData.funnel && R() < 0.7) { const f = s.userData.funnel.clone(); smoker(o => o.copy(f).applyMatrix4(s.matrixWorld), 8, 1.2, 18, 1); }
      anim.push(t => { s.position.y = WATER - 0.2 + Math.sin(t * 0.9 + i * 1.7) * 0.12; s.rotation.set(Math.sin(t * 0.7 + i) * 0.015, ry, Math.sin(t * 0.8 + i * 2) * 0.03); });
    });
  }

  // ---------- the lighthouse and its turning beam ----------
  function lighthouse() {
    const H = 34, base = APRON - 0.2; let lampY = base + H * 0.86;
    const m = modelMesh('lighthouse', H / 1.87, 0);
    if (m) { m.position.set(LH.x, base, LH.z); world.add(m); lampY = base + H * 0.84; }
    else {
      for (let i = 0; i < 6; i++) put('cyl', LH.x, base + i * 4.4, LH.z, 6.4 - i * 0.45, 4.4, 6.4 - i * 0.45, i % 2 ? '#b8322a' : '#efe9dc');
      put('cyl', LH.x, base + 26.4, LH.z, 5.6, 0.6, 5.6, '#25221f'); put('cyl', LH.x, base + 27, LH.z, 3.4, 3.6, 3.4, '#f2d488'); put('dome', LH.x, base + 30.6, LH.z, 3.8, 3.4, 3.8, '#25221f');
      lampY = base + 28.8;
    }
    const bg = new T.Group(); bg.position.set(LH.x, lampY, LH.z); world.add(bg);
    const bt = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d'); const gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,240,200,0)'); gr.addColorStop(0.75, 'rgba(255,236,190,.35)'); gr.addColorStop(1, 'rgba(255,240,210,.9)'); x.fillStyle = gr; x.fillRect(0, 0, 4, 256); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; })();
    const bm = new T.MeshBasicMaterial({ map: bt, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, opacity: 0, fog: false });
    nightMats.push([bm, 0.32]);
    for (const dir of [1, -1]) { const c = new T.Mesh(new T.CylinderGeometry(4.5, 0.5, 190, 16, 1, true), bm); c.rotation.z = dir * Math.PI / 2 + dir * 0.03; c.position.x = dir * 95; c.position.y = -2.5; bg.add(c); }
    const flare = glow(14, '#fff0c8', 1), core = glow(5, '#ffe6a8', 1); flare.position.set(LH.x, lampY, LH.z); core.position.copy(flare.position); world.add(flare, core);
    anim.push((t, dt, night) => { bg.rotation.y = t * 0.55; const toward = Math.max(0, Math.cos(t * 0.55 - 2.2)); flare.scale.setScalar(10 + 26 * toward ** 6); flare.material.opacity = (0.25 + 0.75 * night) * (0.4 + 0.6 * toward ** 3); core.material.opacity = 0.35 + 0.65 * night; });
    // a red and a green light on the mole heads and two channel buoys
    for (const [x, z, c] of [[QX - 29.5, -126, '#ff5a4a'], [QX - 29.5, -212, '#5aff8a'], [-30, -255, '#ff5a4a'], [-50, -330, '#5aff8a']]) {
      const g = glow(3.5, c, 1); g.position.set(x, z === -255 || z === -330 ? 3 : APRON + 5, z); world.add(g);
      if (z === -255 || z === -330) { put('cyl', x, -1, z, 1.6, 3, 1.6, c === '#ff5a4a' ? '#a8342a' : '#2f7a4a'); put('spire', x, 2, z, 1.6, 1.4, 1.6, '#25221f'); }
      const ph = R() * 6; anim.push((t, dt, night) => { g.material.opacity = (0.3 + 0.7 * night) * (Math.sin(t * 1.6 + ph) > 0.2 ? 1 : 0.15); });
    }
  }

  // ---------- cranes that swing and hoist ----------
  function cranes() {
    const iron = new T.MeshLambertMaterial({ color: lin('#6e3a2c') }), wood = new T.MeshLambertMaterial({ color: lin('#5a4634') }), box = new T.BoxGeometry(1, 1, 1);
    const B = (mat, w, h, d, x, y, z, p) => { const m = new T.Mesh(box, mat); m.scale.set(w, h, d); m.position.set(x, y, z); p.add(m); return m; };
    for (const [z, ph, kind] of [[-18, 0, 'iron'], [-70, 2, 'wood'], [-160, 4, 'iron'], [-238, 1, 'iron'], [-292, 3, 'wood']]) {
      const g = new T.Group(); g.position.set(QX + 1.5, APRON, z); world.add(g); const mat = kind === 'iron' ? iron : wood;
      for (const [a, b] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) B(mat, 0.4, 7, 0.4, a, 3.5, b, g);
      B(mat, 3.8, 0.5, 3.8, 0, 7, 0, g); B(mat, 1, 9, 1, 0, 11.5, 0, g);
      const top = new T.Group(); top.position.y = 16; g.add(top);
      B(new T.MeshLambertMaterial({ color: lin('#d9cbb0') }), 3, 2.4, 2.6, 0.6, 0.6, 0, top);
      const jib = B(mat, 16, 0.6, 0.6, -8, 1.2, 0, top); jib.rotation.z = -0.22; B(mat, 5, 0.5, 0.5, 3, 1.4, 0, top); B(new T.MeshLambertMaterial({ color: lin('#3a3632') }), 1.8, 1.6, 1.8, 5, 1.2, 0, top);
      const cable = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 1, 4), new T.MeshBasicMaterial({ color: lin('#1c1a18') })); top.add(cable);
      const load = B(new T.MeshLambertMaterial({ color: lin(pick(['#8a6a48', '#5f6f7a', '#7f3b2e'])) }), 2.2, 1.6, 2.2, -14, 0, 0, top);
      anim.push(t => {
        top.rotation.y = Math.sin(t * 0.07 + ph) * 1.1;
        const r = 14, ly = -6 - 6 * (0.5 + 0.5 * Math.sin(t * 0.13 + ph * 2)), jy = 1.2 + 8 * 0.22 * 0.75 + 2.4;
        load.position.set(-r, ly, 0); cable.position.set(-r, (jy + ly) / 2 + 0.8, 0); cable.scale.y = Math.max(0.5, jy - ly - 0.8);
      });
    }
  }

  // ---------- people: crowds walking the quay, the moles and the jetties ----------
  const CLOTH = ['#7a2f2a', '#2f4a6a', '#c9a046', '#e9dfca', '#3f5a3a', '#5a3a5a', '#b8693e', '#2a2724', '#8fa9b6', '#d9a594', '#6b5038', '#a8452f'];
  function person(color) { const g = new T.Group(); const b = new T.Mesh(new T.CylinderGeometry(0.28, 0.42, 1.3, 6), new T.MeshLambertMaterial({ color: lin(color) })); b.position.y = 0.65; const h = new T.Mesh(new T.SphereGeometry(0.24, 6, 4), new T.MeshLambertMaterial({ color: lin('#b98a64') })); h.position.y = 1.55; g.add(b, h); return g; }
  function crowds(n) {
    const body = new T.CylinderGeometry(0.3, 0.45, 1.3, 6); body.translate(0, 0.65, 0); const head = new T.SphereGeometry(0.25, 6, 4); head.translate(0, 1.56, 0);
    const mB = new T.InstancedMesh(body, new T.MeshLambertMaterial({ color: 0xffffff }), n), mH = new T.InstancedMesh(head, new T.MeshLambertMaterial({ color: 0xffffff }), n);
    const P = [], skin = ['#c99a74', '#a87652', '#7a5236', '#e0b894', '#5e3e2a'].map(lin);
    for (let i = 0; i < n; i++) {
      const r = R(); let a, b;
      if (r < 0.62) { const z = rr(-298, 34), x = QX + rr(1.5, 8.6); a = [x, APRON, z]; b = [x + rr(-1, 1), APRON, z + rr(-28, 28)]; }
      else if (r < 0.8) { const z = pick([-128, -214]) + rr(-3, 3); a = [QX - rr(1, 27), APRON, z]; b = [QX - rr(1, 27), APRON, z + rr(-1, 1)]; }
      else if (r < 0.9) { const z = pick([-34, -268]) + rr(-1.2, 1.2); a = [QX - rr(1, 25), 1.4, z]; b = [QX - rr(1, 25), 1.4, z]; }
      else { const z = rr(-60, -20), x = QX + rr(2, 8); a = [x, APRON, z]; b = [x + rr(-2, 2), APRON, z + rr(-4, 4)]; }   // the market crowd
      b[2] = Math.max(-300, Math.min(36, b[2]));
      const still = R() < 0.25, sp = still ? 0 : rr(0.7, 1.4) / Math.max(1, Math.hypot(b[0] - a[0], b[2] - a[2]));
      P.push({ a, b, sp, ph: R() * 6.28, s: rr(0.9, 1.08) });
      mB.setColorAt(i, lin(pick(CLOTH))); mH.setColorAt(i, pick(skin));
    }
    world.add(mB, mH);
    const m = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3(), v = new T.Vector3();
    anim.push(t => {
      P.forEach((p, i) => {
        const k = p.sp ? 0.5 - 0.5 * Math.cos(t * p.sp * Math.PI + p.ph) : 0.5, bob = p.sp ? Math.abs(Math.sin(t * 7 + p.ph)) * 0.08 : 0;
        v.set(p.a[0] + (p.b[0] - p.a[0]) * k, p.a[1] + bob, p.a[2] + (p.b[2] - p.a[2]) * k); s.setScalar(p.s); m.compose(v, q, s); mB.setMatrixAt(i, m); mH.setMatrixAt(i, m);
      });
      mB.instanceMatrix.needsUpdate = mH.instanceMatrix.needsUpdate = true;
    });
  }

  // ---------- birds: gulls gliding over the harbour, a starling flock wheeling over the city ----------
  function gullGeo() {
    const v = [], c = [], W = [0.95, 0.95, 0.95], D = [0.18, 0.18, 0.2];
    for (const sd of [1, -1]) {
      const rf = [0, 0, 0.35], rb = [0, 0, -0.3], el = [sd * 1.0, 0.18, 0.05], tip = [sd * 2.1, -0.08, -0.3];
      v.push(...rf, ...el, ...rb, ...el, ...tip, ...rb); c.push(...W, ...W, ...W, ...W, ...D, ...W);
    }
    v.push(0, 0.05, 0.75, 0.12, 0, -0.2, -0.12, 0, -0.2, 0, 0.05, -0.75, 0.12, 0, -0.2, -0.12, 0, -0.2); c.push(...W, ...W, ...W, ...W, ...W, ...W);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
  }
  function birds() {
    // gulls: each glides on its own wide loop, banking, with now and then a few wingbeats
    const gm = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), gg = gullGeo();
    // every gull is one instance of a single mesh (one draw call, not 37); each keeps its own pair of placeholder
    // objects for the glide and the wingbeat, composed into its instance matrix after the gulls have moved
    const GULLS = [], Bird = () => { const b = new T.Object3D(), lw = new T.Object3D(); lw.add(b); GULLS.push([lw, b]); return [b, lw]; };
    const spots = [[30, -60, 14], [18, -150, 22], [40, -230, 30], [0, -300, 40], [60, -20, 18], [36, -110, 50], [70, -180, 34]];
    for (let i = 0; i < 34; i++) {
      const [cx, cz, cy] = pick(spots), [b, lw] = Bird();
      const u = { cx: cx + rr(-10, 10), cz: cz + rr(-15, 15), cy: cy + rr(-5, 8), rx: rr(10, 30), rz: rr(10, 30), w: rr(0.12, 0.26) * (R() < 0.5 ? 1 : -1), ph: R() * 6.28, s: rr(0.9, 1.2) };
      lw.scale.setScalar(u.s);
      anim.push(t => {
        const a = t * u.w + u.ph, x = u.cx + Math.cos(a) * u.rx, z = u.cz + Math.sin(a) * u.rz, y = u.cy + Math.sin(t * 0.3 + u.ph) * 3;
        lw.position.set(x, y, z); lw.rotation.set(0, Math.atan2(-Math.sin(a) * u.rx * u.w, Math.cos(a) * u.rz * u.w), -Math.sign(u.w) * 0.35);
        const flap = Math.sin(t * 0.45 + u.ph * 3) > 0.55 ? Math.sin(t * 10 + u.ph) * 0.5 : 0.08 * Math.sin(t * 2 + u.ph);
        b.scale.y = 1 + flap * 2.2; b.position.y = -flap * 0.3;
      });
    }
    // two gulls close to the camera on the right, for depth
    for (let i = 0; i < 3; i++) {
      const [b, lw] = Bird(); lw.scale.setScalar(1.1); const ph = i * 2.1;
      anim.push(t => { const a = t * 0.1 + ph, x = 46 + Math.cos(a) * 16, z = -5 + Math.sin(a) * 22, y = 21 + Math.sin(t * 0.4 + ph) * 3;
        lw.position.set(x, y, z); lw.rotation.set(0, Math.atan2(-Math.sin(a) * 16, Math.cos(a) * 22), -0.3); const f = Math.sin(t * 0.5 + ph) > 0.4 ? Math.sin(t * 9 + ph) * 0.5 : 0.05; b.scale.y = 1 + f * 2.2; });
    }
    { const im = new T.InstancedMesh(gg, gm, GULLS.length), m = new T.Matrix4(); im.frustumCulled = false; world.add(im);
      anim.push(() => { GULLS.forEach(([lw, b], i) => { lw.updateMatrix(); b.updateMatrix(); im.setMatrixAt(i, m.multiplyMatrices(lw.matrix, b.matrix)); }); im.instanceMatrix.needsUpdate = true; }); }
    // a starling flock wheeling over the upper town
    const fm = new T.MeshBasicMaterial({ color: lin('#1c1a16'), side: T.DoubleSide, fog: true });
    const wing = s => { const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute([0, 0, -0.35, 0, 0, 0.35, s * 1.6, 0.15, -0.1], 3)); return b; };
    const F = [], NS = 26, wl = new T.InstancedMesh(wing(-1), fm, NS), wr = new T.InstancedMesh(wing(1), fm, NS), sm4 = new T.Matrix4(); wl.frustumCulled = wr.frustumCulled = false; world.add(wl, wr);
    for (let i = 0; i < NS; i++) { const b = new T.Object3D(), l = new T.Object3D(), r = new T.Object3D(); b.add(l, r); F.push({ b, l, r, ph: R() * 6.28, off: new T.Vector3(rr(-14, 14), rr(-4, 4), rr(-10, 10)), sp: rr(7, 9) }); }
    anim.push(t => { const fa = t * 0.05, c = new T.Vector3(190 + Math.cos(fa) * 70, 78 + Math.sin(fa * 1.7) * 8, -200 + Math.sin(fa) * 50);
      F.forEach((u, i) => { const w = Math.sin(t * u.sp + u.ph) * 0.75; u.b.position.copy(c).add(u.off).add(new T.Vector3(Math.sin(t * 0.4 + i) * 3, Math.sin(t * 0.7 + i * 2) * 1.5, Math.cos(t * 0.3 + i) * 2)); u.b.rotation.y = -fa - Math.PI / 2; u.l.rotation.z = w; u.r.rotation.z = -w;
        u.b.updateMatrix(); u.l.updateMatrix(); u.r.updateMatrix(); wl.setMatrixAt(i, sm4.multiplyMatrices(u.b.matrix, u.l.matrix)); wr.setMatrixAt(i, sm4.multiplyMatrices(u.b.matrix, u.r.matrix)); });
      wl.instanceMatrix.needsUpdate = wr.instanceMatrix.needsUpdate = true; });
  }

  // ---------- the sky's travellers: an airship circling the upper town, and a hot-air balloon ----------
  function aloft() {
    const g = new T.Group(); world.add(g);
    const env = new T.Mesh(new T.SphereGeometry(1, 20, 12), new T.MeshLambertMaterial({ color: lin('#d9cfbc') })); env.scale.set(5, 5, 19); g.add(env);
    for (let i = 0; i < 4; i++) { const f = new T.Mesh(new T.BoxGeometry(0.3, 4, 4), new T.MeshLambertMaterial({ color: lin('#9a4f31') })); f.position.set(0, 0, -16); f.rotation.z = i * Math.PI / 2; f.translateY(3); g.add(f); }
    const gon = new T.Mesh(new T.BoxGeometry(1.8, 1.4, 6), new T.MeshLambertMaterial({ color: lin('#5a4634') })); gon.position.y = -5.6; g.add(gon);
    const gl = glow(2.6, '#ffd18a'); gl.position.set(0, -5.6, 3.2); g.add(gl); const gr = glow(2.2, '#ff6a5a'); gr.position.set(0, 0, -19.5); g.add(gr);
    anim.push(t => { const a = t * 0.018, x = 200 + Math.cos(a) * 110, z = -300 + Math.sin(a) * 60; g.position.set(x, 112 + Math.sin(t * 0.2) * 2, z); g.rotation.y = Math.atan2(-Math.sin(a) * 110, Math.cos(a) * 60); });
    const bal = new T.Group(); world.add(bal);
    const stripes = ['#b8322a', '#e0b23a', '#2f5f8f', '#e9dfca'];
    for (let i = 0; i < 8; i++) { const s = new T.Mesh(new T.SphereGeometry(4, 6, 10, i * Math.PI / 4, Math.PI / 4), new T.MeshLambertMaterial({ color: lin(stripes[i % 4]) })); s.scale.y = 1.2; bal.add(s); }
    const bk = new T.Mesh(new T.BoxGeometry(1.3, 1.1, 1.3), new T.MeshLambertMaterial({ color: lin('#6b5038') })); bk.position.y = -6.6; bal.add(bk);
    anim.push(t => { bal.position.set(320 + Math.sin(t * 0.01) * 40, 90 + Math.sin(t * 0.05) * 14, -430 + t * 0.0); bal.rotation.y = t * 0.05; });
  }

  // ---------- sky and water shaders ----------
  const NOISE_GLSL = `
    float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
    float fbm4(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * vn(p); p = p * 2.07 + vec2(1.7, 9.2); a *= 0.5; } return s; }`;
  const SKY_U = () => ({ uZen: { value: new T.Color() }, uHor: { value: new T.Color() }, uGlow: { value: new T.Color() }, uSunC: { value: new T.Color() }, uCloudD: { value: new T.Color() }, uSun: { value: new T.Vector3() }, uTime: { value: 0 }, uNight: { value: 0 }, uMir: { value: 1 }, uMoon: { value: new T.Vector3(0, 1, 0) }, uMoonA: { value: 0 }, uCov: { value: 0.52 } });
  function makeSky() {
    const mat = new T.ShaderMaterial({
      uniforms: SKY_U(), side: T.BackSide, depthWrite: false, fog: false,
      vertexShader: `varying vec3 vDir; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vDir = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z = gl_Position.w; }`,
      fragmentShader: `uniform vec3 uZen, uHor, uGlow, uSunC, uCloudD, uSun, uMoon; uniform float uTime, uNight, uMir, uMoonA, uCov; varying vec3 vDir; ${NOISE_GLSL}
        void main() {
          vec3 d = normalize(vDir * vec3(1.0, uMir, 1.0)); float e = d.y;
          float hz = pow(1.0 - clamp(e, 0.0, 1.0), 5.0);
          vec3 col = mix(uZen, uHor, hz);
          if (e < 0.0) col = uHor * mix(1.0, 0.55, clamp(-e * 5.0, 0.0, 1.0));
          float sd = max(dot(d, uSun), 0.0);
          col += uGlow * (pow(sd, 5.0) * 0.5 + pow(sd, 48.0) * 0.9) * (0.6 + 0.4 * hz);
          col += uSunC * smoothstep(0.99972, 0.99986, sd) * 9.0;
          vec2 su = vec2(atan(d.z, d.x), asin(clamp(e, -1.0, 1.0))) * 260.0; vec2 cell = floor(su); float hs = h21(cell);
          float star = step(0.993, hs) * smoothstep(0.45, 0.0, length(fract(su) - 0.5)) * (0.55 + 0.45 * sin(uTime * (1.5 + hs * 3.0) + hs * 60.0));
          col += vec3(1.0, 0.95, 0.85) * star * uNight * smoothstep(0.04, 0.35, e) * 1.6;
          // the moon: a pale disc with soft grey seas and a halo
          float md = max(dot(d, uMoon), 0.0);
          float disc = smoothstep(0.99955, 0.99975, md);
          vec2 mp = (d.xy - uMoon.xy) * 900.0; float seas = vn(mp * 0.12 + 3.0) * 0.35;
          col += uMoonA * (vec3(0.92, 0.93, 1.0) * disc * (1.25 - seas) + vec3(0.35, 0.42, 0.6) * pow(md, 400.0) * 0.6 + vec3(0.12, 0.15, 0.25) * pow(md, 30.0) * 0.4);
          if (e > 0.0) {
            vec2 uv = d.xz / (e + 0.1) * vec2(0.55, 1.25);
            float c = fbm4(uv * 0.9 + vec2(uTime * 0.0045, uTime * 0.0012));
            float c2 = fbm4(uv * 2.3 - vec2(uTime * 0.007, 0.0));
            float m = smoothstep(uCov, uCov + 0.3, c * 0.75 + c2 * 0.35) * smoothstep(0.0, 0.1, e) * (1.0 - smoothstep(0.55, 0.9, e));
            vec3 lit = mix(uCloudD, uGlow * 1.25 + uHor * 0.3, clamp(pow(sd, 2.5) * 1.1 + (1.0 - hz) * 0.05, 0.0, 1.0)) + vec3(0.5, 0.55, 0.7) * pow(md, 12.0) * uMoonA * 0.35;
            lit = mix(lit, uHor * 1.1, smoothstep(0.75, 0.55, c2) * 0.35);
            col = mix(col, lit, m * 0.85);
          }
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }`,
    });
    const m = new T.Mesh(new T.SphereGeometry(1800, 48, 24), mat); m.frustumCulled = false; m.renderOrder = -1; return m;
  }
  function makeWater() {
    const mat = new T.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uRefl: { value: rt.texture }, uRes: { value: new T.Vector2(1, 1) }, uSun: { value: new T.Vector3() }, uSunC: { value: new T.Color() }, uDeep: { value: new T.Color() }, uFog: { value: new T.Color() }, uFogN: { value: 90 }, uFogF: { value: 1350 } },
      vertexShader: `varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uTime, uFogN, uFogF; uniform sampler2D uRefl; uniform vec2 uRes; uniform vec3 uSun, uSunC, uDeep, uFog; varying vec3 vW; ${NOISE_GLSL}
        vec2 wv(vec2 p, vec2 dir, float f, float sp, float a) { float ph = dot(p, dir) * f + uTime * sp; return dir * cos(ph) * f * a; }
        void main() {
          vec2 p = vW.xz; float dist = length(vW - cameraPosition); float fall = 1.0 / (1.0 + dist * 0.01);
          vec2 g = wv(p, normalize(vec2(1.0, 0.35)), 0.42, 1.0, 0.07) + wv(p, normalize(vec2(-0.6, 1.0)), 0.8, 1.5, 0.04) + wv(p, normalize(vec2(0.2, -1.0)), 1.6, 2.2, 0.018) + wv(p, normalize(vec2(-1.0, -0.2)), 3.1, 3.0, 0.008);
          vec2 q = p * 0.3 + vec2(uTime * 0.12, uTime * 0.05); float n0 = vn(q), nx = vn(q + vec2(0.15, 0.0)), nz = vn(q + vec2(0.0, 0.15));
          g += vec2(nx - n0, nz - n0) * 1.0;
          g *= fall;
          vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
          vec3 V = normalize(vW - cameraPosition), Rf = reflect(V, n);
          float fres = 0.04 + 0.96 * pow(1.0 - max(dot(-V, n), 0.0), 5.0);
          vec2 uv = gl_FragCoord.xy / uRes + n.xz * vec2(0.05, 0.08);
          vec3 refl = texture2D(uRefl, clamp(uv, 0.002, 0.998)).rgb;
          vec3 col = mix(uDeep, refl * 0.9, clamp(fres * 0.7 + 0.38, 0.0, 1.0));
          float s = max(dot(Rf, uSun), 0.0);
          col += uSunC * (pow(s, 900.0) * 40.0 + pow(s, 90.0) * 0.7) * (0.4 + 0.6 * fall);
          col = mix(col, uFog, clamp((dist - uFogN) / (uFogF - uFogN), 0.0, 1.0));
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }`,
    });
    const m = new T.Mesh(new T.PlaneGeometry(3000, 2200), mat); m.rotation.x = -Math.PI / 2; m.position.set(0, WATER, -800); return m;
  }

  // ---------- light through the hours: golden afternoon, sinking to a red dusk and lamplight, then back ----------
  // four keys through the day, picked by the sun's height: night, dusk (or dawn), golden hour and bright midday
  const P = {
    zen: ['#0a1534', '#101a3a', '#2a63a6', '#2f72c4'], hor: ['#2c3658', '#d9653a', '#ffd59a', '#c4dcec'], glow: ['#0c1428', '#ff5f22', '#ffb85e', '#fff1d6'],
    sunC: ['#000000', '#ff7b3a', '#fff0d0', '#ffffff'], cloud: ['#1a2036', '#2a2333', '#a8949a', '#eef0f2'], sunL: ['#8a9ed0', '#ff8a4a', '#ffe4b8', '#fff7ea'],
    hemiS: ['#40528a', '#6a6a9a', '#c4d2dc', '#dbe8f2'], hemiG: ['#1a1c26', '#3a2e2a', '#5a4a2e', '#6a5a3e'], deep: ['#03080e', '#0a1a1f', '#163a44', '#1f4e5c'],
  };
  for (const k in P) P[k] = P[k].map(lin);
  const KEYS = [-0.13, -0.005, 0.13, 0.4];
  function pal(key, el) {
    const c = P[key]; if (el <= KEYS[0]) return c[0].clone(); if (el >= KEYS[3]) return c[3].clone();
    let i = 0; while (el > KEYS[i + 1]) i++; const k = sm(KEYS[i], KEYS[i + 1], el); return mixC(c[i], c[i + 1], k);
  }
  // a whole day in three minutes: golden hour as the menu opens, dusk, a starry moonlit night, dawn, a bright
  // midday, and back to golden hour; the clouds thicken and thin as the day turns
  const CYCLE = 180, MOON = new T.Vector3(0.5, 0.2, -0.84).normalize();
  st.cycle = CYCLE;
  // the sun's height through the cycle, in seconds from the menu opening: golden hour, dusk, night, dawn, midday, afternoon
  const SUN = [[0, 0.12], [24, 0.075], [44, 0.015], [62, -0.07], [76, -0.12], [92, -0.06], [104, 0.01], [118, 0.12], [138, 0.36], [152, 0.38], [168, 0.22], [180, 0.12]];
  function sunAt(s) { let i = 0; while (s > SUN[i + 1][0]) i++; const [t0, a] = SUN[i], [t1, b] = SUN[i + 1], k = (s - t0) / (t1 - t0); return a + (b - a) * (0.5 - 0.5 * Math.cos(k * Math.PI)); }
  function light(t) {
    const ph = ((t - 12) / CYCLE % 1 + 1) % 1, el = sunAt(ph * CYCLE);
    const az = 0.42 - 0.6 * sm(0.12, 0.42, el) * (ph < 0.75 ? 1 : 1 - (ph - 0.75) * 4) * 0.5;   // the sun swings across the sky as it climbs
    const dir = new T.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize();
    const L = key => pal(key, el), b = sm(-0.1, 0.22, el), moon = sm(0.02, -0.1, el);
    const su = sky.material.uniforms;
    su.uZen.value.copy(L('zen')); su.uHor.value.copy(L('hor')); su.uGlow.value.copy(L('glow')); su.uSunC.value.copy(L('sunC')); su.uCloudD.value.copy(L('cloud')); su.uSun.value.copy(dir); su.uTime.value = t;
    su.uNight.value = sm(0.04, -0.07, el); su.uMoon.value.copy(MOON); su.uMoonA.value = moon; su.uCov.value = 0.5 + 0.09 * Math.sin(t * Math.PI * 2 / (CYCLE * 0.62) + 1.3) + 0.05 * Math.sin(t * 0.09);
    const fog = mixC(L('hor'), L('zen'), 0.22).multiplyScalar(0.92);
    scene.fog.color.copy(fog);
    // the water catches the sun by day and the moon by night
    const wu = water.material.uniforms; wu.uTime.value = t; wu.uDeep.value.copy(L('deep')); wu.uFog.value.copy(fog);
    if (moon > 0.5) { wu.uSun.value.copy(MOON); wu.uSunC.value.copy(lin('#c8d4f0')).multiplyScalar(moon * 0.5); } else { wu.uSun.value.copy(dir); wu.uSunC.value.copy(L('sunC')).multiplyScalar(1 - moon * 2); }
    sun.position.copy(moon > 0.5 ? MOON : dir).multiplyScalar(500); sun.color.copy(L('sunL'));
    sun.intensity = moon > 0.5 ? 0.7 * moon : 0.5 + 1.8 * b;
    hemi.color.copy(L('hemiS')); hemi.groundColor.copy(L('hemiG')); hemi.intensity = 0.62 + 0.45 * b;
    const night = sm(0.09, -0.01, el); lamps.material.opacity = night;
    if (PANEMAT.m) PANEMAT.m.color.setScalar(0.22 + 0.68 * b);
    for (const [m, max] of nightMats) m.opacity = night * max;
    const sc = mixC(lin('#4b4b5a'), lin('#e2dbd2'), b), sd = mixC(lin('#2a2a30'), lin('#8f8780'), b);
    for (const [m, dark] of smokeCol) m.color.copy(dark ? sd : sc);
    return night;
  }

  // ---------- build, run, stop ----------
  function build() {
    const q = qualityNow(), hi = q === 'high';
    canvas = document.createElement('canvas'); canvas.className = 'tland3d';
    renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
    DR.reset(); renderer.setPixelRatio(DR.ratio());
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); st.failed = true; stop(); if (typeof renderTitle === 'function' && !$('#title').hidden) renderTitle(); });
    scene = new T.Scene(); scene.fog = new T.Fog(0xffffff, 90, 1350);
    camera = new T.PerspectiveCamera(40, 16 / 9, 1.5, 4000); world = new T.Group(); surf = new T.Group(); scene.add(world, surf);
    rt = new T.WebGLRenderTarget(512, 256);
    hemi = new T.HemisphereLight(0xffffff, 0x444444, 0.7); sun = new T.DirectionalLight(0xffffff, 1.5); scene.add(hemi, sun);
    GLOW = softTex('rgba(255,236,190,1)', 'rgba(255,180,90,.5)'); PUFF = softTex('rgba(255,255,255,.55)', 'rgba(255,255,255,.18)'); WAKE = wakeTex();
    loadModels();
    sky = makeSky(); scene.add(sky);
    world.add(terrain(hi ? 1.2 : 0.85));
    city(); landmarks(); waterfront(); lighthouse();
    // the harbour hall: the Meshy model on the waterfront, or a domed hall built by hand
    { const x = QX + 22, z = -122, y = APRON - 0.3, m = modelMesh('customs', 30, Math.PI / 2);
      if (m) { m.position.set(x, y, z); world.add(m); } else { put('box', x, y - 3, z, 14, 15, 28, '#e4d2ad'); put('cyl', x, y + 12, z, 8, 3, 8, '#e4d2ad'); put('dome', x, y + 15, z, 9, 8, 9, '#5f9e8a'); }
      for (let i = -2; i <= 2; i++) lights.push([x - 7.5, y + 5, z + i * 5]); }
    flush(world); palmsMesh();
    for (const m of trees(hi ? 1800 : 1000)) world.add(m);
    cranes(); crowds(hi ? 300 : 180); vessels(); moored(); birds(); aloft();
    // chimney smoke over the city, a foundry stack on the quay
    for (let i = 0; i < (hi ? 10 : 6); i++) { const x = rr(QX + 30, 260), z = rr(-280, 10), y = height(x, z) + 9; if (inCity(x, z) < 0.6) continue; smoker(o => o.set(x, y, z), 8, 1.4, 20); }
    { const x = QX + 12, z = -300; put('cyl', x, APRON, z, 2.2, 22, 2.2, '#7a4a3a'); flush(world); smoker(o => o.set(x, APRON + 22, z), 12, 2, 34, 1); }
    // the night lights, one point cloud: windows, lamps, the far town
    const lp = new Float32Array(lights.flat()), lg = new T.BufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(lp, 3));
    lamps = new T.Points(lg, new T.PointsMaterial({ size: 3.2, map: GLOW, transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: lin('#ffd18a'), opacity: 0 }));
    world.add(lamps);
    water = makeWater(); scene.add(water);
    smokeBatch();
    built = true;
  }
  function size() {
    if (!host) return;
    const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    const pr = renderer.getPixelRatio(), k = qualityNow() === 'high' ? 0.5 : 0.35;
    rt.setSize(Math.max(256, Math.round(w * pr * k)), Math.max(128, Math.round(h * pr * k)));
    water.material.uniforms.uRes.value.set(w * pr, h * pr);
  }
  const look = new T.Vector3(), clip = new T.Plane(new T.Vector3(0, -1, 0), WATER + 0.05);
  function frame(now) {
    raf = 0;
    if (!host || !host.isConnected || $('#title').hidden || document.hidden) { st.running = false; return; }
    const still = reduce, t = st.at != null ? st.at : still ? 12 : (now - t0) / 1000 + 12;
    // 60 frames a second is plenty for a slow drift over the harbour, and halves the work on 120 Hz laptop screens
    if (last && now - last < 15) { raf = requestAnimationFrame(frame); return; }
    if (last && CFG.quality === 'auto' && now > DR.hold && now - last < 250) {
      DR.iv.push(now - last);
      if (DR.iv.length >= 90) { const med = DR.iv.slice().sort((a, b) => a - b)[45]; DR.iv.length = 0;
        if (med > 25 && DR.ratio() > Math.min(1, DR.base()) + 0.01) { DR.k = Math.max(0, DR.k - 0.25 / DR.base()); renderer.setPixelRatio(DR.ratio()); size(); DR.hold = now + 1500; } }
    }
    const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
    const night = light(t);
    // the camera drifts slowly off the harbour mouth and leans with the pointer
    px += (tpx - px) * Math.min(1, dt * 1.8); py += (tpy - py) * Math.min(1, dt * 1.8);
    const cx = -40 + Math.sin(t * 0.021) * 8 + px * 6, cy = 19 + Math.sin(t * 0.033) * 1.2 - py * 2;
    camera.position.set(cx, cy, 78 + Math.sin(t * 0.017) * 5);
    look.set(cx + 46 + Math.sin(t * 0.013) * 5, 20 - py * 4, -230); camera.lookAt(look);
    if (st.cam) { camera.position.fromArray(st.cam.p); look.fromArray(st.cam.l); camera.lookAt(look); }   // a fixed view, for close-up checks
    for (const f of anim) f(t, dt, night);
    world.updateMatrixWorld();
    for (const f of SMOKE) f(t);
    smokeDraw();
    lamps.material.size = 3.2 + Math.sin(t * 7) * 0.12;
    // the harbour's reflection: the world turned upside down under the water, drawn from the same camera into a
    // texture the water samples at its own screen position (three.js flips the face winding for a negative scale)
    world.scale.y = -1; sky.material.uniforms.uMir.value = -1;
    water.visible = false; surf.visible = false; mainGround.visible = false; reflGround.visible = true; renderer.clippingPlanes = [clip]; renderer.setRenderTarget(rt); renderer.render(scene, camera);
    renderer.setRenderTarget(null); renderer.clippingPlanes = []; water.visible = true; surf.visible = true; mainGround.visible = true; reflGround.visible = false;
    world.scale.y = 1; sky.material.uniforms.uMir.value = 1;
    renderer.render(scene, camera);
    if (!still) raf = requestAnimationFrame(frame); else st.running = false;
  }
  function start() { if (st.running) return; st.running = true; last = 0; raf = requestAnimationFrame(frame); }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; st.running = false; }
  // ui.js calls mount(el) after drawing the title; it returns false when the engraved chart should be used instead
  function mount(el) {
    if (!st.ok || st.failed || qualityNow() === 'low') return false;
    try { if (!built) { build(); t0 = performance.now(); } } catch (e) { console.warn('title harbour unavailable', e); st.failed = true; return false; }
    host = el; el.appendChild(canvas); size(); start(); return true;
  }
  addEventListener('resize', () => { if (built && host && host.isConnected) { if (DR.dpr !== devicePixelRatio) { DR.dpr = devicePixelRatio; DR.reset(); renderer.setPixelRatio(DR.ratio()); } size(); if (!st.running) start(); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && built && host && host.isConnected) start(); });
  document.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || reduce) return; tpx = e.clientX / innerWidth - 0.5; tpy = e.clientY / innerHeight - 0.5; }, { passive: true });
  return Object.assign(st, { mount, start, stop, info: () => renderer && { ...renderer.info.render, geometries: renderer.info.memory.geometries }, available: () => st.ok && !st.failed && qualityNow() !== 'low' });
})();
