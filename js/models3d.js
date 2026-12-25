// models3d.js: the sculpted landmark models on the 3D map (made with Meshy, baked by tools/meshy-bake.py).
// Each model is a small glTF binary (tools/meshy-bake-textured.py): 16-bit positions, normals, and one painted
// 512-pixel picture. The older kind, one flat colour per facet, still loads (the title screen's port uses it).
// Only the country on the table is loaded, about 1.5 MB. world3d.js draws every copy of a model in one instanced
// draw call. If a model is missing or fails to load, world3d.js builds that piece
// from primitives instead, as it always did. Scenery only: nothing here touches the rules.
const MODELS3D = (() => {
  // w: widest footprint side, h: tallest height, both in units of the province's scenery scale
  const LIST = {
    'tur-castle': ['assets/models/tur-castle.glb', 1.15, 1.0], 'tur-shrine': ['assets/models/tur-shrine.glb', 0.8, 0.95], 'tur-sign': ['assets/models/tur-sign.glb', 0.95, 0.6],
    'irq-castle': ['assets/models/irq-castle.glb', 1.15, 0.8], 'irq-shrine': ['assets/models/irq-shrine.glb', 0.8, 0.95], 'irq-sign': ['assets/models/irq-sign.glb', 0.5, 1.05],
    'pak-castle': ['assets/models/pak-castle.glb', 1.15, 0.85], 'pak-shrine': ['assets/models/pak-shrine.glb', 0.85, 0.85], 'pak-sign': ['assets/models/pak-sign.glb', 0.8, 0.85],
    'chn-castle': ['assets/models/chn-castle.glb', 1.15, 0.9], 'chn-shrine': ['assets/models/chn-shrine.glb', 0.55, 1.0], 'chn-sign': ['assets/models/chn-sign.glb', 1.0, 0.6],
    'jpn-castle': ['assets/models/jpn-castle.glb', 1.0, 1.0], 'jpn-shrine': ['assets/models/jpn-shrine.glb', 0.85, 0.75], 'jpn-sign': ['assets/models/jpn-sign.glb', 0.55, 1.0],
    'usa-castle': ['assets/models/usa-castle.glb', 1.15, 0.6], 'usa-shrine': ['assets/models/usa-shrine.glb', 0.7, 1.0], 'usa-sign': ['assets/models/usa-sign.glb', 0.95, 0.8],
    'irl-castle': ['assets/models/irl-castle.glb', 0.8, 1.0], 'irl-shrine': ['assets/models/irl-shrine.glb', 0.8, 1.0], 'irl-sign': ['assets/models/irl-sign.glb', 0.9, 0.6],
    'gbr-castle': ['assets/models/gbr-castle.glb', 1.15, 0.9], 'gbr-shrine': ['assets/models/gbr-shrine.glb', 0.85, 0.85], 'gbr-sign': ['assets/models/gbr-sign.glb', 1.0, 0.45],
  };
  // the countryside pieces of every campaign: a town quarter, a village, a farmstead and a mine (an oil field in Iraq).
  // Sized by footprint only, so a tall headframe and a low terrace of houses cover the same patch of ground.
  const COUNTRY = {
    'tur-town': ['assets/models/tur-town.glb', 1.15], 'tur-village': ['assets/models/tur-village.glb', 0.95], 'tur-farm': ['assets/models/tur-farm.glb', 1.0], 'tur-mine': ['assets/models/tur-mine.glb', 0.95],
    'irq-town': ['assets/models/irq-town.glb', 1.15], 'irq-village': ['assets/models/irq-village.glb', 0.95], 'irq-farm': ['assets/models/irq-farm.glb', 1.0], 'irq-mine': ['assets/models/irq-mine.glb', 0.95],
    'pak-town': ['assets/models/pak-town.glb', 1.15], 'pak-village': ['assets/models/pak-village.glb', 0.95], 'pak-farm': ['assets/models/pak-farm.glb', 1.0], 'pak-mine': ['assets/models/pak-mine.glb', 0.95],
    'chn-town': ['assets/models/chn-town.glb', 1.15], 'chn-village': ['assets/models/chn-village.glb', 0.95], 'chn-farm': ['assets/models/chn-farm.glb', 1.0], 'chn-mine': ['assets/models/chn-mine.glb', 0.95],
    'jpn-town': ['assets/models/jpn-town.glb', 1.15], 'jpn-village': ['assets/models/jpn-village.glb', 0.95], 'jpn-farm': ['assets/models/jpn-farm.glb', 1.0], 'jpn-mine': ['assets/models/jpn-mine.glb', 0.95],
    'usa-town': ['assets/models/usa-town.glb', 1.15], 'usa-village': ['assets/models/usa-village.glb', 0.95], 'usa-farm': ['assets/models/usa-farm.glb', 1.0], 'usa-mine': ['assets/models/usa-mine.glb', 0.95],
    'irl-town': ['assets/models/irl-town.glb', 1.15], 'irl-village': ['assets/models/irl-village.glb', 0.95], 'irl-farm': ['assets/models/irl-farm.glb', 1.0], 'irl-mine': ['assets/models/irl-mine.glb', 0.95],
    'gbr-town': ['assets/models/gbr-town.glb', 1.15], 'gbr-village': ['assets/models/gbr-village.glb', 0.95], 'gbr-farm': ['assets/models/gbr-farm.glb', 1.0], 'gbr-mine': ['assets/models/gbr-mine.glb', 0.95],
  };
  // Will's own picks from the Meshy community (all CC0, free for any use). One model may serve several countries.
  // A name with ~2, ~3 is another version of the same piece: world3d.js deals the versions out across the map.
  const PICK = {
    redroof: 'assets/models/pick-redroof.glb', sunbaked: 'assets/models/pick-sunbaked.glb', citadel: 'assets/models/pick-citadel.glb', keep: 'assets/models/pick-keep.glb', oasis: 'assets/models/pick-oasis.glb', spice: 'assets/models/pick-spice.glb',
    victorian: 'assets/models/pick-victorian.glb', barn: 'assets/models/pick-barn.glb', tractor: 'assets/models/pick-tractor.glb', hacienda: 'assets/models/pick-hacienda.glb', timberrow: 'assets/models/pick-timberrow.glb', market: 'assets/models/pick-market.glb',
    gatehouse: 'assets/models/pick-gatehouse.glb', cottage: 'assets/models/pick-cottage.glb', timber: 'assets/models/pick-timber.glb', windmill: 'assets/models/pick-windmill.glb', mosskeep: 'assets/models/pick-mosskeep.glb', chapel: 'assets/models/pick-chapel.glb', dragon: 'assets/models/pick-dragon.glb',
    jpnhouse: 'assets/models/jpn-house.glb', chnhouse: 'assets/models/chn-house.glb', irlhouse: 'assets/models/irl-house.glb',
  };
  const MORE = {
    'tur-house': ['redroof', 0.5], 'tur-house~2': ['sunbaked', 0.52], 'tur-village~2': ['citadel', 0.8],
    'irq-house': ['oasis', 0.56], 'irq-house~2': ['sunbaked', 0.52], 'irq-castle~2': ['keep', 1.05], 'irq-stall': ['spice', 0.34],
    'pak-house': ['sunbaked', 0.52], 'pak-house~2': ['oasis', 0.54], 'pak-castle~2': ['keep', 1.05], 'pak-stall': ['spice', 0.34],
    'chn-house': ['chnhouse', 0.72], 'chn-sign~2': ['dragon', 0.62],
    'jpn-house': ['jpnhouse', 0.56],
    'usa-house': ['victorian', 0.52], 'usa-dryhouse': ['hacienda', 0.68], 'usa-farm~2': ['barn', 0.85], 'usa-tractor': ['tractor', 0.3],
    'gbr-house': ['cottage', 0.5], 'gbr-house~2': ['timber', 0.52], 'gbr-village~2': ['timberrow', 1.0], 'gbr-town~2': ['market', 0.85], 'gbr-castle~2': ['gatehouse', 0.62], 'gbr-shrine~2': ['chapel', 0.62], 'gbr-mill': ['windmill', 0.5],
    'irl-house': ['irlhouse', 0.7], 'irl-house~2': ['cottage', 0.48], 'irl-castle~2': ['mosskeep', 0.62], 'irl-shrine~2': ['chapel', 0.62], 'irl-mill': ['windmill', 0.5],
  };
  for (const k in MORE) LIST[k] = [PICK[MORE[k][0]], MORE[k][1], 9];
  for (const k in COUNTRY) LIST[k] = [COUNTRY[k][0], COUNTRY[k][1], 9];
  const BIG = 1.3; // sculpted pieces stand a little larger than the primitive ones they replace, so they read from afar
  const st = { geo: {}, size: {}, pic: {}, ready: false, failed: [], onReady: null, ms: 0 };
  const CT = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
  const NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const toLin = c => c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);

  // read one accessor into a plain float array, dequantising normalised integers
  function read(j, bin, idx) {
    const a = j.accessors[idx], bv = j.bufferViews[a.bufferView], A = CT[a.componentType], n = NC[a.type], sz = A.BYTES_PER_ELEMENT;
    const stride = bv.byteStride || n * sz, start = bin.byteOffset + (bv.byteOffset || 0) + (a.byteOffset || 0), w = stride / sz;
    const div = a.normalized ? { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[a.componentType] : 1;
    const len = (a.count - 1) * w + n, src = start % sz ? new A(bin.buffer.slice(start, start + len * sz)) : new A(bin.buffer, start, len), out = new Float32Array(a.count * n);
    for (let i = 0; i < a.count; i++) for (let c = 0; c < n; c++) { const v = src[i * w + c] / div; out[i * n + c] = a.normalized ? Math.max(-1, v) : v; }
    return { v: out, n };
  }
  // a glTF binary with one or more primitives (POSITION and COLOR_0) into one non-indexed geometry
  function parse(buf) {
    const u8 = new Uint8Array(buf), dv = new DataView(buf);
    if (dv.getUint32(0, true) !== 0x46546C67) throw new Error('not a GLB');
    const jl = dv.getUint32(12, true), j = JSON.parse(new TextDecoder().decode(u8.subarray(20, 20 + jl)));
    const bo = 20 + jl, bin = u8.subarray(bo + 8, bo + 8 + dv.getUint32(bo, true));
    const P = [], Cc = [];
    for (const node of j.nodes || []) {
      if (node.mesh === undefined) continue;
      const s = node.scale || [1, 1, 1], t = node.translation || [0, 0, 0];
      for (const prim of j.meshes[node.mesh].primitives) {
        const pos = read(j, bin, prim.attributes.POSITION), col = prim.attributes.COLOR_0 !== undefined ? read(j, bin, prim.attributes.COLOR_0) : null;
        const ix = prim.indices !== undefined ? read(j, bin, prim.indices).v : null, cnt = ix ? ix.length : pos.v.length / 3;
        for (let k = 0; k < cnt; k++) {
          const i = ix ? ix[k] : k;
          P.push(pos.v[i * 3] * s[0] + t[0], pos.v[i * 3 + 1] * s[1] + t[1], pos.v[i * 3 + 2] * s[2] + t[2]);
          if (col) Cc.push(toLin(col.v[i * col.n]), toLin(col.v[i * col.n + 1]), toLin(col.v[i * col.n + 2])); else Cc.push(0.5, 0.5, 0.5);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3));
    g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  }
  // a painted model: one indexed mesh with normals and picture coordinates. The arrays go to the graphics card as they
  // are stored, small; the node's scale is applied by the vertex positions being read out as floats here.
  function parsePainted(buf) {
    const u8 = new Uint8Array(buf), dv = new DataView(buf), jl = dv.getUint32(12, true), j = JSON.parse(new TextDecoder().decode(u8.subarray(20, 20 + jl)));
    if (!j.images) return null;
    const bo = 20 + jl, bin = u8.subarray(bo + 8, bo + 8 + dv.getUint32(bo, true)), node = j.nodes.find(n => n.mesh !== undefined), pr = j.meshes[node.mesh].primitives[0], s = node.scale || [1, 1, 1], t = node.translation || [0, 0, 0];
    const p = read(j, bin, pr.attributes.POSITION).v; for (let i = 0; i < p.length; i++) p[i] = p[i] * s[i % 3] + t[i % 3];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(read(j, bin, pr.attributes.NORMAL).v, 3)); g.setAttribute('uv', new THREE.BufferAttribute(read(j, bin, pr.attributes.TEXCOORD_0).v, 2));
    const ia = j.accessors[pr.indices], ib = j.bufferViews[ia.bufferView], o = bin.byteOffset + (ib.byteOffset || 0) + (ia.byteOffset || 0), A = CT[ia.componentType];
    g.setIndex(new THREE.BufferAttribute(new A(bin.buffer.slice(o, o + ia.count * A.BYTES_PER_ELEMENT)), 1));
    g.computeBoundingBox(); g.computeBoundingSphere();
    const im = j.images[0], iv = j.bufferViews[im.bufferView];
    return { g, pic: new Blob([bin.slice(iv.byteOffset || 0, (iv.byteOffset || 0) + iv.byteLength)], { type: im.mimeType }) };
  }
  async function picture(blob) {
    const t = new THREE.Texture(); t.flipY = false; t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    const url = URL.createObjectURL(blob), im = new Image(); im.src = url;
    try { await im.decode(); } finally { URL.revokeObjectURL(url); }
    t.image = im; t.needsUpdate = true; return t;
  }
  const byUrl = {}; // two countries sharing a model share its data
  async function loadOne(key) {
    const url = LIST[key][0], m = await (byUrl[url] || (byUrl[url] = fetchModel(url)));
    st.geo[key] = m.g; st.size[key] = m.g.boundingBox.max.y; if (m.t) st.pic[key] = m.t;
  }
  async function fetchModel(url) {
    // a page opened straight from disk can't fetch its neighbours; the single-file build embeds them as data: URLs
    if (location.protocol === 'file:' && !/^data:/.test(url)) throw new Error('file');
    const r = await fetch(url); if (!r.ok) throw new Error(r.status);
    // the single-file build ships each model gzipped (about a third of the size); unpack it here
    const buf = /^data:application\/gzip/.test(url) ? await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : await r.arrayBuffer();
    const m = parsePainted(buf); return m ? { g: m.g, t: await picture(m.pic) } : { g: parse(buf) };
  }
  // load one country's models (once); world3d.js asks for them as it lays out the board, the setup screen a little before
  const asked = {};
  st.need = id => {
    if (!window.THREE) return Promise.resolve();
    if (asked[id]) return asked[id];
    const t0 = performance.now(), keys = Object.keys(LIST).filter(k => k.startsWith(id + '-'));
    st.ready = false;
    return asked[id] = Promise.all(keys.map(k => loadOne(k).catch(() => st.failed.push(k)))).then(() => {
      st.done[id] = true; st.ready = Object.keys(asked).every(k => st.done[k]); st.ms = Math.round(performance.now() - t0);
      if (st.onReady) st.onReady(id);
    });
  };
  st.done = {};
  // the geometry and its scale for a given footprint scale s, or null to fall back to primitives
  st.get = (key, s) => {
    const g = st.geo[key]; if (!g) return null;
    const [, w, h] = LIST[key]; return { g, k: BIG * Math.min(w * s, h * s / Math.max(0.05, st.size[key])) };
  };
  // the versions of a piece that this country has: 'castle' gives castle, castle~2...
  const versions = {};
  st.versions = (id, piece) => versions[id + piece] || (versions[id + piece] = Object.keys(LIST).filter(k => k === `${id}-${piece}` || k.startsWith(`${id}-${piece}~`)));
  st.keys = () => Object.keys(LIST);
  st.parse = parse;
  return st;
})();
