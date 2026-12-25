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
    'jpn': ('#7c5f26', '#d6b262', '#f8e0a4', '#161110', '#d8341f', '#0b0908', '#33291f'),
    'usa': ('#7f6228', '#ceac60', '#f3dc9c', '#152f66', '#c8322a', '#070f20', '#1b3769'),
    'gbr': ('#83642a', '#dcb662', '#fbe2a4', '#4b1a70', '#c2182f', '#13071b', '#3f1a5a'),
    'irl': ('#7e6228', '#d8b65c', '#f9e39c', '#0c6a3a', '#7fd44e', '#041b0f', '#12502d'),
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
def box(p, i, j=None):   # a square ring between i and j px in from the edge
    d = np.minimum(np.minimum(p.X, p.W / SS - p.X - 1 / SS), np.minimum(p.Y, p.H / SS - p.Y - 1 / SS)); a = np.clip((d - i) * SS + .5, 0, 1); return (a if j is None else a * np.clip((j - d) * SS + .5, 0, 1)), d
def rim(d, i, j, h): c, r = (i + j) / 2, (j - i) / 2; return h * np.sqrt(np.maximum(0, 1 - ((d - c) / r) ** 2))

def nation(id):
    n = NATIONS[id]; g, en, jw, m, o = n[:3], n[3], n[4], META['nations'][id], os.path.join(OUT, id)
    # the large frame
    f = m['frame']; S = f['C'] * 2 + f['P']; T, B = f['T'], f['block']; p = Piece(S, S); band, d = box(p, 0, T); X, Y = np.minimum(p.X, S - p.X), np.minimum(p.Y, S - p.Y); bd = np.maximum(X, Y); blk = np.clip((B - bd) * SS, 0, 1)
    fil = mask(id + '-frame-fil') * np.clip((d - T + 3) * SS, 0, 1); p.gold(fil, dome(fil, 2.2, 2.1), g)
    p.shadow(band, 0, 1.6, 2.2, .75); ch, _ = box(p, 4, T - 4); p.enamel(ch, en)
    orn = mask(id + '-frame-band') * np.clip((bd - B) * SS, 0, 1); p.gold(orn, dome(orn, 1.3, 1.2), g)
    ra, _ = box(p, 0, 5.4); rb, _ = box(p, T - 5.4, T); bead, _ = box(p, 1.2, 1.2)
    p.gold(np.maximum(ra, rb), rim(d, 0, 3.4, 1.7) + rim(d, 3.4, 5.4, .8) + rim(d, T - 5.4, T - 3.6, .7) + rim(d, T - 3.6, T, 1.7), g)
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
    for t in todo: common() if t == 'common' else nation(t); print(t, flush=True)
