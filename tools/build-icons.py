#!/usr/bin/env python3
"""Build the game's app icons (home screen, install, favicon) from the Crowned Dragon arms (house gbr4).

Usage: python3 tools/build-icons.py   ->  assets/icons/

The painted arms (assets/houses/gbr4/crest-384.webp) are set on an oxblood lacquer ground with a damask lattice,
a gold glow, fine rays, a vignette and a drop shadow. Will picked this look on 17 Dec 2026 from the options in
icons/options/ on the icon-options branch.

    icon-192.png, icon-512.png                    "any" icons for the web manifest (arms a little larger)
    icon-maskable-192.png, icon-maskable-512.png  maskable icons: arms inside the 40% safe circle
    apple-touch-icon.png                          180 px, for iPhone and iPad home screens
    favicon-32.png, favicon-16.png                the arms alone on transparent, for browser tabs
Needs Pillow.
"""
import math, os
from PIL import Image, ImageDraw, ImageFilter, ImageChops, ImageEnhance
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'icons')
S = 1024
HOUSE, INNER, OUTER, GLOW = 'gbr4', (118, 26, 30), (28, 4, 8), (240, 190, 120)

def radial(inner, outer, cy=0.46, power=1.25):
    g = Image.new('RGB', (S, S)); px = g.load()
    for y in range(S):
        for x in range(S):
            d = min(1, math.hypot((x - S/2) / (S*0.72), (y - S*cy) / (S*0.72)))
            t = d ** power
            px[x, y] = tuple(int(inner[i] + (outer[i] - inner[i]) * t) for i in range(3))
    return g
def damask(col, alpha=22):
    """a faint engraved lattice of quatrefoils, like the game's damask"""
    lay = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    step = 96
    for j in range(-1, S // step + 2):
        for i in range(-1, S // step + 2):
            cx, cy = i * step + (step // 2 if j % 2 else 0), j * step * 0.87
            for k in range(4):
                a = math.radians(45 + 90 * k)
                ex, ey = cx + 17 * math.cos(a), cy + 17 * math.sin(a)
                d.ellipse((ex - 13, ey - 13, ex + 13, ey + 13), outline=col + (alpha,), width=3)
            d.ellipse((cx - 5, cy - 5, cx + 5, cy + 5), fill=col + (alpha + 8,))
            d.line((cx, cy - step*0.44, cx + step/2, cy), fill=col + (alpha // 2,), width=2)
            d.line((cx, cy + step*0.44, cx + step/2, cy), fill=col + (alpha // 2,), width=2)
    return lay
def grain(amount=10, seed=7):
    rnd = random.Random(seed)
    n = Image.effect_noise((S, S), 40).convert('L')
    return n
def fit_scale(crest, r_safe):
    a = crest.split()[3]; w, h = crest.size; px = a.load()
    cx, cy = w / 2, h / 2; m = 0
    for y in range(0, h, 2):
        for x in range(0, w, 2):
            if px[x, y] > 60: m = max(m, math.hypot(x - cx, y - cy))
    return r_safe / m

def arms():
    crest = Image.open(os.path.join(ROOT, 'assets', 'houses', HOUSE, 'crest-384.webp')).convert('RGBA')
    crest = crest.crop(crest.split()[3].getbbox())
    w, h = crest.size; side = max(w, h)
    sq = Image.new('RGBA', (side, side), (0, 0, 0, 0)); sq.paste(crest, ((side - w) // 2, (side - h) // 2))
    return sq

def icon(r_safe):
    """the full icon at 1024 px, with the arms' painted edge within r_safe of the centre"""
    crest = arms(); side = crest.size[0]
    k = fit_scale(crest, r_safe); size = int(side * k)
    big = crest.resize((size, size), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=2.2, percent=70, threshold=2))
    rgb = ImageEnhance.Contrast(big.convert('RGB')).enhance(1.06); rgb = ImageEnhance.Color(rgb).enhance(1.05)
    big = Image.merge('RGBA', (*rgb.split(), big.split()[3]))
    g = radial(INNER, OUTER).convert('RGBA')
    g = Image.alpha_composite(g, damask(tuple(min(255, c + 60) for c in INNER), 20))
    gl = Image.new('RGBA', (S, S), (0, 0, 0, 0)); ImageDraw.Draw(gl).ellipse((S/2 - 330, S*0.47 - 330, S/2 + 330, S*0.47 + 330), fill=GLOW + (120,))
    g = Image.alpha_composite(g, gl.filter(ImageFilter.GaussianBlur(110)))
    rays = Image.new('RGBA', (S, S), (0, 0, 0, 0)); rd = ImageDraw.Draw(rays)
    for a in range(0, 360, 6):
        a1, a2 = math.radians(a - 1.1), math.radians(a + 1.1)
        rd.polygon([(S/2, S/2), (S/2 + 760*math.cos(a1), S/2 + 760*math.sin(a1)), (S/2 + 760*math.cos(a2), S/2 + 760*math.sin(a2))], fill=GLOW + (10,))
    g = Image.alpha_composite(g, rays.filter(ImageFilter.GaussianBlur(2)))
    vg = Image.new('L', (S, S), 0); ImageDraw.Draw(vg).ellipse((-180, -180, S + 180, S + 180), fill=255)
    vg = ImageChops.invert(vg.filter(ImageFilter.GaussianBlur(160)))
    dark = Image.new('RGBA', (S, S), (0, 0, 0, 255)); dark.putalpha(vg.point(lambda v: int(v * 0.55)))
    g = Image.alpha_composite(g, dark)
    n = Image.effect_noise((S, S), 28).convert('L')
    g = Image.alpha_composite(g, Image.merge('RGBA', (n, n, n, Image.new('L', (S, S), 14))))
    ox, oy = (S - size) // 2, (S - size) // 2 + 6
    sh = Image.new('RGBA', (S, S), (0, 0, 0, 0)); sa = Image.new('RGBA', big.size, (0, 0, 0, 255)); sa.putalpha(big.split()[3].point(lambda v: int(v * 0.75)))
    sh.paste(sa, (ox, oy + 18), sa); g = Image.alpha_composite(g, sh.filter(ImageFilter.GaussianBlur(16)))
    g.paste(big, (ox, oy), big)
    return g.convert('RGB')

def save(im, name, s):
    im = im.resize((s, s), Image.LANCZOS)
    if s <= 64: im = im.filter(ImageFilter.UnsharpMask(radius=0.8, percent=60, threshold=1))
    im.save(os.path.join(OUT, name), optimize=True)

def main():
    os.makedirs(OUT, exist_ok=True)
    mask, full = icon(396), icon(440)
    save(mask, 'icon-maskable-512.png', 512); save(mask, 'icon-maskable-192.png', 192)
    save(full, 'icon-512.png', 512); save(full, 'icon-192.png', 192); save(full, 'apple-touch-icon.png', 180)
    a = arms()
    for s in (32, 16): save(a, 'favicon-%d.png' % s, s)
    print('icons written to', OUT)

main()
