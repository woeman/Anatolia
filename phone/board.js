// board.js: the 3D tabletop. A painted map cloth on a wooden table, the 12 regions as raised
// painted tiles, the main game's sculpted buildings on them, and small painted figurines for armies.
// It draws only when something changes or moves, to spare the phone's battery.
const PhoneBoard = (() => {
  const T = THREE;
  let R, scene, cam, ctrl, host, geo, camp, S0 = 10, unit = 1, dirty = true, raf = 0, last = 0;
  const regs = [];               // per region: { grp, top, side, mat, smat, anchor:{x,z}, figs:[], bld:[], lift, glow }
  const tweens = [];             // { t0, dur, fn(k), done }
  const models = {};             // building geometries from assets/models/<country>-*.glb
  let figGeo = null, chipLayer = null, onTap = null, ROOT = '';
  const v3 = new T.Vector3();
  const W2 = v => (v - geo.W / 2) * unit, H2 = v => (v - geo.H / 2) * unit;

  // ---------- painted map texture ----------
  function paint(c) {
    const P = c.paint, mx = Math.max(geo.W, geo.H), px = Math.round(1400 / mx), cw = geo.W * px, ch = geo.H * px;
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
    const g = cv.getContext('2d'), col = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    const L = col(P.land), Lu = col(P.lush), Hi = col(P.high), Se = col(P.sea), Fo = col(P.foreign);
    // distance to the rivers decides how green the land is
    const segs = []; for (const rv of c.rivers) for (let i = 0; i < rv.length - 1; i++) segs.push([rv[i], rv[i + 1]]);
    const dSeg = (x, y, [a, b]) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); };
    const noise = (x, y) => Math.sin(x * 0.21 + Math.sin(y * 0.13) * 2) * 0.5 + Math.sin(y * 0.17 + Math.cos(x * 0.09) * 3) * 0.5;
    const base = document.createElement('canvas'); base.width = geo.W; base.height = geo.H;
    const bg = base.getContext('2d'), id = bg.createImageData(geo.W, geo.H);
    for (let y = 0; y < geo.H; y++) for (let x = 0; x < geo.W; x++) {
      const k = y * geo.W + x, v = geo.G[k], o = k * 4; let rgb;
      if (v === 0) rgb = Se;
      else if (v < 0) rgb = Fo;
      else {
        let d = 99; for (const s of segs) d = Math.min(d, dSeg(x, y, s));
        const lush = Math.max(0, 1 - d / 14), n = noise(x, y) * 0.12;
        let hi = 0; for (const [hx, hy, hr] of c.highland || []) hi = Math.max(hi, 1 - Math.hypot(x - hx, y - hy) / hr);
        rgb = L.map((l, i) => l * (1 - lush) + Lu[i] * lush);
        rgb = rgb.map((l, i) => l * (1 - Math.max(0, hi)) + Hi[i] * Math.max(0, hi));
        rgb = rgb.map(l => l * (1 + n));
      }
      id.data[o] = rgb[0]; id.data[o + 1] = rgb[1]; id.data[o + 2] = rgb[2]; id.data[o + 3] = 255;
    }
    bg.putImageData(id, 0, 0);
    g.imageSmoothingEnabled = true; g.filter = `blur(${px * 1.6}px)`; g.drawImage(base, -px, -px, cw + px * 2, ch + px * 2); g.filter = 'none';
    // brush strokes: the painted look
    let seed = 7; const rn = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 2600; i++) {
      const x = rn() * cw, y = rn() * ch, d = g.getImageData(x | 0, y | 0, 1, 1).data, j = (rn() - 0.5) * 34, a = rn() * Math.PI, l = px * (2 + rn() * 5);
      g.strokeStyle = `rgba(${d[0] + j | 0},${d[1] + j | 0},${d[2] + j * 0.8 | 0},0.35)`; g.lineWidth = px * (0.8 + rn() * 1.6); g.lineCap = 'round';
      g.beginPath(); g.moveTo(x - Math.cos(a) * l, y - Math.sin(a) * l); g.quadraticCurveTo(x, y + (rn() - 0.5) * l, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    // rivers
    for (const rv of c.rivers) {
      for (const [w, cl] of [[px * 2.6, 'rgba(40,60,50,0.35)'], [px * 1.7, P.river], [px * 0.6, 'rgba(190,220,230,0.55)']]) {
        g.strokeStyle = cl; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.beginPath();
        rv.forEach(([x, y], i) => { const X = x * px, Y = y * px; if (!i) g.moveTo(X, Y); else { const [x0, y0] = rv[i - 1]; g.quadraticCurveTo(x0 * px, y0 * px, (x0 + x) / 2 * px, (y0 + y) / 2 * px); } });
        const [lx, ly] = rv[rv.length - 1]; g.lineTo(lx * px, ly * px); g.stroke();
      }
    }
    // paper grain
    const gi = g.getImageData(0, 0, cw, ch), D = gi.data;
    for (let i = 0; i < D.length; i += 4) { const n = (rn() - 0.5) * 14; D[i] += n; D[i + 1] += n; D[i + 2] += n; }
    g.putImageData(gi, 0, 0);
    const tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding; tex.anisotropy = 4;
    return tex;
  }
  function wood() {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512; const g = cv.getContext('2d');
    g.fillStyle = '#3b2617'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 140; i++) { const y = Math.random() * 512; g.strokeStyle = `rgba(${90 + Math.random() * 60 | 0},${55 + Math.random() * 30 | 0},${30 + Math.random() * 20 | 0},${0.15 + Math.random() * 0.25})`; g.lineWidth = 1 + Math.random() * 4; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x * 0.02 + i) * 5); g.stroke(); }
    const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(4, 4); t.encoding = T.sRGBEncoding; return t;
  }

  // ---------- figurines: a painted soldier on a round base ----------
  function makeFigGeo() {
    const prof = [[0, 0.03], [0.07, 0.03], [0.068, 0.05], [0.05, 0.14], [0.034, 0.19], [0.028, 0.205], [0, 0.205]].map(([x, y]) => new T.Vector2(x, y));
    const robe = new T.LatheGeometry(prof, 10);
    const base = new T.CylinderGeometry(0.085, 0.09, 0.03, 16); base.translate(0, 0.015, 0);
    const head = new T.SphereGeometry(0.033, 10, 8); head.translate(0, 0.235, 0);
    const helm = new T.ConeGeometry(0.036, 0.05, 10); helm.translate(0, 0.275, 0);
    const shield = new T.CylinderGeometry(0.048, 0.048, 0.012, 12); shield.rotateZ(Math.PI / 2); shield.translate(0.055, 0.12, 0.01);
    const spear = new T.CylinderGeometry(0.005, 0.005, 0.36, 5); spear.translate(-0.05, 0.2, 0);
    const tip = new T.ConeGeometry(0.012, 0.04, 5); tip.translate(-0.05, 0.4, 0);
    return { robe, base, head, helm, shield, spear, tip };
  }
  const MAT = {};
  function mat(key, color, o = {}) { const k = key + color; if (!MAT[k]) MAT[k] = new T.MeshStandardMaterial(Object.assign({ color, roughness: 0.6, metalness: 0.05 }, o)); return MAT[k]; }
  function figurine(col, dk) {
    const f = new T.Group(), G = figGeo;
    const add = (g, m) => { const x = new T.Mesh(g, m); x.castShadow = true; f.add(x); return x; };
    add(G.base, mat('base', '#2a1d12', { roughness: 0.5 }));
    add(G.robe, mat('robe', col, { roughness: 0.55 }));
    add(G.head, mat('skin', '#c9935f'));
    add(G.helm, mat('helm', '#b8913f', { metalness: 0.6, roughness: 0.35 }));
    add(G.shield, mat('shield', dk, { roughness: 0.45 }));
    add(G.spear, mat('spear', '#6b4a2a'));
    add(G.tip, mat('tip', '#d8d2c0', { metalness: 0.7, roughness: 0.3 }));
    f.scale.setScalar(unit * 21);
    return f;
  }

  // ---------- buildings from the main game's sculpted models ----------
  async function loadModels(cc) {
    const CT = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
    const toLin = c => c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    const read = (j, bin, idx) => {
      const a = j.accessors[idx], bv = j.bufferViews[a.bufferView], A = CT[a.componentType], n = NC[a.type], sz = A.BYTES_PER_ELEMENT;
      const stride = bv.byteStride || n * sz, start = bin.byteOffset + (bv.byteOffset || 0) + (a.byteOffset || 0), w = stride / sz;
      const div = a.normalized ? { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[a.componentType] : 1;
      const len = (a.count - 1) * w + n, src = start % sz ? new A(bin.buffer.slice(start, start + len * sz)) : new A(bin.buffer, start, len), out = new Float32Array(a.count * n);
      for (let i = 0; i < a.count; i++) for (let c = 0; c < n; c++) { const v = src[i * w + c] / div; out[i * n + c] = a.normalized ? Math.max(-1, v) : v; }
      return { v: out, n };
    };
    const parse = buf => {
      const u8 = new Uint8Array(buf), dv = new DataView(buf), jl = dv.getUint32(12, true), j = JSON.parse(new TextDecoder().decode(u8.subarray(20, 20 + jl)));
      const bo = 20 + jl, bin = u8.subarray(bo + 8, bo + 8 + dv.getUint32(bo, true)), P = [], Cc = [];
      for (const node of j.nodes || []) {
        if (node.mesh === undefined) continue; const s = node.scale || [1, 1, 1], t = node.translation || [0, 0, 0];
        for (const prim of j.meshes[node.mesh].primitives) {
          const pos = read(j, bin, prim.attributes.POSITION), col = prim.attributes.COLOR_0 !== undefined ? read(j, bin, prim.attributes.COLOR_0) : null;
          const ix = prim.indices !== undefined ? read(j, bin, prim.indices).v : null, cnt = ix ? ix.length : pos.v.length / 3;
          for (let k = 0; k < cnt; k++) { const i = ix ? ix[k] : k; P.push(pos.v[i * 3] * s[0] + t[0], pos.v[i * 3 + 1] * s[1] + t[1], pos.v[i * 3 + 2] * s[2] + t[2]); if (col) Cc.push(toLin(col.v[i * col.n]), toLin(col.v[i * col.n + 1]), toLin(col.v[i * col.n + 2])); else Cc.push(0.5, 0.5, 0.5); }
        }
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(Cc, 3));
      g.computeVertexNormals(); g.computeBoundingBox();
      const b = g.boundingBox; g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); g.computeBoundingBox();
      return g;
    };
    await Promise.all(['village', 'town', 'castle', 'farm', 'mine', 'shrine', 'sign'].map(async k => {
      try { models[k] = parse(await loadModel(`${ROOT}assets/models/${cc}-${k}`)); } catch (e) { /* drawn fallback below */ }
    }));
  }
  const bmat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, flatShading: true });
  function piece(kind, h) {
    const g = models[kind];
    if (g) { const m = new T.Mesh(g, bmat), s = h / Math.max(0.01, g.boundingBox.max.y); m.scale.setScalar(s); m.castShadow = true; m.receiveShadow = true; return m; }
    // fallback: a little block house with a roof
    const grp = new T.Group(), wall = new T.Mesh(new T.BoxGeometry(h * 0.8, h * 0.55, h * 0.7), mat('wall', '#d8c49a')), roof = new T.Mesh(new T.ConeGeometry(h * 0.62, h * 0.45, 4), mat('roof', '#8a4a2c'));
    wall.position.y = h * 0.275; roof.position.y = h * 0.775; roof.rotation.y = Math.PI / 4; wall.castShadow = roof.castShadow = true; grp.add(wall, roof); return grp;
  }

  // ---------- build the board ----------
  // the main game's .glb files; a preview host that can't serve .glb gets the same bytes as base64 in .json
  async function loadModel(base) {
    if (window.PHONE_MODELS_AS_JSON) {
      const r = await fetch(base + '.glb.json'); if (!r.ok) throw 0;
      const b = atob((await r.json()).glb), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer;
    }
    const r = await fetch(base + '.glb'); if (!r.ok) throw 0; return r.arrayBuffer();
  }
  async function init(el, c, g, opt) {
    host = el; camp = c; geo = g; onTap = opt.onTap; ROOT = opt.root || ''; chipLayer = opt.chips;
    unit = S0 / Math.max(geo.W, geo.H);
    R = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); R.outputEncoding = T.sRGBEncoding;
    R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
    el.appendChild(R.domElement);
    scene = new T.Scene(); scene.background = new T.Color('#1b120b'); scene.fog = new T.Fog('#1b120b', 18, 34);
    cam = new T.PerspectiveCamera(34, 1, 0.1, 100);
    // light: warm lamp over the table, a cool fill from the window side
    scene.add(new T.HemisphereLight('#ffe9c4', '#2a1a10', 0.55));
    const key = new T.DirectionalLight('#ffe2b0', 1.35); key.position.set(-4, 10, 6); key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024); const sc = key.shadow.camera; sc.left = sc.bottom = -7; sc.right = sc.top = 7; sc.near = 1; sc.far = 30; key.shadow.bias = -0.0008; key.shadow.normalBias = 0.02;
    scene.add(key); const fill = new T.DirectionalLight('#9fb8d8', 0.35); fill.position.set(6, 5, -4); scene.add(fill);
    // table and cloth
    const table = new T.Mesh(new T.PlaneGeometry(60, 60), new T.MeshStandardMaterial({ map: wood(), roughness: 0.75 })); table.rotation.x = -Math.PI / 2; table.position.y = -0.02; table.receiveShadow = true; scene.add(table);
    const tex = paint(c), bw = geo.W * unit, bh = geo.H * unit;
    const cloth = new T.Mesh(new T.PlaneGeometry(bw, bh), new T.MeshStandardMaterial({ map: tex, roughness: 0.95, color: '#b9ab92' })); cloth.rotation.x = -Math.PI / 2; cloth.receiveShadow = true; scene.add(cloth);
    // a gilt frame around the cloth
    const fm = mat('frame', '#8a6d33', { metalness: 0.55, roughness: 0.35 }), fw = 0.12;
    for (const [w, d, x, z] of [[bw + fw * 2, fw, 0, -bh / 2 - fw / 2], [bw + fw * 2, fw, 0, bh / 2 + fw / 2], [fw, bh, -bw / 2 - fw / 2, 0], [fw, bh, bw / 2 + fw / 2, 0]]) { const m = new T.Mesh(new T.BoxGeometry(w, 0.06, d), fm); m.position.set(x, 0.03, z); m.castShadow = m.receiveShadow = true; scene.add(m); }
    // region tiles
    tex.wrapS = tex.wrapT = T.ClampToEdgeWrapping;
    const ttex = tex.clone(); ttex.needsUpdate = true; ttex.repeat.set(1 / bw, 1 / bh); ttex.offset.set(0.5, 0.5);
    figGeo = makeFigGeo();
    c.regions.forEach((rg, i) => {
      const shapes = [], ls = PhoneGeo.loops(geo, i);
      const outer = ls.filter(l => PhoneGeo.area(l) > 0), holes = ls.filter(l => PhoneGeo.area(l) < 0);
      for (const l of outer) {
        const sh = new T.Shape(l.map(([x, y]) => new T.Vector2(W2(x), -H2(y))));
        for (const h of holes) { const [hx, hy] = h[0]; if (inside(l, hx, hy)) sh.holes.push(new T.Path(h.map(([x, y]) => new T.Vector2(W2(x), -H2(y))))); }
        shapes.push(sh);
      }
      const eg = new T.ExtrudeGeometry(shapes, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 2, curveSegments: 1 });
      eg.rotateX(-Math.PI / 2);
      const tmat = new T.MeshStandardMaterial({ map: ttex, roughness: 0.85, color: '#ffffff', emissive: '#000000' });
      const smat = new T.MeshStandardMaterial({ color: '#6b5a44', roughness: 0.7 });
      const mesh = new T.Mesh(eg, [tmat, smat]); mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData.r = i;
      const grp = new T.Group(); grp.add(mesh); grp.userData.r = i; scene.add(grp);
      const a = geo.anchor[i];
      regs[i] = { grp, mesh, tmat, smat, ax: W2(a.x), az: H2(a.y), rad: Math.max(2, Math.min(a.d, 10)) * unit, figs: [], bld: [], lift: 0, glow: 0, glowCol: null, key: '' };
    });
    await loadModels(c.models);
    // controls: one finger pans, two fingers zoom and turn; a quick touch is a tap
    ctrl = new T.OrbitControls(cam, R.domElement);
    ctrl.enableDamping = true; ctrl.dampingFactor = 0.12; ctrl.screenSpacePanning = false;
    ctrl.minPolarAngle = 0.35; ctrl.maxPolarAngle = 1.05; ctrl.minDistance = 4; ctrl.maxDistance = 22;
    ctrl.touches = { ONE: T.TOUCH.PAN, TWO: T.TOUCH.DOLLY_ROTATE }; ctrl.mouseButtons = { LEFT: T.MOUSE.PAN, MIDDLE: T.MOUSE.DOLLY, RIGHT: T.MOUSE.ROTATE };
    ctrl.addEventListener('change', () => { clampPan(); dirty = true; });
    let down = null;
    R.domElement.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
    R.domElement.addEventListener('pointerup', e => { if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 10 && performance.now() - down.t < 450) tap(e); down = null; });
    window.addEventListener('resize', resize); resize(); fit();
    loop();
  }
  function inside(p, x, y) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, yi] = p[i], [xj, yj] = p[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
  function clampPan() { const t = ctrl.target, mx = geo.W * unit / 2, mz = geo.H * unit / 2; t.x = Math.max(-mx, Math.min(mx, t.x)); t.z = Math.max(-mz, Math.min(mz, t.z)); t.y = 0; }
  function resize() { const w = host.clientWidth, h = host.clientHeight; R.setSize(w, h, false); cam.aspect = w / Math.max(1, h); cam.updateProjectionMatrix(); dirty = true; }
  // frame the land (not the empty sea around it) in the window, tilted like a player leaning over the
  // table, leaving room for the name chips above and the adviser's tip below
  let land = null;
  function landBox() {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let y = 0; y < geo.H; y++) for (let x = 0; x < geo.W; x++) if (geo.lab[y * geo.W + x] >= 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return { x0: W2(x0), x1: W2(x1 + 1), z0: H2(y0), z1: H2(y1 + 1) };
  }
  function fit() {
    land = land || landBox();
    const w = host.clientWidth || 390, h = host.clientHeight || 500, tilt = w / h < 0.95 ? 0.5 : 0.78, cx = (land.x0 + land.x1) / 2, cz = (land.z0 + land.z1) / 2;
    const pad = { l: 34, r: 34, t: 54, b: 86 }; // chips stand above a region; the tip covers the bottom
    const place = d => { ctrl.target.set(cx, 0, cz); cam.position.set(cx, Math.cos(tilt) * d, cz + Math.sin(tilt) * d); cam.lookAt(ctrl.target); cam.updateMatrixWorld(); };
    const fits = () => [[land.x0, 0, land.z0], [land.x1, 0, land.z0], [land.x0, 0, land.z1], [land.x1, 0, land.z1], [land.x0, 0.6, land.z0], [land.x1, 0.6, land.z0]].every(([x, y, z]) => {
      v3.set(x, y, z).project(cam); const X = (v3.x + 1) / 2 * w, Y = (1 - v3.y) / 2 * h; return X >= pad.l && X <= w - pad.r && Y >= pad.t && Y <= h - pad.b; });
    let lo = 2, hi = 60; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; place(m); if (fits()) hi = m; else lo = m; }
    place(hi);
    ctrl.update(); ctrl.maxDistance = hi * 1.4; ctrl.minDistance = Math.min(4, hi * 0.4); dirty = true;
  }
  function tap(e) {
    const r = R.domElement.getBoundingClientRect(), m = new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    const rc = new T.Raycaster(); rc.setFromCamera(m, cam);
    const hit = rc.intersectObjects(regs.map(x => x.grp), true)[0];
    let o = hit && hit.object; while (o && o.userData.r === undefined) o = o.parent;
    if (onTap) onTap(o ? o.userData.r : -1);
  }

  // ---------- keeping the board in step with the game ----------
  function sync(S, c) {
    S.reg.forEach((g, i) => {
      const x = regs[i], h = g.o >= 0 ? c.houses[g.o] : null;
      const key = `${g.o}|${g.t}|${g.lv}|${S.houses[g.o] && S.houses[g.o].cap === i}`;
      x.tmat.color.set(h ? tint(h.col) : '#ffffff'); x.smat.color.set(h ? h.dk : '#6b5a44');
      if (x.key === key) return; x.key = key;
      // buildings: a settlement for the level, plus what the land yields
      for (const b of x.bld) x.grp.remove(b); x.bld = [];
      const isCap = h && S.houses[g.o].cap === i;
      const kind = isCap || g.lv >= 3 ? 'castle' : g.lv === 2 ? 'town' : 'village';
      const s1 = piece(kind, unit * (kind === 'castle' ? 9 : kind === 'town' ? 7.5 : 6)); s1.position.set(x.ax, 0.2, x.az); x.grp.add(s1); x.bld.push(s1);
      const yk = { grain: 'farm', gold: c.models === 'irq' ? 'sign' : 'mine', inf: 'shrine' }[c.regions[i].t];
      const s2 = piece(yk, unit * 5); s2.position.set(x.ax + x.rad * 0.55, 0.2, x.az - x.rad * 0.45); s2.rotation.y = 0.6; x.grp.add(s2); x.bld.push(s2);
      // figurines in a loose ring in front of the settlement (up to 6 shown; the chip has the count)
      for (const f of x.figs) x.grp.remove(f); x.figs = [];
      const n = Math.min(6, g.t), col = h ? h.col : '#8b8475', dk = h ? h.dk : '#4a4438';
      for (let k = 0; k < n; k++) {
        const f = figurine(col, dk), a = -2.2 + (k - (n - 1) / 2) * 0.62, rr = x.rad * 0.62;
        f.position.set(x.ax + Math.cos(a) * rr * 0.9 - x.rad * 0.15, 0.2, x.az - Math.sin(a) * rr * 0.6 + x.rad * 0.35);
        f.rotation.y = 0.3 + (k % 3) * 0.2; x.grp.add(f); x.figs.push(f);
      }
    });
    dirty = true;
  }
  const tint = hex => { const c = new T.Color(hex), w = new T.Color('#ffffff'); return w.lerp(c, 0.5); };

  // highlight: 'sel' lifts the region in gold; 'target' makes it breathe; 'danger' red
  function highlight(sel, targets, kind) {
    regs.forEach((x, i) => {
      x.liftTo = i === sel ? 0.12 : 0; x.glowCol = i === sel ? '#e6c983' : targets && targets.includes(i) ? (kind === 'attack' ? '#ff6a4a' : '#9fd79a') : null;
    });
    dirty = true;
  }
  // a little army hops from one region to another
  function marchAnim(from, to, n, c, owner, done) {
    const a = regs[from], b = regs[to], h = owner >= 0 ? c.houses[owner] : null, k = Math.min(n, 4), figs = [];
    for (let i = 0; i < k; i++) { const f = figurine(h ? h.col : '#8b8475', h ? h.dk : '#4a4438'); scene.add(f); figs.push(f); }
    tweens.push({ t0: performance.now(), dur: 700, fn: t => figs.forEach((f, i) => { const e = Math.min(1, Math.max(0, t * 1.25 - i * 0.08)), x = a.ax + (b.ax - a.ax) * e + (i - k / 2) * unit * 3, z = a.az + (b.az - a.az) * e; f.position.set(x, 0.2 + Math.sin(e * Math.PI) * 0.7, z); }), done: () => { figs.forEach(f => scene.remove(f)); done && done(); } });
    dirty = true;
  }
  function pulse(r, col) { const x = regs[r]; x.flash = { col, t0: performance.now() }; dirty = true; }
  // screen position of a region's anchor, for the HTML chips
  function project(i, y = 0.62) { const x = regs[i]; v3.set(x.ax, y + x.lift, x.az); v3.project(cam); return { x: (v3.x + 1) / 2 * host.clientWidth, y: (1 - v3.y) / 2 * host.clientHeight, vis: v3.z < 1 }; }

  function loop(now = 0) {
    raf = requestAnimationFrame(loop);
    ctrl.update();
    let moving = false;
    for (let i = tweens.length - 1; i >= 0; i--) { const tw = tweens[i], k = Math.min(1, (now - tw.t0) / tw.dur); tw.fn(k); moving = true; if (k >= 1) { tweens.splice(i, 1); tw.done && tw.done(); } }
    const breathe = 0.5 + 0.5 * Math.sin(now / 260);
    for (const x of regs) {
      const lt = x.liftTo || 0; if (Math.abs(x.lift - lt) > 0.002) { x.lift += (lt - x.lift) * 0.25; x.grp.position.y = x.lift; moving = true; }
      if (x.glowCol) { x.tmat.emissive.set(x.glowCol); x.tmat.emissiveIntensity = x.glowCol === '#e6c983' ? 0.32 : 0.12 + breathe * 0.28; moving = true; }
      else if (x.flash) { const k = (now - x.flash.t0) / 900; if (k >= 1) { x.flash = null; x.tmat.emissiveIntensity = 0; } else { x.tmat.emissive.set(x.flash.col); x.tmat.emissiveIntensity = (1 - k) * 0.7; } moving = true; }
      else if (x.tmat.emissiveIntensity) { x.tmat.emissiveIntensity = 0; dirty = true; }
    }
    if (moving || dirty || now - last > 1000) { R.render(scene, cam); last = now; dirty = false; if (opt_onFrame) opt_onFrame(); }
  }
  let opt_onFrame = null;
  return { init, sync, highlight, marchAnim, pulse, project, fit, onFrame: f => { opt_onFrame = f; }, get ready() { return !!R; } };
})();
