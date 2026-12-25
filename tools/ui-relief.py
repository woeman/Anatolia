#!/usr/bin/env python3
"""Step 2 of the interface's gilded ornament: turns the masks from tools/ui-ornament.js into lit relief.

Usage: python3 tools/ui-relief.py <maskDir> [tur,irq,...]   ->  assets/ui/<nation>/*.webp and assets/ui/common/*.webp
Needs numpy, scipy and Pillow.

Each piece is a height field (rims, cast ornament, cabochons) shaded once with one light from the upper left, so all
four sides of a frame agree. Gold is a reflective ramp, the channels are translucent enamel in the nation's colour.
Pieces are saved at two image pixels per CSS pixel.
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as gauss, shift

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = sys.argv[1]; META = json.load(open(os.path.join(SRC, 'meta.json'))); SS = META['ss']
OUT = os.path.join(ROOT, 'assets', 'ui'); F = np.float32
rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], F) / 255
# gold dark, mid, light; enamel in the frame's channel; jewel; cloth ground and thread
NATIONS = {
    'port': ('#7a5a24', '#c9a65b', '#f0d798', '#0d4a45', '#2f9c8f', '#08241d', '#174a3b'),
    'tur': ('#7d5a22', '#d6b060', '#f7dc98', '#0a6670', '#1fb5ad', '#2a060d', '#5d1622'),
    'irq': ('#86601f', '#deb45c', '#ffe3a0', '#12409a', '#28b8c4', '#061230', '#17357a'),
    'chn': ('#8a5f14', '#e6b84c', '#ffe48f', '#a81c10', '#ffb31f', '#340805', '#83180e'),
    'jpn': ('#54391d', '#b98a4a', '#efcf94', '#161110', '#d8341f', '#0b0908', '#33291f'),
    'usa': ('#4a5768', '#a9b8c8', '#f4f8fc', '#152f66', '#c8322a', '#070f20', '#1b3769'),
    'gbr': ('#5c5346', '#b5a992', '#f3ead8', '#4b1a70', '#c2182f', '#13071b', '#3f1a5a'),
    'irl': ('#4e3417', '#b07b3a', '#f1c680', '#0c6a3a', '#7fd44e', '#041b0f', '#12502d'),
    'pak': ('#86692c', '#debc6a', '#ffe9ae', '#0d6b5b', '#f1ead8', '#051a16', '#145044'),
}
L1 = np.array([-.46, -.66, .59], F); L1 /= np.linalg.norm(L1); L2 = np.array([.6, .62, .5], F); L2 /= np.linalg.norm(L2)
rng = np.random.default_rng(7)

def mask(name): return np.asarray(Image.open(os.path.join(SRC, name + '.png')).convert('L'), F) / 255
def dome(m, r, h):   # a rounded casting: r is how far in from the edge the curve runs, h how high it stands (CSS px)
    d = np.minimum(edt(m > .5) / (r * SS), 1).astype(F); return h * np.sqrt(np.maximum(0, 1 - (1 - d) ** 2))
def shade(h):
    h = gauss(h, .3 * SS); gy, gx = np.gradient(h * SS); n = np.stack([-gx, -gy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    R = 2 * n[..., 2:3] * n; R[..., 2] -= 1; a, b = R @ L1, R @ L2; ao = np.clip((gauss(h, 2 * SS) - h) * .42, 0, .55)
    e = .20 + .52 * np.clip(.5 + .5 * a, 0, 1) ** 1.7 + .75 * np.exp((a - 1) * 9) + .2 * np.exp((b - 1) * 7); return (e * (1 - ao)).astype(F), a
def ramp(e, g):
    stops = [0, .2, .42, .64, .86, 1.2]; cols = np.stack([rgb('#160b03'), rgb(g[0]) * .55, rgb(g[0]), rgb(g[1]), rgb(g[2]), rgb('#fffbe9')])
    e = e + gauss(rng.standard_normal(e.shape).astype(F), .5 * SS) * .035
    return np.stack([np.interp(e, stops, cols[:, i]) for i in range(3)], -1).astype(F)
class Piece:
    def __init__(s, w, h): s.H, s.W = int(h * SS), int(w * SS); s.c = np.zeros((s.H, s.W, 3), F); s.a = np.zeros((s.H, s.W), F); s.Y, s.X = np.mgrid[0:s.H, 0:s.W].astype(F) / SS
    def over(s, col, al):
        na = al + s.a * (1 - al); s.c = np.where(na[..., None] > 0, (col * al[..., None] + s.c * (s.a * (1 - al))[..., None]) / np.maximum(na, 1e-6)[..., None], 0); s.a = na
    def shadow(s, al, dx=.8, dy=1.4, blur=1.4, k=.7): s.over(np.zeros(3, F), np.clip(gauss(shift(al, (dy * SS, dx * SS), order=0), blur * SS) * k * 1.3, 0, k) * 1.)
    def enamel(s, al, col, tilt=None):
        c = rgb(col); wav = .5 + .5 * np.sin((s.X + 1.3 * np.sin(s.Y * .9)) * 2.1) * np.sin((s.Y + 1.3 * np.sin(s.X * .9)) * 2.1); d = np.minimum(edt(al > .5) / (4 * SS), 1); glow = .62 + .26 * d + .16 * wav * d
        e, a = shade(dome(al, 3, 1.1)); s.over(np.clip(c * glow[..., None] * 1.25 + (np.exp((a - 1) * 26) * .5)[..., None], 0, 1), al)
    def gold(s, al, h, g, sh=True):
        if sh: s.shadow(al)
        e, _ = shade(h); s.over(ramp(e, g), al)
    def jewel(s, x, y, r, col, g):
        d = np.hypot(s.X - x, s.Y - y); ring = np.clip((r + 1.7 - d) * SS, 0, 1); s.gold(ring, 1.5 * np.sqrt(np.maximum(0, 1 - ((d - r - .5) / 1.4) ** 2)), g); al = np.clip((r - d) * SS, 0, 1); q = np.clip(d / r, 0, 1); ux, uy = (s.X - x) / r, (s.Y - y) / r
        c = rgb(col)[None, None] * (.34 + .95 * np.clip(.5 + .62 * (ux + uy) * .8, 0, 1) ** 1.6 * (1 - q ** 5))[..., None] + (np.exp(-((ux + .36) ** 2 + (uy + .42) ** 2) * 16) * .95)[..., None]; s.over(np.clip(c, 0, 1), al)
    def save(s, path, q=88, bg=None):
        k = SS // 2; H, W = s.H // k, s.W // k; al = s.a[..., None]; pm = (s.c * al).reshape(H, k, W, k, 3).mean((1, 3)); a = al.reshape(H, k, W, k, 1).mean((1, 3)); c = pm / np.maximum(a, 1e-5)
        arr = (np.concatenate([np.clip(c, 0, 1), a], -1) * 255 + .5).astype(np.uint8); im = Image.fromarray(arr, 'RGBA'); im = im.convert('RGB') if a.min() > .999 else im
        os.makedirs(os.path.dirname(path), exist_ok=True); im.save(path, 'WEBP', quality=q, alpha_quality=92, method=6)
def material(id, U, V, k):   # the nation's own stuff (tile, brick, lacquer, timber, steel, stone, marble) from tools/ui-worlds.js, in colour
    f = os.path.join(SRC, f'w-{id}-tex.png')
    if not os.path.exists(f): return None
    t = np.asarray(Image.open(f).convert('RGB'), F) / 255; r = gauss(mask(f'w-{id}-rel'), .5 * SS, mode='wrap'); n = t.shape[0]; iu, iv = (U / k * SS).astype(int) % n, (V / k * SS).astype(int) % n; return t[iv, iu], r[iv, iu]
def box(p, i, j=None):   # a square ring between i and j px in from the edge
    d = np.minimum(np.minimum(p.X, p.W / SS - p.X - 1 / SS), np.minimum(p.Y, p.H / SS - p.Y - 1 / SS)); a = np.clip((d - i) * SS + .5, 0, 1); return (a if j is None else a * np.clip((j - d) * SS + .5, 0, 1)), d
def rim(d, i, j, h): c, r = (i + j) / 2, (j - i) / 2; return h * np.sqrt(np.maximum(0, 1 - ((d - c) / r) ** 2))

def nation(id):
    n = NATIONS[id]; g, en, jw, m, o = n[:3], n[3], n[4], META['nations'][id], os.path.join(OUT, id)
    # the large frame
    f = m['frame']; S = f['C'] * 2 + f['P']; T, B = f['T'], f['block']; p = Piece(S, S); band, d = box(p, 0, T); X, Y = np.minimum(p.X, S - p.X), np.minimum(p.Y, S - p.Y); bd = np.maximum(X, Y); blk = np.clip((B - bd) * SS, 0, 1)
    fil = mask(id + '-frame-fil') * np.clip((d - T + 3) * SS, 0, 1); p.gold(fil, dome(fil, 2.2, 2.1), g)
    p.shadow(band, 0, 1.6, 2.2, .75); ch, _ = box(p, 4, T - 4); p.enamel(ch, en); per = f['P'] / round(f['P'] / 52)
    mt = material(id, np.where(Y < X, p.X, p.Y) - f['C'], np.where(Y < X, Y, X), per / 128)
    if mt: e, a = shade(rim(d, 4, T - 4, 3) + mt[1] * .5); p.over(np.clip(mt[0] * (.35 + 1.05 * e)[..., None] + (np.exp((a - 1) * 24) * .25)[..., None], 0, 1).astype(F), ch)
    orn = mask(id + '-frame-band') * np.clip((bd - B) * SS, 0, 1) * (id not in ('tur', 'irq', 'pak', 'usa', 'jpn')); p.gold(orn, dome(orn, 1.3, 1.2), g)
    ra, _ = box(p, 0, 5.4); rb, _ = box(p, T - 5.4, T); bead, _ = box(p, 1.2, 1.2)
    p.gold(np.maximum(ra, rb), rim(d, 0, 3.4, 1.7) + rim(d, 3.4, 5.4, .8) + rim(d, T - 5.4, T - 3.6, .7) + rim(d, T - 3.6, T, 1.7), g)
    # jewels in gold rosettes, set along every side
    mid = S / 2
    for x, y in ((mid, 13), (mid, S - 13), (13, mid), (S - 13, mid)):
        r = np.hypot(p.X - x, p.Y - y); an = np.arctan2(p.Y - y, p.X - x); ro = np.clip((11.4 + 1.5 * np.cos(8 * an) - r) * SS, 0, 1); p.gold(ro, dome(ro, 3, 2) , g); p.jewel(x, y, 5.6, jw, g)
    cord = np.clip((1.5 - np.abs(d - T - 4)) * SS, 0, 1); tw = np.where(Y < X, p.X, p.Y); p.gold(cord, 1.2 * np.sqrt(np.maximum(0, 1 - ((d - T - 4) / 1.6) ** 2)) * (.72 + .28 * np.sin((tw + d * 1.2) * 2 * np.pi / 4)), g)
    # the corner block: a raised square of enamel carrying the nation's emblem
    p.shadow(blk, 1, 1.6, 2.4, .7); bi = np.minimum(np.minimum(X, Y), B - bd); p.gold(blk, rim(bi, 0, 3.6, 2.4), g); inn = np.clip((bi - 3.4) * SS, 0, 1); p.enamel(inn, en); bo = mask(id + '-frame-boss') * inn; p.gold(bo, dome(bo, 1.3, 1.3), g)
    p.save(o + '/frame.webp', 86)
    # the small frame for floating panels
    f = m['panel']; S = f['C'] * 2 + f['P']; T = f['T']; p = Piece(S, S); band, d = box(p, 0, T); X, Y = np.minimum(p.X, S - p.X), np.minimum(p.Y, S - p.Y); bd = np.maximum(X, Y)
    fil = mask(id + '-panel-fil') * np.clip((d - T + 2) * SS, 0, 1); p.gold(fil, dome(fil, 1.5, 1.4), g); p.shadow(band, 0, 1, 1.5, .7); ch, _ = box(p, 2.4, T - 2.4); p.enamel(ch, en)
    per = f['P'] / 5; t = np.where(Y < X, p.X, p.Y) - f['C']; be = np.hypot((t + per / 2) % per - per / 2, d - T / 2); bm = np.clip((1.45 - be) * SS, 0, 1) * (bd > 17); p.gold(bm, 1.3 * np.sqrt(np.maximum(0, 1 - (be / 1.45) ** 2)), g)
    ra, _ = box(p, 0, 2.8); rb, _ = box(p, T - 2.8, T); p.gold(np.maximum(ra, rb), rim(d, 0, 2.8, 1.3) + rim(d, T - 2.8, T, 1.3), g)
    blk = np.clip((17 - bd) * SS, 0, 1); bi = np.minimum(np.minimum(X, Y), 17 - bd); p.gold(blk, np.minimum(bi, 2) * .8, g)
    for x in (8.5, S - 8.5):
        for y in (8.5, S - 8.5): p.jewel(x, y, 4.6, jw, g)
    p.save(o + '/panel.webp', 88)
    # band, along the foot of the top bar, and turned for the side rails
    b = mask(id + '-band')
    for name, mm in (('band', b), ('bandv', np.rot90(b))):
        h, w = mm.shape; p = Piece(w / SS, h / SS); d = np.minimum(p.Y, 26 - p.Y) if name == 'band' else np.minimum(p.X, 26 - p.X); d = np.abs(d); full = np.ones_like(p.a); p.enamel(full * (d > 4), en)
        wrap = np.concatenate([mm] * 3, 1 if name == 'band' else 0); hh = dome(wrap, 1.3, 1.2); hh = hh[:, w:2 * w] if name == 'band' else hh[h:2 * h]; mm = mm * (d > 4.4); p.gold(mm, hh, g); p.gold(np.clip((5 - d) * SS, 0, 1), rim(d, 0, 3.2, 1.6) + rim(d, 3.2, 5, .7), g); p.a[:] = 1; p.save(f'{o}/{name}.webp', 84)
    # section rules, one for each side of a heading
    r = mask(id + '-rule')
    for name, mm in (('rule-r', r), ('rule-l', r[:, ::-1])): p = Piece(180, 26); p.gold(mm, dome(mm, 1.6, 1.5), g); p.save(f'{o}/{name}.webp', 86)
    # medallion: the emblem on enamel inside a beaded ring; and the same ring, open, for portraits
    for name in ('medal', 'ring'):
        p = Piece(112, 112); r = np.hypot(p.X - 56, p.Y - 56); disc = np.clip((53 - r) * SS, 0, 1); hole = np.clip((r - 42) * SS, 0, 1)
        p.shadow(disc * (hole if name == 'ring' else 1), .6, 1.6, 1.6, .7)
        if name == 'medal': p.enamel(np.clip((43 - r) * SS, 0, 1), en); em = np.zeros_like(p.a); e = np.asarray(Image.fromarray((mask(id + '-emblem') * 255).astype(np.uint8)).resize((76 * SS, 76 * SS), Image.LANCZOS), F) / 255; q = 18 * SS; em[q:q + 76 * SS, q:q + 76 * SS] = e; em *= np.clip((41 - r) * SS, 0, 1); p.gold(em, dome(em, 1.9, 2), g)
        an = np.arctan2(p.Y - 56, p.X - 56); k = 40; be = np.hypot(((an * k / 2 / np.pi) % 1 - .5) * 2 * np.pi * 47.5 / k, r - 47.5); hb = 1.9 * np.sqrt(np.maximum(0, 1 - (be / 2.9) ** 2)); ring = disc * hole
        p.gold(ring, np.maximum(hb, rim(r, 50.2, 53, 1.6) + rim(r, 42, 45, 1.6)), g, sh=False)
        for a in (0, 90, 180, 270): p.jewel(56 + 47.5 * np.cos(np.radians(a)), 56 + 47.5 * np.sin(np.radians(a)), 3.6, jw, g)
        p.save(f'{o}/{name}.webp', 88)
    # cloth: thread woven into the ground, with the weave catching the light
    c = mask(id + '-cloth'); h, w = c.shape; t3 = np.tile(c, (3, 3)); hh = gauss(t3, .55 * SS)[h:2 * h, w:2 * w]; gy, gx = np.gradient(gauss(t3, .8 * SS)); lit = (-(gx * L1[0] + gy * L1[1]) * SS * 1.2)[h:2 * h, w:2 * w]
    p = Piece(w / SS, h / SS); weave = .5 + .5 * np.sin(p.X * 2 * np.pi / 1.5) * np.sin(p.Y * 2 * np.pi / 1.5 + np.pi * hh); a, b2 = rgb(n[5]), rgb(n[6]); col = a + (b2 - a) * (hh * .8)[..., None]; p.c = np.clip(col * (.80 + .34 * weave + lit * .7)[..., None], 0, 1).astype(F); p.a[:] = 1; p.save(o + '/cloth.webp', 90)

def furniture(id):   # the architecture around a dialog, and the textile trimmings
    n = NATIONS[id]; g, en, jw, o = n[:3], n[3], n[4], os.path.join(OUT, id); c1, c2 = rgb(n[5]), rgb(n[6]); ce = rgb(en)
    m = mask(id + '-canopy'); p = Piece(460, 170); back = np.clip(gauss(m, 3.2 * SS) * 3.2 - .55, 0, 1); p.shadow(back, 0, 2, 3, .8); p.over(ce * .5, back * .92); p.gold(m, dome(m, 3.4, 3.4), g); p.save(o + '/canopy.webp', 86)
    m = mask(id + '-crest'); p = Piece(180, 36); back = np.clip(gauss(m, 1.4 * SS) * 3 - .5, 0, 1); p.over(ce * .4, back * .9); p.gold(m, dome(m, 1.8, 1.8), g); p.jewel(90, 19, 3.6, jw, g); p.save(o + '/crest.webp', 88)
    p = Piece(180, 36); m2 = m[::-1]; back = np.clip(gauss(m2, 1.4 * SS) * 3 - .5, 0, 1); p.over(ce * .4, back * .9); p.gold(m2, dome(m2, 1.8, 1.8), g); p.jewel(90, 17, 3.6, jw, g); p.save(o + '/apron.webp', 88)
    # a pillar: shaft of enamel wound with a gold ribbon, capital of leaves, stepped foot
    def shaft(p, y0, y1, r=17):
        u = (p.X - 44) / r; al = np.clip((r - np.abs(p.X - 44)) * SS, 0, 1) * np.clip((p.Y - y0) * SS + .5, 0, 1) * np.clip((y1 - p.Y) * SS + .5, 0, 1); z = np.sqrt(np.maximum(0, 1 - u ** 2)); asn = np.arcsin(np.clip(u, -1, 1))
        lit = .3 + .9 * np.clip(-.55 * u + .72 * z, 0, 1) ** 1.6 + .8 * np.exp(-((u + .42) / .13) ** 2); flute = .84 + .16 * np.cos(asn * 14); p.over(np.clip(ce * (lit * flute)[..., None], 0, 1), al)
        mt = material(id, asn / np.pi * 64 + 32, p.Y, .375)
        if mt: p.over(np.clip(mt[0] * (lit * (.8 + .3 * mt[1]))[..., None], 0, 1).astype(F), al)
        if mt and id != 'irl': return
        t = ((p.Y / 48 + asn / np.pi) % 1); rb = np.clip((.17 - np.abs(t - .5)) * 60, 0, 1) * al; hh = 1.6 * np.sqrt(np.maximum(0, 1 - ((t - .5) / .17) ** 2)) + z * r * .55; p.gold(rb, hh, g); be = np.hypot(((p.Y / 48 + asn / np.pi) % 1) * 48 - 0, (((asn / np.pi) * 6) % 1 - .5) * 9); bm = np.clip((2.1 - be) * SS, 0, 1) * al * (z > .25); p.gold(bm, 1.8 * np.sqrt(np.maximum(0, 1 - (be / 2.1) ** 2)), g)
    def slab(p, y0, y1, w, h=2.2):
        d = np.minimum(np.minimum(p.Y - y0, y1 - p.Y), w / 2 - np.abs(p.X - 44)); al = np.clip(d * SS + .5, 0, 1); k = min((y1 - y0) / 2, 5); p.gold(al, h * np.sqrt(np.maximum(0, 1 - (1 - np.clip(d / k, 0, 1)) ** 2)), g)
    p = Piece(88, 96); shaft(p, 60, 96); 
    m = mask(id + '-capital'); pad = np.zeros_like(p.a); pad[14 * SS:74 * SS] = m; bell = np.clip((17 + np.clip((66 - p.Y) / 46, 0, 1) ** 2 * 20 - np.abs(p.X - 44)) * SS, 0, 1) * ((p.Y > 16) & (p.Y < 70)); p.over(ce * .6, bell); p.gold(pad, dome(pad, 2.6, 2.6), g); slab(p, 2, 17, 84, 3); slab(p, 69, 77, 46); 
    for x in (14, 34, 54, 74): p.jewel(x, 9.5, 3.4, jw, g)
    p.save(o + '/pillar-top.webp', 86); p = Piece(88, 96); shaft(p, -9, 200); p.a = np.where(p.a > .5, np.maximum(p.a, .0), p.a); p.save(o + '/pillar-mid.webp', 84)
    p = Piece(88, 52); shaft(p, -9, 12); slab(p, 6, 15, 46); slab(p, 14, 28, 64, 3); slab(p, 27, 50, 84, 3.4); 
    for x in (20, 44, 68): p.jewel(x, 38.5, 5, jw, g)
    p.save(o + '/pillar-foot.webp', 86)
    # a lantern on a chain, with a silk tassel
    kind = {'chn': 'globe', 'port': 'box', 'tur': 'tear', 'irq': 'tear', 'pak': 'tear', 'jpn': 'box', 'usa': 'globe', 'gbr': 'box', 'irl': 'globe'}[id]; p = Piece(76, 210); x = p.X - 38; t = (p.Y - 62) / 62; tt = np.clip(t, 0, 1)
    w = {'globe': 27 * np.sqrt(np.maximum(0, 1 - (2 * tt - 1) ** 2 * .82)), 'tear': 27 * np.sin(np.pi * tt ** 1.5 * .93 + .16) ** .9, 'box': 19 + 6 * (1 - np.abs(2 * tt - 1))}[kind]; w = np.nan_to_num(w) + 1
    be = np.abs((p.Y % 7) - 3.5); ch = np.clip((3 - np.hypot(x * 1.2, be)) * SS, 0, 1) * np.clip((np.hypot(x * 1.2, be) - 1.1) * SS, 0, 1) * (p.Y < 50); p.gold(ch, dome(ch, 1, 1), g)
    body = np.clip((w - np.abs(x)) * SS, 0, 1) * ((t > 0) & (t < 1)); p.shadow(body, 0, 2, 3, .7); u = np.clip(x / w, -1, 1); glow = np.exp(-(u * 1.15) ** 2 - ((t - .55) * 1.7) ** 2); col = ce * (.55 + .5 * np.sqrt(1 - u ** 2))[..., None] + np.array([1., .62, .22], F) * (glow * .85)[..., None]; p.over(np.clip(col, 0, 1), body)
    ribs = np.clip((.055 - np.abs(((np.arcsin(u) / np.pi + .5) * 4) % 1 - .5)) * 40, 0, 1) * body; p.gold(ribs, ribs * 1.2, g, sh=False)
    e = np.asarray(Image.fromarray((mask(id + '-emblem') * 255).astype(np.uint8)).resize((30 * SS, 30 * SS), Image.LANCZOS), F) / 255; em = np.zeros_like(p.a); em[79 * SS:109 * SS, 23 * SS:53 * SS] = e; em *= np.hypot(p.X - 38, p.Y - 94) < 13.6; p.gold(em, dome(em, 1, 1.2), g)
    for y0, y1, a, b in ((49, 64, 4, 15), (122, 131, 15, 8), (131, 139, 5, 7)): q = (p.Y - y0) / (y1 - y0); ww = a + (b - a) * np.clip(q, 0, 1); al = np.clip((ww - np.abs(x)) * SS, 0, 1) * ((q >= 0) & (q <= 1)); p.gold(al, ww * np.sqrt(np.maximum(0, 1 - np.clip(x / ww, -1, 1) ** 2)) * .5, g)
    q = np.clip((p.Y - 139) / 62, 0, 1); ww = 7 + 4.5 * q; al = np.clip((ww - np.abs(x)) * SS, 0, 1) * ((p.Y > 139) & (p.Y < 199 + 2.4 * np.sin(x * 2.1))); strand = .55 + .45 * np.sin(x / ww * 26 + np.sin(p.Y * .1)); sil = rgb(jw) * (strand * (1.05 - .4 * np.abs(x / ww)))[..., None]; p.over(np.clip(sil, 0, 1), al); band = al * ((p.Y > 146) & (p.Y < 152)); p.gold(band, band * 1.4, g, sh=False); p.save(o + '/pendant.webp', 86)
    # drapery: swags of brocade edged with gold fringe, 300 x 92 to the repeat
    p = Piece(300, 92); s_ = np.sin(np.pi * p.X / 300); low = 24 + 40 * s_ ** .8; al = np.clip((low - p.Y) * SS, 0, 1); v = p.Y / low; fold = .5 + .5 * np.sin((v * (3.2 + 1.2 * s_)) * 2 * np.pi - 1.2 + .8 * np.cos(p.X / 300 * 2 * np.pi)); sh = (.34 + .95 * fold ** 1.5) * (.55 + .5 * s_); th = np.tile(mask(id + '-cloth'), (2, 4))[:p.H, :p.W]; base = (c2 * 1.35 + .02) + th[..., None] * rgb(g[0]) * .4; fr = np.clip((p.Y - low + 1) * SS, 0, 1) * np.clip((low + 13 + 1.6 * np.sin(p.X * 2.3) - p.Y) * SS, 0, 1); p.shadow(np.maximum(al, fr), 0, 4, 4, .7)
    thr = .42 + .34 * np.sin(p.X * 2 * np.pi / 2) + .16 * np.clip(1 - (p.Y - low) / 13, 0, 1); p.over(ramp(np.clip(thr, .1, 1).astype(F), g), fr); p.over(np.clip(base * sh[..., None], 0, 1).astype(F), al); br = np.clip((2.6 - np.abs(p.Y - low)) * SS, 0, 1); p.gold(br, 1.8 * np.sqrt(np.maximum(0, 1 - ((p.Y - low) / 2.7) ** 2)) * (.75 + .25 * np.sin(p.X * 2 * np.pi / 5)), g)
    for xx in (0, 300):
        r = np.hypot(p.X - xx, p.Y - 17); an = np.arctan2(p.Y - 17, p.X - xx); q = np.clip((p.Y - 28) / 44, 0, 1); dx = np.abs(p.X - xx); ta = np.clip((4 + 4 * q - dx) * SS, 0, 1) * ((p.Y > 26) & (p.Y < 74)); p.over(np.clip(rgb(jw) * (.6 + .45 * np.sin((p.X - xx) * 3))[..., None], 0, 1).astype(F), ta); ro = np.clip((12.5 + 1.8 * np.cos(8 * an) - r) * SS, 0, 1); p.gold(ro, dome(ro, 4, 3), g); p.jewel(xx, 17, 5.6, jw, g)
    p.save(o + '/swag.webp', 82)
    p = Piece(48, 20); thr = .40 + .36 * np.sin(p.X * 2 * np.pi / 2) + .1 * np.sin(p.X * 2 * np.pi / 16); al = np.clip((15.5 + 2.6 * np.cos(p.X * 2 * np.pi / 16) - p.Y) * SS, 0, 1); p.over(ramp(np.clip(thr, .1, 1).astype(F), g), al); d = np.abs(p.Y - 2.6); p.gold(np.clip((2.6 - d) * SS, 0, 1), 1.6 * np.sqrt(np.maximum(0, 1 - (d / 2.7) ** 2)) * (.7 + .3 * np.sin((p.X + p.Y) * 2 * np.pi / 4)), g); p.save(o + '/fringe.webp', 84)
    # a heading plaque: enamel in a gold rim, with pointed, jewelled ends
    p = Piece(200, 52); X = np.minimum(p.X, 200 - p.X); Yc = np.abs(p.Y - 26); s = np.minimum(19 - Yc, (X - 5 - Yc * .9) * .74); al = np.clip(s * SS, 0, 1); p.shadow(al, 0, 1.6, 2, .8); p.gold(al, rim(s, 0, 3.4, 1.8), g, sh=False); inn = np.clip((s - 3.2) * SS, 0, 1); c = ce[None, None] * (1.25 - .7 * p.Y / 52)[..., None] + (np.clip(1 - (p.Y - 8) / 18, 0, 1) * .12)[..., None]; p.over(np.clip(c, 0, 1).astype(F), inn); p.over(rgb(g[1]), np.clip(1 - np.abs(s - 5.6) * 1.8, 0, 1) * .8)
    for xx in (22, 178): p.jewel(xx, 26, 4.2, jw, g)
    p.save(o + '/plaque.webp', 88)

def common():
    g = NATIONS['tur'][:3]; o = os.path.join(OUT, 'common')
    def shape(p, cut, i=0):   # a plate with scooped corners, like a cartouche
        w, h = p.W / SS, p.H / SS; X, Y = np.minimum(p.X, w - p.X), np.minimum(p.Y, h - p.Y); return np.minimum(np.minimum(X, Y), np.hypot(X, Y) - cut) - i
    def plate(name, fill, cut=7, face=None):
        p = Piece(120, 64); s = shape(p, cut, 2); al = np.clip(s * SS, 0, 1); p.shadow(al, 0, 1.2, 1, .8)
        if name == 'gold':
            # a cast bar: rolled edge, a fine engraved line, a brushed and gently domed face
            y = p.Y / 64; h = rim(s, 0, 4, 1.7) + rim(s, 5, 6.6, -.5); e, _ = shade(h); face = np.clip((s - 4) * .5, 0, 1); br = gauss(rng.standard_normal(al.shape).astype(F), (.25 * SS, 14 * SS)); br /= br.std(); e = e * (1 - face * .0) + face * (.30 - .42 * y + .018 * br); p.over(ramp(e, g), al)
        else:
            p.gold(al, rim(s, 0, 3.6, 1.7), g, sh=False); inn = np.clip((s - 3.4) * SS, 0, 1)
            if fill is None: p.a *= 1 - np.clip((s - 3.4) * SS, 0, 1)
            else:
                y = p.Y / 64; c = rgb(fill)[None, None] * (1.28 - .85 * y)[..., None]; gl = np.clip(1 - y * 2.1, 0, 1) * .17 * np.clip((s - 5) * .6, 0, 1); p.over(np.clip(c + gl[..., None], 0, 1).astype(F), inn); p.shadow(np.clip((4.4 - s) * SS, 0, 1) * inn, 0, 1.2, 1.2, .5); q = np.clip(1 - np.abs(s - 6.2) * 1.7, 0, 1) * .75; p.over(rgb(g[1]) * 1., q)
        p.save(f'{o}/btn-{name}.webp', 90)
    plate('gold', None); plate('ruby', '#a3211b'); plate('rim', None)
    # End turn: a long ruby cartouche between two winged, jewelled gold ends
    p = Piece(220, 72); w, h = 220, 72; X = np.minimum(p.X, w - p.X); Yc = np.abs(p.Y - 36); s = np.minimum(np.minimum(29 - Yc, X - 18), np.hypot(X - 18, 29 - Yc) - 9); al = np.clip(s * SS, 0, 1)
    wing = np.maximum(np.clip((15 - np.abs(X - 17) - Yc * .95 + 2) * SS, 0, 1), 0); 
    p.shadow(np.maximum(al, wing), 0, 1.6, 2, .8); p.gold(al, rim(s, 0, 4.6, 2.2), g, sh=False); inn = np.clip((s - 4.4) * SS, 0, 1); y = p.Y / h; c = rgb('#a8201a')[None, None] * (1.42 - 1.0 * y)[..., None]; gl = np.clip(1 - (y - .1) * 2.3, 0, 1) * .16; p.over(np.clip(c + gl[..., None], 0, 1).astype(F), inn); p.shadow(np.clip((5.6 - s) * SS, 0, 1) * inn, 0, 1.6, 1.8, .55); q = np.clip(1 - np.abs(s - 7.6) * 1.5, 0, 1) * .85; p.over(rgb(g[1]), q)
    p.gold(wing, 2.6 * np.sqrt(np.clip(1 - ((np.abs(X - 17) + Yc * .95) / 17) ** 2, 0, 1)), g); p.jewel(17, 36, 6.4, '#d92a22', g); p.jewel(w - 17, 36, 6.4, '#d92a22', g); p.save(o + '/btn-end.webp', 90)
    # parchment, for heralds and labels
    H = W = 256; q = np.zeros((H, W), F)
    for sg, k in ((40, 1.), (14, .5), (4, .25), (1, .22)): z = gauss(rng.standard_normal((H, W)).astype(F), sg, mode='wrap'); q += z / z.std() * k
    q /= q.std(); c = rgb('#ecd9ae')[None, None] * (1 + q * .05)[..., None]; c[..., 2] -= np.maximum(0, q) * .02; Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)).save(o + '/parchment.webp', quality=92)
    # the wordmark, cast in gold
    from fontTools.ttLib import TTFont
    import tempfile; t = TTFont(os.path.join(ROOT, 'fonts/cinzel-latin-700-normal.woff2')); t.flavor = None; tf = tempfile.mktemp('.ttf'); t.save(tf)
    big, small = ImageFont.truetype(tf, 118 * SS), ImageFont.truetype(tf, 92 * SS); im = Image.new('L', (700 * SS, 150 * SS), 0); dr = ImageDraw.Draw(im); x = 14 * SS
    for i, ch in enumerate('VASSALIA'): ft = big if i in (0, 7) else small; dr.text((x, 118 * SS), ch, 255, font=ft, anchor='ls'); x += dr.textlength(ch, ft) + (2 if i == 0 else 5) * SS
    W = int(x / SS) + 14; m = np.asarray(im.crop((0, 0, W * SS, 150 * SS)), F) / 255; p = Piece(W, 150); fat = np.clip(gauss(m, 1.5 * SS) * 6, 0, 1); p.shadow(fat, 1, 5, 5, .85); p.over(rgb('#1d0f04'), fat); d = edt(m > .5) / SS; p.gold(m, np.minimum(d, 5) * .62, g, sh=False); p.save(o + '/wordmark.webp', 92); print('wordmark', W)

if __name__ == '__main__':
    todo = sys.argv[2].split(',') if len(sys.argv) > 2 else ['common', *META['nations']]
    for t in todo: common() if t == 'common' else (nation(t), furniture(t)); print(t, flush=True)
