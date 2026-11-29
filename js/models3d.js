// models3d.js: the sculpted landmark models on the 3D map (made with Meshy, baked by tools/meshy-bake.py).
// Each model is a tiny glTF binary: 16-bit positions (KHR_mesh_quantization) and one sRGB colour per facet,
// no textures, so it shades exactly like the map's own flat-shaded scenery. world3d.js draws every copy of
// a model in one instanced draw call. If a model is missing or fails to load, world3d.js builds that piece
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
  for (const k in COUNTRY) LIST[k] = [COUNTRY[k][0], COUNTRY[k][1], 9];
  const BIG = 1.3; // sculpted pieces stand a little larger than the primitive ones they replace, so they read from afar
  const st = { geo: {}, size: {}, ready: false, failed: [], onReady: null, ms: 0 };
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
  async function loadOne(key) {
    const [url] = LIST[key];
    // a page opened straight from disk can't fetch its neighbours; the single-file build embeds them as data: URLs
    if (location.protocol === 'file:' && !/^data:/.test(url)) throw new Error('file');
    const r = await fetch(url); if (!r.ok) throw new Error(r.status);
    // the single-file build ships each model gzipped (about a third of the size); unpack it here
    const g = parse(/^data:application\/gzip/.test(url) ? await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : await r.arrayBuffer());
    st.geo[key] = g; st.size[key] = g.boundingBox.max.y;
  }
  st.load = async () => {
    if (!window.THREE || st.loading) return st.loading;
    const t0 = performance.now();
    st.loading = Promise.all(Object.keys(LIST).map(k => loadOne(k).catch(() => st.failed.push(k))));
    await st.loading;
    st.ready = true; st.ms = Math.round(performance.now() - t0);
    if (st.onReady) st.onReady();
  };
  // the geometry and its scale for a given footprint scale s, or null to fall back to primitives
  st.get = (key, s) => {
    const g = st.geo[key]; if (!g) return null;
    const [, w, h] = LIST[key]; return { g, k: BIG * Math.min(w * s, h * s / Math.max(0.05, st.size[key])) };
  };
  st.keys = () => Object.keys(LIST);
  st.parse = parse;
  st.load();
  return st;
})();
