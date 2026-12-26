// look3d.js: the light, the lens and the living shapes of the 3D board (js/world3d.js places everything).
//   sky      a painted sky that lights every surface from all around, so nothing is ever flat grey in the shade
//   lens     what a camera adds: soft shade where things touch, glow on bright edges, colour grading, a gentle
//            vignette, and a miniature-model blur when you come close. Number tokens and arms are drawn after it, crisp.
//   shapes   trees, mountains and hills, each a few sculpted originals drawn many times over with their own tint
//   clouds   a slow bank of cloud around the edge of the map
// Scenery only: nothing here touches the rules. On Low quality the lens and the clouds are off.
const LOOK3D = window.THREE && (() => {
  const T = THREE, lin = h => new T.Color(h).convertSRGBToLinear();

  // ---------- the sky ----------
  const SUN_DIR = new T.Vector3(-0.52, 0.66, -0.54).normalize();
  function sky(renderer, tone = {}) {
    const m = new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false,
      uniforms: { uTop: { value: lin(tone.top || '#4f8fd0') }, uMid: { value: lin(tone.mid || '#dfe9ee') }, uLow: { value: lin(tone.low || '#8d7a58') }, uSun: { value: SUN_DIR } },
      vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 uTop, uMid, uLow, uSun; varying vec3 vD;
        void main(){ vec3 d = normalize(vD); float s = max(dot(d, uSun), 0.0);
          vec3 c = d.y > 0.0 ? mix(uMid, uTop, pow(d.y, 0.55)) : mix(uMid * 0.7, uLow * 0.45, pow(min(1.0, -d.y * 3.0), 0.6));
          c += vec3(1.0, 0.72, 0.40) * (pow(s, 6.0) * 0.55 + pow(s, 60.0) * 2.4);
          gl_FragColor = vec4(c, 1.0); }`,
    });
    const s = new T.Scene(), ball = new T.Mesh(new T.SphereGeometry(10, 32, 20), m), g = new T.PMREMGenerator(renderer); s.add(ball);
    const rt = g.fromScene(s, 0.015, 0.1, 100); g.dispose(); ball.geometry.dispose(); m.dispose();
    return rt.texture;
  }

  // ---------- the lens ----------
  const QUAD_V = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  function lens(renderer) {
    const gl = renderer.getContext();
    if (!renderer.capabilities.isWebGL2 || !gl.getExtension('EXT_color_buffer_float')) return null; // very old graphics: the plain picture
    const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)), qs = new T.Scene(); quad.frustumCulled = false; qs.add(quad);
    const pass = (fragmentShader, uniforms, extra = {}) => new T.ShaderMaterial({ vertexShader: QUAD_V, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...extra });
    const hdr = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, generateMipmaps: false };
    let main = null, ao1, ao2, half, soft, bl = [], W = 0, H = 0, msaa = -1;
    const v2 = () => ({ value: new T.Vector2() }), t0 = () => ({ value: null });
    // shade where surfaces meet: ten looks around each point, on a half-size picture
    const mAO = pass(`#include <packing>
      uniform sampler2D tDepth; uniform vec2 uPx, uTan; uniform float uNear, uFar, uR; varying vec2 vUv;
      float vz(vec2 u){ return perspectiveDepthToViewZ(texture2D(tDepth, u).x, uNear, uFar); }
      vec3 at(vec2 u, float z){ return vec3((u * 2.0 - 1.0) * uTan * -z, z); }
      void main(){
        float z = vz(vUv); if (-z > uFar * 0.6) { gl_FragColor = vec4(1.0); return; }
        vec3 P = at(vUv, z), r = at(vUv + vec2(uPx.x, 0.0), vz(vUv + vec2(uPx.x, 0.0))) - P, l = P - at(vUv - vec2(uPx.x, 0.0), vz(vUv - vec2(uPx.x, 0.0)));
        vec3 u = at(vUv + vec2(0.0, uPx.y), vz(vUv + vec2(0.0, uPx.y))) - P, d = P - at(vUv - vec2(0.0, uPx.y), vz(vUv - vec2(0.0, uPx.y)));
        vec3 N = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
        float pr = clamp(uR / (-z * uTan.y) * 0.5, uPx.y * 3.0, uPx.y * 60.0), o = 0.0;
        float a0 = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) * 6.2831853;
        for (int i = 0; i < 10; i++) { float f = (float(i) + 0.5) / 10.0, a = a0 + float(i) * 2.39996; vec2 q = vUv + vec2(cos(a) * uPx.x / uPx.y, sin(a)) * pr * f;
          vec3 v = at(q, vz(q)) - P; float vv = dot(v, v), k = max(0.0, 1.0 - vv / (uR * uR * 1.6)); o += max(0.0, dot(v, N) - 0.0016 * -z) / (vv + 0.02) * k * k * uR; }
        gl_FragColor = vec4(vec3(clamp(1.0 - o * 0.115, 0.0, 1.0)), 1.0);
      }`, { tDepth: t0(), uPx: v2(), uTan: v2(), uNear: { value: 1 }, uFar: { value: 3000 }, uR: { value: 1 } });
    const mAOB = pass(`#include <packing>
      uniform sampler2D tDepth, tAO; uniform vec2 uPx; uniform float uNear, uFar; varying vec2 vUv;
      float vz(vec2 u){ return perspectiveDepthToViewZ(texture2D(tDepth, u).x, uNear, uFar); }
      void main(){ float z = vz(vUv), s = 0.0, w = 0.0; for (int j = -2; j < 2; j++) for (int i = -2; i < 2; i++) { vec2 q = vUv + (vec2(float(i), float(j)) + 0.5) * uPx; float k = max(0.02, 1.0 - abs(vz(q) - z) * 1.6); s += texture2D(tAO, q).r * k; w += k; } gl_FragColor = vec4(vec3(s / w), 1.0); }`,
      { tDepth: t0(), tAO: t0(), uPx: v2(), uNear: { value: 1 }, uFar: { value: 3000 } });
    const BOX = 'vec3 box(sampler2D t, vec2 u, vec2 p){ return (texture2D(t, u + p * vec2(-1.0, -1.0)).rgb + texture2D(t, u + p * vec2(1.0, -1.0)).rgb + texture2D(t, u + p * vec2(-1.0, 1.0)).rgb + texture2D(t, u + p).rgb) * 0.25; }';
    const mDown = pass(`uniform sampler2D tA; uniform vec2 uPx; uniform float uCut; varying vec2 vUv; ${BOX}
      void main(){ vec3 c = min(box(tA, vUv, uPx), vec3(8.0)); if (uCut > 0.0) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(uCut, uCut * 2.2, l); } gl_FragColor = vec4(c, 1.0); }`, { tA: t0(), uPx: v2(), uCut: { value: 0 } });
    const mTent = pass(`uniform sampler2D tA; uniform vec2 uPx; uniform float uK; varying vec2 vUv; ${BOX}
      void main(){ vec3 c = box(tA, vUv, uPx) * 0.6 + (texture2D(tA, vUv + vec2(uPx.x * 1.6, 0.0)).rgb + texture2D(tA, vUv - vec2(uPx.x * 1.6, 0.0)).rgb + texture2D(tA, vUv + vec2(0.0, uPx.y * 1.6)).rgb + texture2D(tA, vUv - vec2(0.0, uPx.y * 1.6)).rgb) * 0.1; gl_FragColor = vec4(c * uK, 1.0); }`, { tA: t0(), uPx: v2(), uK: { value: 1 } });
    const mUp = mTent.clone(); mUp.blending = T.AdditiveBlending; mUp.transparent = true;
    // the final picture: shade, glow, miniature blur, a filmic curve and the grade
    const mOut = pass(`#include <packing>
      uniform sampler2D tC, tDepth, tAO, tHalf, tSoft, tBloom; uniform float uNear, uFar, uFocus, uMini, uExp, uAO, uGlow, uFlat; uniform vec3 uTone; uniform vec2 uRes; varying vec2 vUv;
      vec3 fit(vec3 v){ return (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081); }
      vec3 aces(vec3 c){ const mat3 A = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777), B = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602); return clamp(B * fit(A * (c / 0.6)), 0.0, 1.0); }
      void main(){
        float dz = texture2D(tDepth, vUv).x, z = -perspectiveDepthToViewZ(dz, uNear, uFar); vec3 c = texture2D(tC, vUv).rgb;
        float ao = mix(1.0, texture2D(tAO, vUv).r, uAO);
        if (uMini > 0.0) { float b = smoothstep(0.10, 0.62, abs(z - uFocus) / uFocus) * uMini; vec3 h = texture2D(tHalf, vUv).rgb, s = texture2D(tSoft, vUv).rgb; c = b < 0.5 ? mix(c, h, b * 2.0) : mix(h, s, b * 2.0 - 1.0); }
        c *= mix(vec3(ao), vec3(1.0), vec3(0.10, 0.06, 0.0) * (1.0 - ao));   // the shade leans warm, like reflected earth
        c += texture2D(tBloom, vUv).rgb * uGlow;
        c = aces(c * uExp);
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = mix(vec3(l), c, mix(1.12, 1.0, uFlat));                                                  // richer colour
        c = mix(c, c * c * (3.0 - 2.0 * c), mix(0.24, 0.05, uFlat));                                 // a little more depth
        c = mix(c, c * mix(vec3(0.90, 0.98, 1.10), vec3(1.03, 1.00, 0.96), smoothstep(0.08, 0.72, l)), 1.0 - uFlat * 0.7); // cool shadows, warm light
        c *= uTone;                                                                                  // the hour of the day (js/watch-tv.js)
        vec2 q = vUv - 0.5; c *= 1.0 - smoothstep(0.32, 0.95, length(q * vec2(1.0, 0.92)) * 1.22) * 0.40 * (1.0 - uFlat * 0.6);
        c = mix(pow(max(c, 0.0), vec3(0.41666)) * 1.055 - 0.055, c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308))));
        c += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
        gl_FragColor = vec4(c, 1.0); gl_FragDepthEXT = dz;
      }`, { tC: t0(), tDepth: t0(), tAO: t0(), tHalf: t0(), tSoft: t0(), tBloom: t0(), uNear: { value: 1 }, uFar: { value: 3000 }, uFocus: { value: 100 }, uMini: { value: 0 }, uExp: { value: 1 }, uAO: { value: 1 }, uGlow: { value: 0.6 }, uFlat: { value: 0 }, uTone: { value: new T.Vector3(1, 1, 1) }, uRes: v2() },
      { depthTest: true, depthWrite: true, depthFunc: T.AlwaysDepth, extensions: { fragDepth: true } });
    const rt = (w, h, o) => new T.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), o);
    function free() { for (const r of [main, ao1, ao2, half, soft, ...bl]) if (r) { if (r.depthTexture) r.depthTexture.dispose(); r.dispose(); } main = null; bl = []; }
    function size(w, h, samples) {
      if (main && w === W && h === H && samples === msaa) return; free(); W = w; H = h; msaa = samples;
      const dt = new T.DepthTexture(w, h, T.UnsignedIntType); dt.minFilter = dt.magFilter = T.NearestFilter;
      main = rt(w, h, { ...hdr, depthBuffer: true, depthTexture: dt, samples });
      ao1 = rt(w / 2, h / 2, { depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter }); ao2 = rt(w / 2, h / 2, { depthBuffer: false });
      half = rt(w / 2, h / 2, hdr); soft = rt(w / 4, h / 4, hdr); for (let k = 0; k < 4; k++) bl.push(rt(w / (4 << k), h / (4 << k), hdr));
    }
    function run(m, to) { quad.material = m; renderer.setRenderTarget(to); renderer.render(qs, cam); }
    const _s = new T.Vector2();
    // o: { focus, mini, exposure, flat, radius, samples }
    function render(scene, camera, o) {
      renderer.getDrawingBufferSize(_s); size(_s.x, _s.y, o.samples);
      const auto = renderer.autoClear, bg = scene.background;
      camera.layers.set(0); renderer.setRenderTarget(main); renderer.render(scene, camera);
      const D = main.depthTexture, tan = Math.tan(camera.fov * Math.PI / 360);
      for (const m of [mAO, mAOB, mOut]) { m.uniforms.tDepth.value = D; m.uniforms.uNear.value = camera.near; m.uniforms.uFar.value = camera.far; }
      renderer.autoClear = false;
      mAO.uniforms.uPx.value.set(1 / ao1.width, 1 / ao1.height); mAO.uniforms.uTan.value.set(tan * camera.aspect, tan); mAO.uniforms.uR.value = o.radius; run(mAO, ao1);
      mAOB.uniforms.tAO.value = ao1.texture; mAOB.uniforms.uPx.value.set(1 / ao1.width, 1 / ao1.height); run(mAOB, ao2);
      const down = (a, b, cut) => { mDown.uniforms.tA.value = a.texture; mDown.uniforms.uPx.value.set(0.5 / b.width, 0.5 / b.height); mDown.uniforms.uCut.value = cut; run(mDown, b); };
      down(main, half, 0);
      if (o.mini > 0) { mTent.uniforms.tA.value = half.texture; mTent.uniforms.uPx.value.set(1.4 / soft.width, 1.4 / soft.height); mTent.uniforms.uK.value = 1; run(mTent, soft); }
      down(half, bl[0], 0.85); for (let k = 1; k < bl.length; k++) down(bl[k - 1], bl[k], 0);
      for (let k = bl.length - 1; k > 0; k--) { mUp.uniforms.tA.value = bl[k].texture; mUp.uniforms.uPx.value.set(1 / bl[k].width, 1 / bl[k].height); mUp.uniforms.uK.value = 0.7; run(mUp, bl[k - 1]); }
      const u = mOut.uniforms; u.tC.value = main.texture; u.tAO.value = ao2.texture; u.tHalf.value = half.texture; u.tSoft.value = soft.texture; u.tBloom.value = bl[0].texture; u.uFocus.value = o.focus; u.uMini.value = o.mini; u.uExp.value = o.exposure; u.uFlat.value = o.flat; if (o.tone) u.uTone.value.fromArray(o.tone); else u.uTone.value.set(1, 1, 1); u.uRes.value.copy(_s);
      run(mOut, null);
      // the counters, on top, at full sharpness, still hidden by whatever stands in front of them
      scene.background = null; camera.layers.set(1); renderer.render(scene, camera);
      camera.layers.enableAll(); scene.background = bg; renderer.autoClear = auto;
    }
    return { render, free };
  }

  // ---------- shapes ----------
  // each vertex holds its own colour and "mixw": how much of the copy's tint it takes, and how light that tint is there
  function shape() { return { p: [], n: [], c: [], m: [] }; }
  function put(o, g, mat, col, w, shade, nrm) {
    const a = g.index ? g.toNonIndexed() : g, P = a.attributes.position, N = a.attributes.normal, v = new T.Vector3(), q = new T.Vector3(), nm = new T.Matrix3().getNormalMatrix(mat), k = lin(col);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(mat); q.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); if (nrm) nrm(q, v);
      o.p.push(v.x, v.y, v.z); o.n.push(q.x, q.y, q.z); const f = typeof shade === 'function' ? shade(v, q) : shade; o.c.push(k.r * f, k.g * f, k.b * f); o.m.push(w, f);
    }
  }
  function done(o) {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(o.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(o.c, 3)); g.setAttribute('mixw', new T.Float32BufferAttribute(o.m, 2));
    g.computeBoundingBox(); g.computeBoundingSphere(); return g;
  }
  const M = (x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz));
  const rnd = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  // a crown of leaf clumps round a heart; the light catches the top of the whole crown, not each ball separately
  function crown(o, balls, cy, top, lumpy = 0.16) {
    const ball = new T.SphereGeometry(1, 7, 5);
    for (const [x, y, z, r, sy] of balls) {
      const g = ball.clone(), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const a = Math.sin(P.getX(i) * 7 + x * 40) * Math.cos(P.getZ(i) * 6 + z * 40 + P.getY(i) * 5) * lumpy; P.setXYZ(i, P.getX(i) * (1 + a), P.getY(i) * (1 + a), P.getZ(i) * (1 + a)); }
      put(o, g, M(x, y, z, r, r * (sy || 0.86), r, 0, x * 9 + z * 5), '#ffffff', 1, (v, n) => 0.50 + 0.62 * Math.max(0, Math.min(1, (v.y - cy + 0.18) / (top - cy + 0.18))) + 0.10 * n.y, (n, v) => { n.multiplyScalar(0.55).add(new T.Vector3(v.x * 1.4, (v.y - cy) * 1.6 + 0.16, v.z * 1.4)).normalize(); });
    }
  }
  const trunk = (o, h, r, col = '#6b4f33', lean = 0) => put(o, new T.CylinderGeometry(0.6, 1, 1, 5, 1, true).translate(0, 0.5, 0), M(0, 0, 0, r, h, r, 0, 0, lean), col, 0, v => 0.75 + v.y);
  const TREES = {
    broad() { const o = shape(); trunk(o, 0.26, 0.045); crown(o, [[0, 0.40, 0, 0.21], [0.15, 0.33, 0.06, 0.15], [-0.13, 0.35, 0.09, 0.15], [0.02, 0.33, -0.15, 0.15], [-0.04, 0.53, -0.02, 0.13]], 0.34, 0.64); return done(o); },
    oak() { const o = shape(); trunk(o, 0.24, 0.055); crown(o, [[0.04, 0.36, 0, 0.22, 0.7], [0.2, 0.34, -0.05, 0.16, 0.8], [-0.2, 0.33, 0.04, 0.17, 0.8], [0, 0.34, 0.19, 0.16, 0.8], [-0.05, 0.48, -0.06, 0.15, 0.8]], 0.32, 0.6); return done(o); },
    conifer() {
      const o = shape(); trunk(o, 0.2, 0.035); const N = 9, R = rnd(71);
      for (let t = 0; t < 5; t++) { // skirts of drooping branches, ragged at the hem
        const y0 = 0.12 + t * 0.155, r = 0.27 - t * 0.047, y1 = y0 + 0.29 - t * 0.012, tip = [0, y1, 0], hem = Array.from({ length: N * 2 }, (_, i) => { const a = i / (N * 2) * 6.2832 + t * 0.4, q = r * (i % 2 ? 0.66 : 1) * (0.9 + R() * 0.2); return [Math.cos(a) * q, y0 + (i % 2 ? 0.05 : -0.02), Math.sin(a) * q]; });
        for (let i = 0; i < N * 2; i++) { const a = hem[i], b = hem[(i + 1) % (N * 2)]; for (const v of [tip, b, a]) { const l = Math.hypot(v[0], v[2]) || 0, up = 0.62; o.p.push(...v); const nx = l ? v[0] / l : (a[0] + b[0]) / r / 2, nz = l ? v[2] / l : (a[2] + b[2]) / r / 2, L = Math.hypot(nx, up, nz) || 1; o.n.push(nx / L, up / L, nz / L); const f = (l ? 1.02 : 0.52) * (0.78 + t * 0.1); o.c.push(f, f, f); o.m.push(1, f); } }
      }
      return done(o);
    },
    cypress() { const o = shape(); trunk(o, 0.12, 0.03); crown(o, [[0, 0.30, 0, 0.115, 2.0], [0.01, 0.55, 0.005, 0.095, 2.3], [0, 0.80, 0, 0.05, 2.6]], 0.3, 1.0, 0.1); return done(o); },
    poplar() { const o = shape(); trunk(o, 0.18, 0.03); crown(o, [[0, 0.34, 0, 0.125, 1.5], [0.015, 0.55, 0.01, 0.115, 1.7], [0, 0.76, 0, 0.07, 1.8]], 0.3, 0.92, 0.14); return done(o); },
    olive() { const o = shape(); trunk(o, 0.18, 0.05, '#7a6a55', 0.18); crown(o, [[-0.02, 0.27, 0, 0.17, 0.72], [0.13, 0.25, 0.05, 0.12, 0.8], [-0.14, 0.24, -0.04, 0.12, 0.8], [0.02, 0.35, -0.03, 0.1, 0.8]], 0.22, 0.42); return done(o); },
    scrub() { const o = shape(); crown(o, [[0, 0.05, 0, 0.11, 0.8], [0.11, 0.04, 0.04, 0.08, 0.8], [-0.08, 0.035, 0.07, 0.07, 0.8]], 0.0, 0.14, 0.24); return done(o); },
    palm() {
      const o = shape(); for (let k = 0; k < 4; k++) put(o, new T.CylinderGeometry(0.86, 1, 1, 6, 1, true).translate(0, 0.5, 0), M(k * k * 0.008, k * 0.15, 0, 0.034 - k * 0.003, 0.155, 0.034 - k * 0.003, 0, 0, -0.03 - k * 0.03), '#8f7350', 0, 0.8 + (k % 2) * 0.25);
      const tx = 0.085, ty = 0.6, F = 9; for (let i = 0; i < F; i++) { const a = i / F * 6.2832 + (i % 2) * 0.2, c = Math.cos(a), s = Math.sin(a), L = 0.32 + (i % 3) * 0.03, dr = i % 2 ? 0.17 : 0.07; let pr = null;
        for (let k = 0; k <= 3; k++) { const u = k / 3, y = ty + 0.09 * Math.sin(u * 2.2) - dr * u * u * 1.5, w = 0.055 * Math.sin(Math.PI * (0.16 + u * 0.8)), cx = tx + c * L * u, cz = s * L * u, q = [[cx - s * w, y - 0.02 * u, cz + c * w], [cx, y + 0.014, cz], [cx + s * w, y - 0.02 * u, cz - c * w]];
          if (pr) for (const [A, B] of [[0, 1], [1, 2]]) for (const tri of [[pr[A], pr[B], q[B]], [pr[A], q[B], q[A]]]) for (const back of [0, 1]) for (const v of back ? [tri[0], tri[2], tri[1]] : tri) { o.p.push(...v); o.n.push(c * 0.3, 0.95, s * 0.3); const f = 0.7 + 0.5 * u; o.c.push(f, f, f); o.m.push(1, f); }
          pr = q; } }
      return done(o);
    },
  };
  // a mountain: ridges run out from the peak, gullies between them, rock on the steeps, grass on the foot, snow up high
  const gh = (x, y, s) => { const h = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return h - Math.floor(h); };
  const vn = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), a = gh(i, j, s), b = gh(i + 1, j, s), c = gh(i, j + 1, s), d = gh(i + 1, j + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const ridge = (x, y, s) => { let t = 0, a = 0.55, f = 1, w = 1; for (let k = 0; k < 4; k++) { let n = 1 - Math.abs(vn(x * f, y * f, s + k) * 2 - 1); n *= n * w; w = Math.min(1, n * 1.6); t += n * a; a *= 0.5; f *= 2.1; } return t; };
  const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  function mountain(kind, seed) {
    const NR = 12, NS = 34, V = [], pts = [], px = (gh(seed, 1, 3) - 0.5) * 0.3, pz = (gh(seed, 2, 3) - 0.5) * 0.3, hill = kind === 'hill';
    const H = (x, z) => { const r = Math.hypot(x, z), a = Math.atan2(z, x), e = 1 + (hill ? 0.10 : 0.16) * Math.sin(a * 3 + seed) + (hill ? 0.03 : 0.09) * Math.sin(a * 7 + seed * 2.3), q = Math.min(1, r / e); if (hill) { const c = 1 - q * q; return c * Math.sqrt(c) * (0.80 + 0.34 * vn(x * 1.5 + seed, z * 1.5, 5)); }
      const p = Math.min(1, Math.hypot(x - px * (1 - q), z - pz * (1 - q)) / e), body = Math.pow(1 - p, kind === 'dry' ? 0.95 : 1.25), rg = ridge(x * 1.9 + seed * 3.1, z * 1.9 + seed, seed); return Math.max(0, body * (0.62 + 0.62 * rg) + (1 - p) * p * rg * 0.42 - 0.03) * (1 - ss(0.86, 1, q)); };
    for (let j = 0; j <= NR; j++) for (let i = 0; i < NS; i++) { const r = Math.pow(j / NR, 0.85) * 1.12, a = (i + (j % 2) * 0.5) / NS * 6.2832, x = Math.cos(a) * r + px * (1 - j / NR) * 0.9, z = Math.sin(a) * r + pz * (1 - j / NR) * 0.9; V.push([x, j === NR ? -0.06 : H(x, z), z]); }
    for (let j = 0; j < NR; j++) for (let i = 0; i < NS; i++) { const a = j * NS + i, b = j * NS + (i + 1) % NS, c = a + NS, d = b + NS; if (j % 2) pts.push(a, b, d, a, d, c); else pts.push(a, b, c, b, d, c); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(V.flat(), 3)); g.setIndex(pts); g.computeVertexNormals();
    if (g.attributes.normal.getY(NS * 5) < 0) { for (let k = 0; k < pts.length; k += 3) { const t = pts[k]; pts[k] = pts[k + 1]; pts[k + 1] = t; } g.setIndex(pts); g.computeVertexNormals(); }
    const C = [], W = [], N = g.attributes.normal, R1 = lin(kind === 'dry' ? '#a98258' : '#6f675c'), R2 = lin(kind === 'dry' ? '#c9a274' : '#a0968a'), R3 = lin(kind === 'dry' ? '#8a5f40' : '#4f4a45'), SN = lin('#f6f8fb'), c = new T.Color();
    for (let i = 0; i < V.length; i++) {
      const [x, y, z] = V[i], ny = N.getY(i), n = vn(x * 6, z * 6 + y * 4, 9), low = 1 - ss(0.10, kind === 'dry' ? 0.26 : 0.42, y + (n - 0.5) * 0.18), w = hill ? 1 : Math.max(low, 0) * (0.35 + 0.65 * ss(0.35, 0.7, ny + low * 0.4));
      c.copy(R1).lerp(R2, ss(0.3, 0.8, vn(y * 9 + n, x * 1.2, 4))).lerp(R3, (1 - ss(0.25, 0.65, ny)) * 0.6);
      if (kind === 'alp') c.lerp(SN, ss(0.40, 0.60, y + (n - 0.5) * 0.26) * ss(0.28, 0.62, ny + (n - 0.5) * 0.2));
      const f = hill ? 0.86 + 0.2 * y + 0.1 * n : 0.82 + 0.3 * n; C.push(c.r, c.g, c.b); W.push(w, f);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('mixw', new T.Float32BufferAttribute(W, 2)); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
  }
  const cache = {};
  const get = key => cache[key] || (cache[key] = key.startsWith('tree-') ? TREES[key.slice(5)]() : mountain(key.split('-')[1], +key.split('-')[2] + 1));
  const hasTree = k => !!TREES[k];

  // the tint, added to a standard material; it goes on before the weather
  function tinted(mat) {
    const before = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh, r) => { if (before) before(sh, r); sh.vertexShader = 'attribute vec2 mixw;\n' + sh.vertexShader.replace('#include <color_vertex>', `vColor = color;
      #ifdef USE_INSTANCING_COLOR
        vColor = mix(color, instanceColor * mixw.y, mixw.x);
      #endif`); };
    return mat;
  }
  // built scenery is flat colour; a little grain of plaster, plank and stone keeps it from looking like plastic
  function grained(mat, det) {
    const before = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh, r) => { if (before) before(sh, r); sh.uniforms.uDet = det;
      sh.vertexShader = 'varying vec3 vGr;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGr = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = 'uniform sampler2D uDet; varying vec3 vGr;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n { vec2 q = vec2(vGr.x + vGr.z * 0.6, vGr.y * 1.9 + vGr.z * 0.5); diffuseColor.rgb *= 0.74 + 0.30 * texture2D(uDet, q * 0.9).r + 0.24 * texture2D(uDet, q * 0.23 + 0.4).r; }'); };
    return mat;
  }
  // trees lean in the wind as whole trees: the crown moves most, the foot not at all. Goes on after the weather.
  function swaying(mat) {
    const before = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh, r) => { before(sh, r); sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', `vec4 mvPosition = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition;
        if (uWave > 0.0) { vec4 o = instanceMatrix[3]; float h = max(0.0, mvPosition.y - o.y - 0.08), g = gustAt(o.xz), ph = uTime * 1.7 + o.x * 0.9 + o.z * 1.3, l = 0.045 * sin(ph) + g * (0.30 + 0.12 * sin(uTime * 7.0 + o.x * 2.1 + o.z * 1.7)); mvPosition.xz += uGust.xy * h * l; mvPosition.y -= h * l * l * 0.4; }
      #endif
      mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;`); };
    mat.customProgramCacheKey = () => 'look-tree'; return mat;
  }

  // ---------- the bank of cloud round the edge of the map ----------
  function clouds(W, H, landAt, U) {
    const g = new T.InstancedBufferGeometry(), s = [], S = Math.max(W, H), R = rnd(4242), N = 74;
    g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    for (let t = 0, n = 0; t < 900 && n < N; t++) { const a = R() * 6.2832, k = 1.12 + Math.pow(R(), 1.2) * 0.75, x = W / 2 + Math.cos(a) * W * 0.56 * k, z = H / 2 + Math.sin(a) * H * 0.58 * k, r = S * (0.045 + R() * 0.06); /* seen from the south, a cloud covers what lies behind it */ if (landAt(x, z - r * 0.9, r * 1.9)) continue; s.push(x, z, r, R()); n++; }
    g.setAttribute('seed', new T.InstancedBufferAttribute(new Float32Array(s), 4)); g.instanceCount = s.length / 4;
    const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uNoise: U.uNoise, uTime: U.uTime, uFlow: U.uFlow, uLit: { value: lin('#fffaf2') }, uDim: { value: lin('#8fa6bd') }, uK: { value: 1 } },
      vertexShader: `uniform float uTime, uFlow; attribute vec4 seed; varying vec2 vQ; varying float vS;
        void main(){ vQ = position.xy; vS = seed.w; vec3 c = vec3(seed.x + sin(uTime * 0.05 * uFlow + seed.w * 6.28) * seed.z * 0.35, 0.5 + seed.z * 0.78, seed.y + cos(uTime * 0.04 * uFlow + seed.w * 9.0) * seed.z * 0.25);
          vec4 v = viewMatrix * vec4(c, 1.0); v.xy += position.xy * seed.z * vec2(1.55, 0.86); gl_Position = projectionMatrix * v; }`,
      fragmentShader: `uniform sampler2D uNoise; uniform vec3 uLit, uDim; uniform float uTime, uFlow, uK; varying vec2 vQ; varying float vS;
        void main(){ vec2 p = vQ * 0.17 + vS * 7.3; float t = uTime * 0.004 * uFlow, n = texture2D(uNoise, p + t).b * 0.62 + texture2D(uNoise, p * 2.7 - t * 1.6).b * 0.38, r = length(vQ * vec2(1.0, 1.08));
          float d = smoothstep(0.0, 0.62, (1.0 - r) * 1.25 + (n - 0.62) * 1.15); if (d < 0.004) discard;
          float hi = texture2D(uNoise, p + t + vec2(-0.030, 0.045)).b, l = clamp(0.52 + vQ.y * 0.42 + (n - hi) * 1.7, 0.0, 1.0);
          gl_FragColor = vec4(mix(uDim, uLit, l), d * 0.88 * uK);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }` }));
    m.frustumCulled = false; m.renderOrder = 3; m.userData.p = -1; return m;
  }

  return { sky, lens, get, hasTree, tinted, grained, swaying, clouds, SUN_DIR, shapes: cache };
})();
