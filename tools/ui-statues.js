// The miniature landmark on each country's parapet: photographs the game's own models (assets/models) for the interface.
// Usage: node tools/ui-statues.js   ->  assets/ui/<nation>/w-statue.webp
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'); const { chromium } = require('playwright'), ROOT = path.resolve(__dirname, '..');
const PICK = { tur: 'shrine', irq: 'sign', chn: 'shrine', jpn: 'sign', usa: 'sign', gbr: 'castle', irl: 'shrine', pak: 'sign' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, path.normalize(q.url.split('?')[0])); if (q.url === '/') { r.setHeader('content-type', 'text/html'); return r.end('<body></body>'); } fs.readFile(f, (e, d) => { r.statusCode = e ? 404 : 200; r.end(d); }); }); await new Promise(r => srv.listen(0, '127.0.0.1', r)); const U = `http://127.0.0.1:${srv.address().port}/`;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(); await p.goto(U);
  await p.addScriptTag({ url: 'js/vendor/three-r14x-orbit.js' }); await p.addScriptTag({ content: fs.readFileSync(path.join(ROOT, 'js/models3d.js'), 'utf8').replace(/st\.load\(\);\s*return st/, 'window.M3 = st; st.load(); return st') }); await p.waitForFunction(() => window.M3 && M3.ready);
  for (const [id, k] of Object.entries(PICK)) {
    const url = await p.evaluate(key => {
      const w = 520, h = 600, r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(w, h); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = { chn: 1.7, jpn: 2.2, gbr: 1.9, irl: 2.2, usa: 1.1 }[key.slice(0, 3)] || .85; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
      const s = new THREE.Scene(), g = M3.geo[key], m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .12 })); m.castShadow = m.receiveShadow = true; s.add(m, new THREE.HemisphereLight(0xdfe8ff, 0x4a3420, 1.1));
      const B = g.boundingBox, c = g.boundingSphere.center, R = g.boundingSphere.radius, d = new THREE.DirectionalLight(0xffe2b0, 3); d.position.set(c.x - R * 2, c.y + R * 3, c.z + R * 2.4); d.target.position.copy(c); s.add(d.target); d.castShadow = true; Object.assign(d.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: .01, far: R * 9 }); d.shadow.mapSize.set(1024, 1024); d.shadow.bias = -.002; s.add(d);
      const f = Math.hypot(B.max.x - B.min.x, B.max.z - B.min.z) * .52, pl = new THREE.MeshStandardMaterial({ color: 0xb08a48, roughness: .35, metalness: .75 }); [[1, .05], [1.1, .05]].forEach(([q, t], i) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(f * q, f * q, R * t * 2, 48), pl); o.position.set(c.x, B.min.y - R * t * (1 + 2 * i), c.z); o.receiveShadow = true; s.add(o); });
      const cam = new THREE.PerspectiveCamera(18, w / h, .01, 200), D = R * 7.6; cam.position.set(c.x + D * .36, c.y + D * .24, c.z + D * .9); cam.lookAt(c.x, c.y - R * .1, c.z); r.render(s, cam);
      // trim to what was drawn
      const t = document.createElement('canvas'); t.width = w; t.height = h; const x = t.getContext('2d'); x.drawImage(r.domElement, 0, 0); const a = x.getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = 0, y1 = 0; for (let i = 3; i < a.length; i += 4) if (a[i] > 8) { const n = (i - 3) / 4, X = n % w, Y = n / w | 0; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
      const q = Math.min(1, 300 / (y1 - y0)), o = document.createElement('canvas'); o.width = (x1 - x0 + 1) * q; o.height = (y1 - y0 + 1) * q; const z = o.getContext('2d'); z.imageSmoothingQuality = 'high'; z.drawImage(t, x0, y0, x1 - x0 + 1, y1 - y0 + 1, 0, 0, o.width, o.height); r.dispose(); return o.toDataURL('image/webp', .9);
    }, `${id}-${k}`);
    fs.writeFileSync(path.join(ROOT, 'assets/ui', id, 'w-statue.webp'), Buffer.from(url.split(',')[1], 'base64'));
  }
  await b.close(); srv.close(); console.log('statues done');
})();
