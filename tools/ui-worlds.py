#!/usr/bin/env python3
"""Step 2 of the map view's architecture: lights the materials and silhouettes from tools/ui-worlds.js.

Usage: python3 tools/ui-worlds.py <maskDir> [tur,irq,...]   ->  assets/ui/<nation>/w-*.webp (two image pixels per CSS pixel)
Run tools/ui-ornament.js on the same folder first: its meta.json and emblems are used here.
"""
import importlib.util, os, sys
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as gauss

spec = importlib.util.spec_from_file_location('relief', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ui-relief.py')); K = importlib.util.module_from_spec(spec); spec.loader.exec_module(K)
SS, F, SRC, rgb = K.SS, np.float32, K.SRC, K.rgb
# metal (dark, mid, light), jewel, how much the relief stands out, gloss, stone grain, and the End turn button's face
WORLD = {
    'tur': (('#7d5a22', '#d6b060', '#f7dc98'), '#c8351f', .9, .55, .03, '#b3261a'),
    'irq': (('#86601f', '#deb45c', '#ffe3a0'), '#28b8c4', 1.2, .5, .06, '#a4600b'),
    'chn': (('#8a5f14', '#e6b84c', '#ffe48f'), '#1fae74', 1.0, .6, .03, '#b4140a'),
    'jpn': (('#54391d', '#b98a4a', '#efcf94'), '#d8341f', .8, .12, .05, '#a81e14'),
    'usa': (('#4a5768', '#a9b8c8', '#f4f8fc'), '#c8322a', 1.0, .6, .02, '#b21f2b'),
    'gbr': (('#5c5346', '#b5a992', '#f3ead8'), '#7a2bb0', 1.3, .06, .13, '#6a1d8c'),
    'irl': (('#4e3417', '#b07b3a', '#f1c680'), '#4fbf5a', 1.7, .08, .16, '#17703c'),
    'pak': (('#86692c', '#debc6a', '#ffe9ae'), '#c0392b', .7, .45, .02, '#0d6b5b'),
}
def img(name, mode='L'): return np.asarray(Image.open(os.path.join(SRC, name + '.png')).convert(mode), F) / 255
def wrapx(a, pad): return np.pad(a, ((0, 0), (pad, pad)) + ((0, 0),) * (a.ndim - 2), mode='wrap')

class World(K.Piece):
    """A piece in one nation's material. With loop=True the piece repeats sideways, so it is drawn with its neighbours' edges."""
    def __init__(s, id, w, h, loop=False):
        s.pad = 24 if loop else 0; super().__init__(w + 2 * s.pad, h); s.id = id; s.g, s.jw, s.bump, s.gloss, s.grain, s.face = WORLD[id]; s.tex, s.rel = img(f'w-{id}-tex', 'RGB'), img(f'w-{id}-rel'); s.w = w; s.X = s.X - s.pad
    def m(s, name): a = img(f'w-{s.id}-{name}'); return wrapx(a, s.pad * SS) if s.pad else a
    def mat(s, al, depth=5, high=3, scale=1., ox=0, oy=0, turn=False, dark=1., grow=None):
        U, V = (s.Y, s.X) if turn else (s.X, s.Y); per = 128 * SS; iu = ((U / scale + ox) * SS).astype(int) % per; iv = ((V / scale + oy) * SS).astype(int) % per
        col, rel = s.tex[iv, iu], gauss(s.rel, .5 * SS, mode='wrap')[iv, iu]; d = edt(np.pad(al > .5, 1, constant_values=True))[1:-1, 1:-1].astype(F) / SS
        q = np.clip(d / depth, 0, 1); h = high * np.sqrt(np.maximum(0, 1 - (1 - q) ** 2)) + rel * s.bump * scale; r = np.random.default_rng(3); nz = r.standard_normal(al.shape).astype(F); z = gauss(nz, 1.1 * SS, mode='wrap'); z2 = gauss(nz, 5 * SS, mode='wrap'); z = z / z.std() * .6 + z2 / z2.std() * .6
        h = h + z * s.grain * 1.6; e, a = K.shade(h); lit = .30 + 1.12 * e; c = col * dark * (lit * (1 + z * s.grain))[..., None]; c = c + (np.exp((a - 1) * 22) * s.gloss)[..., None]; s.over(np.clip(c, 0, 1).astype(F), al); return d
    def edge(s, al, i=0, w=2.6, h=1.5):   # a metal bead that follows the outline, i px in
        d = edt(np.pad(al > .5, 1, constant_values=True))[1:-1, 1:-1].astype(F) / SS; r = np.clip((d - i) * SS, 0, 1) * np.clip((i + w - d) * SS, 0, 1) * al; s.gold(r, h * np.sqrt(np.maximum(0, 1 - ((d - i - w / 2) / (w / 2)) ** 2)), s.g, sh=False)
    def orn(s, m, r=1.6, h=1.6): s.gold(m, K.dome(m, r, h), s.g)
    def well(s, y0, y1, k=.88, soft=0):   # a sunken dark field for lettering
        d = np.minimum(s.Y - y0, y1 - s.Y); al = np.clip(d * SS, 0, 1); c = rgb(K.NATIONS[s.id][5]) * .9; s.over(np.broadcast_to(c, s.c.shape).astype(F), al * k); s.over(np.zeros(3, F), al * np.clip(1 - (s.Y - y0) / 7, 0, 1) * .6); b = np.clip((1.5 - np.abs(d)) * SS, 0, 1); s.gold(b, 1.2 * np.sqrt(np.maximum(0, 1 - (d / 1.6) ** 2)), s.g, sh=False)
    def done(s, name, q=84):
        if s.pad: k = s.pad * SS; s.c, s.a, s.W = s.c[:, k:-k], s.a[:, k:-k], s.W - 2 * k
        s.save(os.path.join(K.OUT, s.id, f'w-{name}.webp'), q)

def lintel(id):   # the top bar: wall, a sunken field for the lettering, and what hangs from it
    p = World(id, 160, 110, True); a = p.m('top'); p.shadow(a, 0, 4, 4, .75); p.mat(a, 4, 2.4, .5 if id != 'gbr' else .75); p.edge(a * (p.Y > 66), 0, 2.2)
    b = np.clip((p.Y - 66) * SS, 0, 1) * np.clip((71 - p.Y) * SS, 0, 1); p.gold(b, 2 * np.sqrt(np.maximum(0, 1 - ((p.Y - 68.5) / 2.6) ** 2)), p.g); p.well(5, 56, .86); p.orn(p.m('topO') * (p.Y > 57)); p.done('top')
def ledge(id):    # the parapet along the bottom
    p = World(id, 160, 132, True); a = p.m('ledge'); p.shadow(a, 0, -1, 4, .6); p.mat(a, 4, 2.6, .5 if id != 'gbr' else .75, oy=4); p.edge(a * (p.Y < 46), 0, 1.9, 1.3); p.shadow(np.clip((p.Y - 44) * SS, 0, 1) * np.clip((48 - p.Y) * SS, 0, 1), 0, 3, 3, .55); p.orn(p.m('ledgeO')); p.over(np.zeros(3, F), np.clip((p.Y - 66) / 90, 0, 1) * .75 * a); p.done('ledge')
def wall(id):     # the side rail, 64 wide, repeating downward every 128
    p = World(id, 64, 128); full = np.ones_like(p.a); p.mat(full, .01, 0, .5 if id != 'gbr' else 1, turn=False); e = np.minimum(p.X, 64 - p.X); p.over(np.zeros(3, F), np.exp(-e / 5) * .55); p.over(rgb(K.NATIONS[id][5]), np.clip((e - 6) / 3, 0, 1) * .5); r = np.clip((p.X - 57) * SS, 0, 1); d = np.abs(p.X - 60.5); p.gold(r, 2 * np.sqrt(np.maximum(0, 1 - (d / 3.5) ** 2)), p.g); k = np.hypot(d, ((p.Y + 8) % 16) - 8); b = np.clip((2.2 - k) * SS, 0, 1); p.gold(b, 1.6 * np.sqrt(np.maximum(0, 1 - (k / 2.2) ** 2)) + 1.6, p.g); p.done('wall', 80)
def corner(id):
    p = World(id, 320, 230); a = p.m('span'); p.shadow(a, 2, 5, 5, .75)
    p.mat(a, 6, 4, .5 if id not in ('gbr', 'irl', 'pak') else .8); p.edge(a, 0, 2.6 if id != 'jpn' else 1.2, 1.7)
    if id == 'gbr':   # stained glass in the tracery
        for x, y, r, c in ((62, 60, 29, '#7a2bb0'), (124, 34, 16, '#b3202c'), (32, 122, 16, '#b3202c'), (176, 26, 9, '#1f62b8'), (25, 170, 8, '#1f62b8')): d = np.hypot(p.X - x, p.Y - y); an = np.arctan2(p.Y - y, p.X - x); g = np.clip((r - d) * SS, 0, 1); cc = np.where((np.floor(an / (np.pi / 4)) % 2)[..., None] > 0, rgb(c), rgb('#d99a2b') if r > 12 else rgb(c)) * (.5 + .9 * np.exp(-((d / r) ** 2) * 1.5) + .12 * np.sin(p.X * .9 + p.Y * .5))[..., None]; p.over(np.clip(cc, 0, 1).astype(F), g); ld = np.clip((1 - np.abs(((an / (np.pi / 4)) + .5) % 1 - .5) * d * .78) * SS, 0, 1) * g; p.over(rgb('#15110d'), ld)
    o = p.m('spanO') * np.clip(a * 1.2 + (id == 'usa'), 0, 1); p.orn(o, 2.2, 2.4)
    if id == 'jpn':
        b = np.asarray(Image.open(os.path.join(SRC, 'w-jpn-blossom.png')).convert('RGBA'), F) / 255; p.shadow(b[..., 3], 1, 2.5, 2, .5); e, _ = K.shade(K.dome(b[..., 3], 2, 1)); p.over(np.clip(b[..., :3] * (.55 + .62 * e)[..., None], 0, 1).astype(F), b[..., 3])
    if id in ('tur', 'pak', 'chn', 'irq', 'irl'):
        for x, y, r in {'tur': ((160, 16, 5), (16, 146, 5), (118, 26, 4), (26, 112, 4)), 'pak': ((160, 14, 4), (14, 104, 4)), 'chn': ((320 - 12, 7, 4), (7, 218, 4)), 'irq': ((44, 44, 5),), 'irl': ((60, 60, 6),)}[id]: p.jewel(x, y, r, p.jw, p.g)
    q = p.a.copy(); p.done('spl', 86); p2 = World(id, 320, 230); p2.c, p2.a = p.c[:, ::-1], q[:, ::-1]; p2.done('spr', 86)
def tab(id):
    for on in (0, 1):
        p = World(id, 54, 58); a = p.m('tab'); p.shadow(a, 0, 1.4, 1.6, .8); p.gold(a, K.dome(a, 3, 2.2), p.g, sh=False); d = edt(a > .5) / SS; inn = np.clip((d - 3.2) * SS, 0, 1); base = rgb(p.face) if on else rgb(K.NATIONS[id][5]) * 1.15; gl = (1.5 - 1.0 * p.Y / 58) if on else (1.25 - .7 * p.Y / 58); p.over(np.clip(base * gl[..., None], 0, 1).astype(F), inn); p.over(np.zeros(3, F), inn * np.clip(1 - (d - 3.2) / 4, 0, 1) * .5)
        if on: p.over(rgb(p.g[2]), np.clip(1 - np.abs(d - 5) * 1.6, 0, 1) * .8)
        p.done('tab-on' if on else 'tab', 88)
def end(id):
    p = World(id, 230, 74); a = p.m('end'); p.shadow(a, 0, 2, 2, .85); d = edt(a > .5) / SS; p.mat(a, 4, 2.6, .5); p.edge(a, 0, 2.6, 1.8); inn = np.clip((d - 8) * SS, 0, 1); c = rgb(p.face)[None, None] * (1.55 - 1.1 * p.Y / 74)[..., None]; z = gauss(np.random.default_rng(4).standard_normal(a.shape).astype(F), (.4 * SS, 9 * SS)); z /= z.std(); c = c * (1 + .05 * z)[..., None] + (np.clip(1 - (p.Y - 16) / 20, 0, 1) * .15)[..., None]; p.over(np.clip(c, 0, 1).astype(F), inn); p.over(np.zeros(3, F), inn * np.clip(1 - (d - 8) / 3.5, 0, 1) * .55); r = np.clip((d - 7) * SS, 0, 1) * np.clip((9.4 - d) * SS, 0, 1); p.gold(r, 1.4 * np.sqrt(np.maximum(0, 1 - ((d - 8.2) / 1.3) ** 2)), p.g, sh=False)
    for x in (19, 211): p.jewel(x, 37, 5.2, p.jw, p.g)
    p.done('end', 90)
def outline(id, X, Y, k=1.):   # each country cuts its corners its own way
    X, Y = X / k, Y / k; return k * {'tur': np.hypot(X, Y) - 8, 'irq': np.maximum(X, Y) - 7, 'chn': np.hypot(X, Y) - 8, 'jpn': X + Y - 1, 'usa': (X + Y - 11) * .707, 'gbr': np.minimum((X + Y - 9) * .707, np.hypot(X, Y - 11) - 4), 'irl': 11 - np.hypot(np.minimum(X - 11, 0), np.minimum(Y - 11, 0)), 'pak': np.minimum(np.hypot(X, Y) - 6, np.hypot(X - 10, Y) - 4)}[id]
def tile(id):     # a plaque for one figure in the top bar; border-image 20, face left open
    p = World(id, 80, 46); X, Y = np.minimum(p.X, 80 - p.X), np.minimum(p.Y, 46 - p.Y); cut = outline(id, X, Y)
    s = np.minimum(np.minimum(X, Y) - 1.5, cut); a = np.clip(s * SS, 0, 1); r = a * np.clip((3.4 - s) * SS, 0, 1); p.shadow(a, 0, 1.2, 1, .8); p.over(rgb(K.NATIONS[id][5]) * .75, a); p.over(np.zeros(3, F), a * np.clip(1 - (p.Y - 4) / 12, 0, 1) * .5); p.over(rgb(p.g[1]), a * np.clip(1 - np.abs(s - 5.2) * 1.8, 0, 1) * .55); p.gold(r, 1.6 * np.sqrt(np.maximum(0, 1 - ((s - 1.7) / 1.8) ** 2)), p.g, sh=False); p.done('tile', 90)

PLATE = {'tur': None, 'irq': None, 'chn': None, 'jpn': ('#8d7a58', '#e9dcc0', '#fffaf0'), 'usa': None, 'gbr': None, 'irl': ('#7a4c20', '#d2974e', '#ffdca0'), 'pak': ('#a39a8a', '#ece5d8', '#ffffff')}
def button(id):   # a struck plate for buttons, and the bare rim of the same shape; border-image 32, as btn-gold in ui-relief.py
    for name in ('btn', 'rim'):
        p = World(id, 120, 64); X, Y = np.minimum(p.X, 120 - p.X), np.minimum(p.Y, 64 - p.Y); s = np.minimum(np.minimum(X, Y) - 2, outline(id, X, Y, 1.5)); a = np.clip(s * SS, 0, 1); p.shadow(a, 0, 1.2, 1, .8)
        if name == 'btn':
            g = PLATE[id] or p.g; h = K.rim(s, 0, 4, 1.7) + K.rim(s, 5, 6.6, -.5); e, _ = K.shade(h); f = np.clip((s - 4) * .5, 0, 1); z = gauss(np.random.default_rng(2).standard_normal(a.shape).astype(F), (.25 * SS, 14 * SS)); z /= z.std(); e = e + f * (.34 - .42 * p.Y / 64 + .035 * z); p.over(K.ramp(np.clip(e, .1, 1.2).astype(F), g), a)
            if PLATE[id]: p.gold(np.clip((3.6 - s) * SS, 0, 1) * a, K.rim(s, 0, 3.6, 1.7), p.g, sh=False)
        else: p.gold(a, K.rim(s, 0, 3.6, 1.7), p.g, sh=False); p.a *= 1 - np.clip((s - 3.4) * SS, 0, 1)
        p.done(name, 90)

if __name__ == '__main__':
    for t in sys.argv[2].split(',') if len(sys.argv) > 2 else WORLD:
        for f in (lintel, ledge, wall, corner, tab, end, tile, button): f(t)
        print(t, flush=True)
