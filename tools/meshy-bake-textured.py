#!/usr/bin/env python3
"""Turn a Meshy GLB (even one of several million triangles) into a small textured model for the 3D map.

Usage: python3 tools/meshy-bake-textured.py <meshy.glb> <out.glb> [--tris 3000] [--tex 512] [--turn degrees]
Needs: pip install numpy scipy pillow xatlas fast_simplification

  * reads the mesh and its base-colour texture as one dense cloud of coloured points
  * welds and simplifies the shape to about --tris triangles
  * lays the simple shape out flat again and paints a fresh --tex square texture from the nearest original points,
    so the detail of the original survives as paint
  * bakes in soft shade (ambient occlusion from 40 directions of sky), which seats the model on the ground
  * stands it on y = 0, centred, its wider footprint side one unit
The result is a valid glTF 2.0 binary: 16-bit positions and UVs, 8-bit normals, one WebP picture. js/models3d.js reads it.
"""
import argparse, io, json, struct
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree

Image.MAX_IMAGE_PIXELS = 20000 * 20000
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}

def read_glb(path):
    b = open(path, 'rb').read(); assert b[:4] == b'glTF', 'not a GLB'
    jl = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + jl]); off = 20 + jl
    return j, memoryview(b)[off + 8: off + 8 + struct.unpack('<I', b[off:off + 4])[0]]

def accessor(j, bin_, i):
    a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]; dt = np.dtype(CT[a['componentType']]); n = NC[a['type']]
    start = bv.get('byteOffset', 0) + a.get('byteOffset', 0); stride = bv.get('byteStride', 0) or n * dt.itemsize
    out = np.ndarray((a['count'], n), dtype=dt, buffer=bin_, offset=start, strides=(stride, dt.itemsize))
    if a['type'] == 'SCALAR': return out.astype(np.int64).ravel()
    out = out.astype(np.float32)
    return out / np.float32(np.iinfo(dt).max) if a.get('normalized') else out

LUMA = np.array([.3, .59, .11])
def lift(img, mean, light):
    """Brighten a dark model: on a map seen from above, a slate roof at its true darkness is a black speck."""
    if mean >= light: return img
    l = np.clip(img @ LUMA / 255, 1e-3, 1); g = np.log(light) / np.log(max(mean, .02)); return np.clip(img * np.minimum(l ** (g - 1), 3.2)[..., None], 0, 255)

def node_matrix(n):
    if 'matrix' in n: return np.array(n['matrix'], float).reshape(4, 4).T
    m = np.eye(4); x, y, z, w = n.get('rotation', [0, 0, 0, 1]); s = n.get('scale', [1, 1, 1])
    m[:3, :3] = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]) * s
    m[:3, 3] = n.get('translation', [0, 0, 0]); return m

def load(path):
    j, bin_ = read_glb(path); V, F, C, off = [], [], [], 0
    pics = {}
    def picture(mi):
        if mi in pics: return pics[mi]
        m = (j.get('materials') or [{}])[mi]; p = m.get('pbrMetallicRoughness', {}); t = p.get('baseColorTexture'); r = (None, p.get('baseColorFactor', [.7, .7, .7, 1]))
        if t is not None:
            tx = j['textures'][t['index']]; src = tx.get('source', tx.get('extensions', {}).get('EXT_texture_webp', {}).get('source')); bv = j['bufferViews'][j['images'][src]['bufferView']]; o = bv.get('byteOffset', 0)
            r = (np.asarray(Image.open(io.BytesIO(bytes(bin_[o:o + bv['byteLength']]))).convert('RGB')), None)
        pics[mi] = r; return r
    def walk(i, M):
        nonlocal off
        n = j['nodes'][i]; M = M @ node_matrix(n)
        if 'mesh' in n:
            for pr in j['meshes'][n['mesh']]['primitives']:
                at = pr['attributes']; v = accessor(j, bin_, at['POSITION']); v = (v @ M[:3, :3].T + M[:3, 3]).astype(np.float32)
                f = accessor(j, bin_, pr['indices']).reshape(-1, 3) if 'indices' in pr else np.arange(len(v)).reshape(-1, 3)
                V.append(v); F.append(f + off); off += len(v)
                img, flat = picture(pr.get('material', 0)); C.append((img, accessor(j, bin_, at['TEXCOORD_0']) if img is not None and 'TEXCOORD_0' in at else None, flat, len(f)))
        for c in n.get('children', []): walk(c, M)
    for r in j['scenes'][j.get('scene', 0)]['nodes']: walk(r, np.eye(4))
    return V, F, C

def lookup(img, uv):
    h, w = img.shape[:2]; return img[(np.mod(uv[:, 1], 1) * (h - 1)).round().astype(int), (np.mod(uv[:, 0], 1) * (w - 1)).round().astype(int)]

def cloud(V, F, C, want=1_400_000):
    """a dense, even cloud of points on the surface with colour and normal, sampled by area"""
    rng = np.random.default_rng(1); P, N, K = [], [], []; base = 0
    areas = []
    for v, f in zip(V, F): t = v[f - base]; areas.append(np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1)); base += len(v)
    total = sum(a.sum() for a in areas); base = 0
    for v, f, a, (img, uv, flat, _) in zip(V, F, areas, C):
        n = max(200, int(want * a.sum() / total)); idx = rng.choice(len(f), n, p=a.astype(np.float64) / a.sum(dtype=np.float64)); q = f[idx] - base; base += len(v)
        r = np.sqrt(rng.random(n, np.float32)); s = rng.random(n, np.float32); w = np.stack([1 - r, r * (1 - s), r * s], 1)[:, :, None]
        t = v[q]; P.append((t * w).sum(1)); nn = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); N.append(nn / np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-20))
        K.append(lookup(img, (uv[q] * w).sum(1)) if uv is not None else np.tile((np.array(flat[:3]) ** (1 / 2.2) * 255).astype(np.uint8), (n, 1)))
    return np.concatenate(P), np.concatenate(N).astype(np.float32), np.concatenate(K).astype(np.float32)

def weld(v, f, eps):
    _, i, inv = np.unique(np.round(v / eps).astype(np.int64), axis=0, return_index=True, return_inverse=True); f = inv.reshape(-1)[f]
    return v[i], f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]

def sky_shade(P, Q, QN, dirs=40, res=300):
    """how much open sky each point Q sees past the cloud P: depth maps from many directions above the horizon"""
    vis = np.zeros(len(Q)); wt = np.zeros(len(Q)); g = (1 + 5 ** .5) / 2
    for i in range(dirs):
        y = 0.08 + 0.92 * (i + .5) / dirs; r = (1 - y * y) ** .5; a = 2 * np.pi * i / g; d = np.array([r * np.cos(a), y, r * np.sin(a)])
        u = np.cross(d, [0, 1, 0] if y < .95 else [1, 0, 0]); u /= np.linalg.norm(u); w = np.cross(d, u)
        def pix(X): return np.clip(((X @ u + .9) / 1.8 * res).astype(int), 0, res - 1) * res + np.clip(((X @ w + .9) / 1.8 * res).astype(int), 0, res - 1)
        z = np.full(res * res, -9.); np.maximum.at(z, pix(P), P @ d)
        c = np.maximum(QN @ d, 0) + .05; vis += c * (Q @ d > z[pix(Q)] - 0.022); wt += c
    return vis / wt

def bake(src, dst, tris, size, turn, light=.4, quality=80, shaded=False):
    import xatlas, fast_simplification
    V, F, C = load(src); lo = np.min([v.min(0) for v in V], 0); hi = np.max([v.max(0) for v in V], 0); k = 1 / max(hi[0] - lo[0], hi[2] - lo[2]); mid = np.array([(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]); a = np.radians(turn); R = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])
    V = [((v - mid) * k @ R.T).astype(np.float32) for v in V]
    P, N, K = cloud(V, F, C); n0 = sum(len(f) for f in F)
    v, f = weld(np.concatenate(V), np.concatenate(F), 2e-5); del V, F
    if len(f) > tris * 1.15:
        while len(f) > tris * 1.05:  # in steps: one big jump tears thin walls
            goal = max(tris, len(f) // 12); m = len(f); v, f = fast_simplification.simplify(v.astype(np.float32), f.astype(np.int32), target_count=int(goal), agg=4)
            if len(f) > m * .97: break
        v, f = weld(v, f, 1e-5)
    fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); fa = np.linalg.norm(fn, axis=1); ok = fa > 1e-12; f, fn = f[ok], fn[ok]; un = fn / fa[ok][:, None]
    # normals: smooth across gentle bends, hard at edges sharper than about 45 degrees
    fv = [[] for _ in range(len(v))]
    for i, t in enumerate(f):
        for c in t: fv[c].append(i)
    cn = np.zeros((len(f), 3, 3), np.float32)
    for i, t in enumerate(f):
        for c in range(3): q = np.array(fv[t[c]]); s = fn[q[(un[q] @ un[i]) > .7]].sum(0); cn[i, c] = s / max(np.linalg.norm(s), 1e-20)
    at = xatlas.Atlas(); at.add_mesh(v.astype(np.float32), f.astype(np.uint32)); po = xatlas.PackOptions(); po.resolution = size; po.padding = 2; po.bilinear = True; at.generate(pack_options=po)
    vm, fi, uv = at[0]; aw, ah = at.width, at.height; uv = uv * [1, 1]
    # paint the texture: which spot on the model is each pixel, then the colour of the original there
    pos = np.zeros((size, size, 3), np.float32); nor = np.zeros((size, size, 3), np.float32); has = np.zeros((size, size), bool)
    for i, t in enumerate(fi):
        p = uv[t] * size - .5; x0, y0 = np.maximum(np.floor(p.min(0)).astype(int) - 1, 0); x1, y1 = np.minimum(np.ceil(p.max(0)).astype(int) + 2, size)
        if x1 <= x0 or y1 <= y0: continue
        X, Y = np.meshgrid(np.arange(x0, x1), np.arange(y0, y1)); d = (p[1, 0] - p[0, 0]) * (p[2, 1] - p[0, 1]) - (p[2, 0] - p[0, 0]) * (p[1, 1] - p[0, 1])
        if abs(d) < 1e-9: continue
        b = ((X - p[0, 0]) * (p[2, 1] - p[0, 1]) - (p[2, 0] - p[0, 0]) * (Y - p[0, 1])) / d; c = ((p[1, 0] - p[0, 0]) * (Y - p[0, 1]) - (X - p[0, 0]) * (p[1, 1] - p[0, 1])) / d
        e = .75 / max(abs(d) ** .5, 1); inn = (b >= -e) & (c >= -e) & (b + c <= 1 + e); full = (b >= 0) & (c >= 0) & (b + c <= 1); inn &= full | ~has[y0:y1, x0:x1]
        b, c = np.clip(b[inn], 0, 1), np.clip(c[inn], 0, 1); tv = v[vm[t]]; yy, xx = Y[inn], X[inn]
        pos[yy, xx] = tv[0] + b[:, None] * (tv[1] - tv[0]) + c[:, None] * (tv[2] - tv[0]); nor[yy, xx] = un[i]; has[yy, xx] = True
    Q, QN = pos[has], nor[has]; d, ix = cKDTree(P).query(Q, k=6, workers=-1)
    w = (1 / (d + .0015)) ** 2 * (np.einsum('ijk,ik->ij', N[ix], QN) > -.1).clip(.02, 1); w /= w.sum(1, keepdims=True); col = (K[ix] * w[:, :, None]).sum(1)
    shade = np.ones(len(Q)) if shaded else .42 + .62 * np.clip(sky_shade(P, Q + QN * .004, QN) * 1.15, 0, 1) ** .8
    img = np.zeros((size, size, 3), np.float32); img[has] = np.clip(col * shade[:, None], 0, 255); fill = has.copy()
    for _ in range(6):  # bleed the paint past every seam
        acc = np.zeros_like(img); cnt = np.zeros((size, size)); 
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): s = np.roll(fill, (dy, dx), (0, 1)); acc += np.roll(img, (dy, dx), (0, 1)) * s[..., None]; cnt += s
        new = ~fill & (cnt > 0); img[new] = acc[new] / cnt[new][:, None]; fill |= new
    img = lift(img, img[has].mean(0) @ LUMA / 255, light); img[~fill] = img[has].mean(0); bio = io.BytesIO(); Image.fromarray(img.round().astype(np.uint8)).save(bio, 'WEBP', quality=quality, method=6); pic = bio.getvalue()
    # one vertex per distinct position, UV and normal
    ext = np.maximum(np.abs(v).max(0), 1e-6); q = np.zeros((len(fi) * 3, 10), np.int32); fl = fi.reshape(-1)
    q[:, :3] = np.round(v[vm[fl]] / ext * 32767); q[:, 4:7] = np.round(cn.reshape(-1, 3) * 127); q[:, 8:] = np.round(np.clip(uv[fl], 0, 1) * 65535)
    u, inv = np.unique(q, axis=0, return_inverse=True); inv = inv.reshape(-1); assert len(u) < 65536
    pb = np.zeros((len(u), 4), np.int16); pb[:, :3] = u[:, :3]; nb = np.zeros((len(u), 4), np.int8); nb[:, :3] = u[:, 4:7]; parts = [pb.tobytes(), nb.tobytes(), u[:, 8:].astype(np.uint16).tobytes(), inv.astype(np.uint16).tobytes(), pic]
    views, blob = [], b''
    for i, b in enumerate(parts):
        blob += b'\0' * (-len(blob) % 4); bv = {'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(b)}
        if i < 3: bv['byteStride'] = [8, 4, 4][i]
        views.append(bv); blob += b
    blob += b'\0' * (-len(blob) % 4)
    g = {'asset': {'version': '2.0', 'generator': 'vassalia meshy-bake-textured'}, 'extensionsUsed': ['KHR_mesh_quantization', 'EXT_texture_webp'], 'extensionsRequired': ['KHR_mesh_quantization', 'EXT_texture_webp'], 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0, 'scale': [float(e) for e in ext]}],
         'meshes': [{'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'TEXCOORD_0': 2}, 'indices': 3, 'material': 0}]}], 'materials': [{'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': .9}}], 'textures': [{'extensions': {'EXT_texture_webp': {'source': 0}}}], 'images': [{'bufferView': 4, 'mimeType': 'image/webp'}],
         'buffers': [{'byteLength': len(blob)}], 'bufferViews': views,
         'accessors': [{'bufferView': 0, 'componentType': 5122, 'normalized': True, 'count': len(u), 'type': 'VEC3', 'min': [float(x) for x in pb[:, :3].min(0) / 32767], 'max': [float(x) for x in pb[:, :3].max(0) / 32767]}, {'bufferView': 1, 'componentType': 5120, 'normalized': True, 'count': len(u), 'type': 'VEC3'}, {'bufferView': 2, 'componentType': 5123, 'normalized': True, 'count': len(u), 'type': 'VEC2'}, {'bufferView': 3, 'componentType': 5123, 'count': len(inv), 'type': 'SCALAR'}]}
    js = json.dumps(g, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
    open(dst, 'wb').write(b'glTF' + struct.pack('<II', 2, 28 + len(js) + len(blob)) + struct.pack('<I', len(js)) + b'JSON' + js + struct.pack('<I', len(blob)) + b'BIN\0' + blob)
    print('%s: %d -> %d triangles, %d vertices, height %.2f, picture %.0f KB, file %.0f KB' % (dst.split('/')[-1], n0, len(fi), len(u), v[:, 1].max(), len(pic) / 1024, (28 + len(js) + len(blob)) / 1024))

if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); p.add_argument('src'); p.add_argument('dst'); p.add_argument('--tris', type=int, default=3000); p.add_argument('--tex', type=int, default=512); p.add_argument('--turn', type=float, default=0); p.add_argument('--light', type=float, default=.40, help='darker models are brightened to this average, 0 to 1'); p.add_argument('--shaded', action='store_true', help='the source came from this tool, so its shade is already painted in: for making a lighter copy'); a = p.parse_args()
    bake(a.src, a.dst, a.tris, a.tex, a.turn, a.light, shaded=a.shaded)
