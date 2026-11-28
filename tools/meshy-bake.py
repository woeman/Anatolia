#!/usr/bin/env python3
"""Turn a textured Meshy GLB into a tiny vertex-coloured landmark model for the 3D map.

Usage: python3 tools/meshy-bake.py <meshy.glb> <out.glb> [--tris N]

What it does, so the model sits in the map's flat-shaded, painted style and costs almost nothing to embed:
  * reads the mesh, its UVs and its base-colour texture
  * gives every triangle one colour, sampled from the texture at its corners and centre (flat-shaded facets)
  * stands the model on y = 0, centres it, and scales it so its wider footprint side is 1 unit
  * stores positions as 16-bit integers (KHR_mesh_quantization) and colours as bytes; no texture, no normals
The result is still a valid glTF 2.0 binary, read in the game by the small loader in js/models3d.js.
"""
import io, json, struct, sys
import numpy as np
from PIL import Image

CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}

def read_glb(path):
    b = open(path, 'rb').read()
    assert b[:4] == b'glTF'
    jl = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20 + jl])
    off = 20 + jl
    bin_ = b[off + 8: off + 8 + struct.unpack('<I', b[off:off + 4])[0]] if off < len(b) else b''
    return j, bin_

def accessor(j, bin_, i):
    a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]
    dt = CT[a['componentType']]; n = NC[a['type']]
    start = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    stride = bv.get('byteStride', 0) or n * np.dtype(dt).itemsize
    out = np.ndarray((a['count'], n), dtype=dt, buffer=bin_, offset=start, strides=(stride, np.dtype(dt).itemsize)).astype(np.float64)
    if a.get('normalized'): out /= float(np.iinfo(dt).max)
    return out

def texture(j, bin_, prim):
    m = j.get('materials', [{}])[prim.get('material', 0)] if j.get('materials') else {}
    t = m.get('pbrMetallicRoughness', {}).get('baseColorTexture')
    if t is None: return None, m.get('pbrMetallicRoughness', {}).get('baseColorFactor', [0.7, 0.7, 0.7, 1])
    img = j['images'][j['textures'][t['index']]['source']]; bv = j['bufferViews'][img['bufferView']]
    data = bin_[bv.get('byteOffset', 0): bv.get('byteOffset', 0) + bv['byteLength']]
    return np.asarray(Image.open(io.BytesIO(data)).convert('RGB'), dtype=np.float64) / 255.0, None

def srgb_to_lin(c): return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)

def bake(src, dst):
    j, bin_ = read_glb(src)
    P, C = [], []
    for mesh in j['meshes']:
        for prim in mesh['primitives']:
            at = prim['attributes']
            pos = accessor(j, bin_, at['POSITION'])
            idx = accessor(j, bin_, prim['indices']).astype(np.int64).ravel() if 'indices' in prim else np.arange(len(pos))
            tri = idx.reshape(-1, 3)
            img, flat = texture(j, bin_, prim)
            if img is not None and 'TEXCOORD_0' in at:
                uv = accessor(j, bin_, at['TEXCOORD_0'])
                h, w = img.shape[:2]
                def samp(u):  # bilinear-free nearest lookup with wrap; glTF UV origin is top-left
                    x = np.mod(u[:, 0], 1.0) * (w - 1); y = np.mod(u[:, 1], 1.0) * (h - 1)
                    return img[y.round().astype(int), x.round().astype(int)]
                t = uv[tri]  # (n,3,2)
                cen = t.mean(axis=1)
                col = (samp(cen) * 2 + samp((t[:, 0] + cen) / 2) + samp((t[:, 1] + cen) / 2) + samp((t[:, 2] + cen) / 2)) / 5
            else:
                col = np.tile(np.array(flat[:3]), (len(tri), 1))
            P.append(pos[tri].reshape(-1, 3)); C.append(np.repeat(col, 3, axis=0))
    P = np.concatenate(P); C = np.concatenate(C)
    # stand it on the ground, centred, its wider footprint side one unit
    lo, hi = P.min(0), P.max(0)
    P[:, 0] -= (lo[0] + hi[0]) / 2; P[:, 2] -= (lo[2] + hi[2]) / 2; P[:, 1] -= lo[1]
    P /= max(hi[0] - lo[0], hi[2] - lo[2])
    ext = np.abs(P).max(0); ext[ext == 0] = 1
    q = np.round(P / ext * 32767).astype(np.int16)
    c8 = np.clip(np.round(C * 255), 0, 255).astype(np.uint8)  # sRGB bytes; the loader converts to linear
    n = len(q)
    # glTF needs 4-byte aligned vertex strides, so pad each attribute to 4 components' worth
    pos4 = np.zeros((n, 4), np.int16); pos4[:, :3] = q; pos_b = pos4.tobytes()
    col4 = np.full((n, 4), 255, np.uint8); col4[:, :3] = c8; col_b = col4.tobytes()
    binb = pos_b + col_b
    gl = {
        'asset': {'version': '2.0', 'generator': 'anatolia meshy-bake'},
        'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'],
        'scene': 0, 'scenes': [{'nodes': [0]}],
        'nodes': [{'mesh': 0, 'scale': [float(e) for e in ext]}],
        'meshes': [{'primitives': [{'attributes': {'POSITION': 0, 'COLOR_0': 1}}]}],
        'buffers': [{'byteLength': len(binb)}],
        'bufferViews': [{'buffer': 0, 'byteOffset': 0, 'byteLength': len(pos_b), 'byteStride': 8, 'target': 34962},
                        {'buffer': 0, 'byteOffset': len(pos_b), 'byteLength': len(col_b), 'byteStride': 4, 'target': 34962}],
        'accessors': [{'bufferView': 0, 'componentType': 5122, 'normalized': True, 'count': n, 'type': 'VEC3',
                       'min': [-1, 0, -1], 'max': [1, 1, 1]},
                      {'bufferView': 1, 'componentType': 5121, 'normalized': True, 'count': n, 'type': 'VEC4'}],
    }
    js = json.dumps(gl, separators=(',', ':')).encode(); js += b' ' * ((-len(js)) % 4)
    out = b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + 8 + len(binb))
    out += struct.pack('<I', len(js)) + b'JSON' + js + struct.pack('<I', len(binb)) + b'BIN\0' + binb
    open(dst, 'wb').write(out)
    print('%s: %d triangles, height %.2f, %.1f KB' % (dst, n // 3, P[:, 1].max(), len(out) / 1024))

if __name__ == '__main__':
    if len(sys.argv) < 3: sys.exit(__doc__)
    bake(sys.argv[1], sys.argv[2])
