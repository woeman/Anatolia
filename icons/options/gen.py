"""Draws the three Vassalia app icon options as 1024 px SVGs (full-bleed, key art inside the maskable safe circle).
Usage: python3 icons/options/gen.py icons/options   (needs fonttools and brotli to read the Cinzel V)"""
import math, sys, os
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
OUT = sys.argv[1]
_f = TTFont(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'fonts', 'cinzel-latin-700-normal.woff2'))
_gs = _f.getGlyphSet(); _p = SVGPathPen(_gs); _gs[_f.getBestCmap()[ord('V')]].draw(_p)
V = _p.getCommands()

def vglyph(cx, cy, h, fill, extra=''):
    s = h / 720.0
    tx, ty = cx - 364 * s, cy + 340 * s
    return f'<path d="{V}" transform="translate({tx:.2f} {ty:.2f}) scale({s:.4f} {-s:.4f})" fill="{fill}" {extra}/>'

GOLD_DEFS = '''
<linearGradient id="gold" x1="0" y1="0" x2="0.35" y2="1">
 <stop offset="0" stop-color="#fbe9b0"/><stop offset=".28" stop-color="#e6c983"/><stop offset=".55" stop-color="#c9a65b"/>
 <stop offset=".78" stop-color="#8a6d33"/><stop offset="1" stop-color="#c9a65b"/></linearGradient>
<linearGradient id="goldH" x1="0" y1="0" x2="1" y2="1">
 <stop offset="0" stop-color="#fff2c4"/><stop offset=".4" stop-color="#e6c983"/><stop offset=".7" stop-color="#b38f45"/><stop offset="1" stop-color="#e2c27a"/></linearGradient>
'''

def crown(cx, top, w, gem='#9a2a26', gem2='#2f6f8f'):
    s = w / 200.0
    t = f'translate({cx - 100*s:.2f} {top:.2f}) scale({s:.4f})'
    return f'''<g transform="{t}">
 <path d="M18 128 L6 34 L58 82 L100 8 L142 82 L194 34 L182 128 Z" fill="url(#goldH)" stroke="#2b1a07" stroke-width="7" stroke-linejoin="round"/>
 <rect x="14" y="122" width="172" height="40" rx="6" fill="url(#gold)" stroke="#2b1a07" stroke-width="7"/>
 <circle cx="6" cy="34" r="13" fill="url(#goldH)" stroke="#2b1a07" stroke-width="6"/>
 <circle cx="100" cy="8" r="15" fill="url(#goldH)" stroke="#2b1a07" stroke-width="6"/>
 <circle cx="194" cy="34" r="13" fill="url(#goldH)" stroke="#2b1a07" stroke-width="6"/>
 <circle cx="100" cy="142" r="12" fill="{gem}" stroke="#2b1a07" stroke-width="4"/>
 <circle cx="56" cy="142" r="9" fill="{gem2}" stroke="#2b1a07" stroke-width="4"/>
 <circle cx="144" cy="142" r="9" fill="{gem2}" stroke="#2b1a07" stroke-width="4"/>
 <path d="M100 40 L112 88 L100 104 L88 88 Z" fill="{gem}" stroke="#2b1a07" stroke-width="4" stroke-linejoin="round"/>
</g>'''

def fit(k):
    return f'<g transform="translate(512 512) scale({k}) translate(-512 -512)">'

def svg(body, defs=''):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024"><defs>{GOLD_DEFS}{defs}</defs>{body}</svg>\n'

# ---------- 1: The Crest ----------
SH = 'M300 268 H724 V480 C724 640 628 742 512 806 C396 742 300 640 300 480 Z'
def inset_shield(k):
    # shrink the shield about its centre (512, 530)
    return f'translate(512 530) scale({k}) translate(-512 -530)'
d1 = '''
<radialGradient id="bg1" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#1d5a46"/><stop offset=".5" stop-color="#0f3b2e"/><stop offset="1" stop-color="#04140f"/></radialGradient>
<linearGradient id="field1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b0322b"/><stop offset=".6" stop-color="#7a1f1f"/><stop offset="1" stop-color="#4a0f0f"/></linearGradient>
<linearGradient id="sheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></linearGradient>
<radialGradient id="halo1" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#e6c983" stop-opacity=".28"/><stop offset="1" stop-color="#e6c983" stop-opacity="0"/></radialGradient>
'''
rays = ''.join(f'<path d="M512 512 L{512+470*math.cos(math.radians(a-3)):.1f} {512+470*math.sin(math.radians(a-3)):.1f} L{512+470*math.cos(math.radians(a+3)):.1f} {512+470*math.sin(math.radians(a+3)):.1f} Z" fill="#e6c983" opacity=".05"/>' for a in range(0, 360, 15))
b1 = f'''<rect width="1024" height="1024" fill="url(#bg1)"/>{rays}
<circle cx="512" cy="520" r="400" fill="url(#halo1)"/>
{fit(0.9)}<path d="{SH}" fill="#000" opacity=".45" transform="translate(0 22)"/>
<path d="{SH}" fill="#2b1a07" stroke="#2b1a07" stroke-width="30" stroke-linejoin="round"/>
<path d="{SH}" fill="url(#gold)"/>
<path d="{SH}" transform="{inset_shield(0.96)}" fill="none" stroke="#fff3c4" stroke-width="5" stroke-dasharray="1 15" stroke-linecap="round"/>
<path d="{SH}" transform="{inset_shield(0.9)}" fill="url(#field1)" stroke="#2b1a07" stroke-width="7"/>
<path d="{SH}" transform="{inset_shield(0.84)}" fill="none" stroke="url(#gold)" stroke-width="6"/>
{vglyph(512, 525, 300, '#2b1a07', 'transform-origin="0 0" opacity=".55"').replace('translate(', 'translate(', 1)}
{vglyph(512, 518, 300, 'url(#goldH)', 'stroke="#2b1a07" stroke-width="10" paint-order="stroke"')}
<path d="{SH}" transform="{inset_shield(0.9)}" fill="url(#sheen)"/>
{crown(512, 128, 250)}</g>
'''
open(f'{OUT}/icon-1-crest.svg', 'w').write(svg(b1, d1))

# ---------- 2: The Provinces ----------
def hexpath(cx, cy, R):
    pts = [(cx + R*math.cos(math.radians(60*i-90)), cy + R*math.sin(math.radians(60*i-90))) for i in range(6)]
    return 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + ' Z'
d2 = '''
<radialGradient id="sea" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#2f5f86"/><stop offset=".55" stop-color="#1b3a57"/><stop offset="1" stop-color="#0a1726"/></radialGradient>
<radialGradient id="tileLight" cx=".35" cy=".25" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></radialGradient>
<linearGradient id="parch" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf0d4"/><stop offset="1" stop-color="#e2cb98"/></linearGradient>
<pattern id="waves" width="64" height="32" patternUnits="userSpaceOnUse"><path d="M0 24 Q16 14 32 24 T64 24" fill="none" stroke="#9fc3e8" stroke-opacity=".10" stroke-width="3"/></pattern>
'''
R = 128; D = math.sqrt(3)*R; cx, cy = 512, 530
cols = ['#1f6b50', '#9a2a26', '#c48a2c', '#2f5f8f', '#5b3d6e', '#6f7d2c']
cells = [(cx + D*math.cos(math.radians(60*i)), cy + D*math.sin(math.radians(60*i))) for i in range(6)]
b2 = f'<rect width="1024" height="1024" fill="url(#sea)"/><rect width="1024" height="1024" fill="url(#waves)"/>'
# draw back-to-front by y so tile edges overlap like a board
order = sorted(list(enumerate(cells)), key=lambda t: t[1][1])
def tile(x, y, fill, r=R-6):
    p = hexpath(x, y, r)
    return (f'<path d="{hexpath(x, y+22, r)}" fill="#000" opacity=".45"/>'
            f'<path d="{hexpath(x, y+16, r)}" fill="#2b1a07" stroke="#2b1a07" stroke-width="10" stroke-linejoin="round"/>'
            f'<path d="{p}" fill="{fill}" stroke="#2b1a07" stroke-width="10" stroke-linejoin="round"/>'
            f'<path d="{p}" fill="url(#tileLight)"/>'
            f'<path d="{hexpath(x, y, r-12)}" fill="none" stroke="url(#gold)" stroke-width="7" stroke-linejoin="round"/>')
upper = [t for t in order if t[1][1] <= cy]; lower = [t for t in order if t[1][1] > cy]
for i, (x, y) in upper: b2 += tile(x, y, cols[i])
b2 += tile(cx, cy, 'url(#parch)')
for i, (x, y) in lower: b2 += tile(x, y, cols[i])
b2 += crown(cx, cy - 100, 214)
b2 = b2.replace('<rect width="1024" height="1024" fill="url(#waves)"/>', '<rect width="1024" height="1024" fill="url(#waves)"/>' + fit(0.88), 1) + '</g>'
open(f'{OUT}/icon-2-provinces.svg', 'w').write(svg(b2, d2))

# ---------- 3: The Seal ----------
d3 = '''
<radialGradient id="vellum" cx=".5" cy=".45" r=".72"><stop offset="0" stop-color="#fbf1d8"/><stop offset=".65" stop-color="#ecd9ae"/><stop offset="1" stop-color="#c9ab72"/></radialGradient>
<radialGradient id="wax" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#c2382e"/><stop offset=".55" stop-color="#8e2422"/><stop offset="1" stop-color="#4f1012"/></radialGradient>
<radialGradient id="waxIn" cx=".6" cy=".65" r=".7"><stop offset="0" stop-color="#8e2422"/><stop offset="1" stop-color="#5e1416"/></radialGradient>
<linearGradient id="ribbon" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0a2a21"/><stop offset=".5" stop-color="#1d5a46"/><stop offset="1" stop-color="#0a2a21"/></linearGradient>
'''
def blob(cx, cy, r, n=22, amp=0.045, seed=3):
    import random; rnd = random.Random(seed)
    pts = []
    for i in range(n):
        a = 2*math.pi*i/n; rr = r*(1 + amp*(rnd.random()*2-1) + (0.05 if i % 5 == 0 else 0))
        pts.append((cx + rr*math.cos(a), cy + rr*math.sin(a)))
    # smooth closed curve through points (Catmull-Rom to Bezier)
    d = f'M{pts[0][0]:.1f} {pts[0][1]:.1f}'
    for i in range(n):
        p0, p1, p2, p3 = pts[i-1], pts[i], pts[(i+1) % n], pts[(i+2) % n]
        c1 = (p1[0]+(p2[0]-p0[0])/6, p1[1]+(p2[1]-p0[1])/6); c2 = (p2[0]-(p3[0]-p1[0])/6, p2[1]-(p3[1]-p1[1])/6)
        d += f' C{c1[0]:.1f} {c1[1]:.1f} {c2[0]:.1f} {c2[1]:.1f} {p2[0]:.1f} {p2[1]:.1f}'
    return d + ' Z'
def star(cx, cy, ro, ri, n=8, rot=-90):
    pts = []
    for i in range(2*n):
        r = ro if i % 2 == 0 else ri; a = math.radians(rot + 180*i/n)
        pts.append(f'{cx + r*math.cos(a):.1f} {cy + r*math.sin(a):.1f}')
    return 'M' + ' L'.join(pts) + ' Z'
scx, scy = 512, 478
b3 = f'''<rect width="1024" height="1024" fill="url(#vellum)"/>{fit(0.9)}
<g opacity=".9">
 <path d="M444 650 L392 842 L434 820 L462 860 L506 668 Z" fill="url(#ribbon)" stroke="#04140f" stroke-width="6" stroke-linejoin="round"/>
 <path d="M580 650 L632 842 L590 820 L562 860 L518 668 Z" fill="url(#ribbon)" stroke="#04140f" stroke-width="6" stroke-linejoin="round"/>
</g>
<path d="{blob(scx, scy+18, 318)}" fill="#3a1408" opacity=".35"/>
<path d="{blob(scx, scy, 318)}" fill="url(#wax)" stroke="#3d0c0d" stroke-width="6"/>
<circle cx="{scx}" cy="{scy}" r="246" fill="url(#waxIn)" stroke="#3d0c0d" stroke-width="8"/>
<circle cx="{scx}" cy="{scy}" r="246" fill="none" stroke="#e05a46" stroke-opacity=".35" stroke-width="4" transform="translate(-3 -4)"/>
<circle cx="{scx}" cy="{scy}" r="222" fill="none" stroke="url(#gold)" stroke-width="9" stroke-dasharray="2 20" stroke-linecap="round"/>
<path d="{star(scx, scy+8, 200, 96)}" fill="#2b1a07" opacity=".5"/>
<path d="{star(scx, scy, 200, 96)}" fill="url(#goldH)" stroke="#2b1a07" stroke-width="9" stroke-linejoin="round"/>
<path d="{star(scx, scy, 200, 96, rot=-90+22.5).replace('M','M')}" fill="none"/>
<circle cx="{scx}" cy="{scy}" r="92" fill="#0f3b2e" stroke="#2b1a07" stroke-width="9"/>
<circle cx="{scx}" cy="{scy}" r="78" fill="none" stroke="url(#gold)" stroke-width="5"/>
{vglyph(scx, scy+4, 98, 'url(#goldH)', 'stroke="#2b1a07" stroke-width="12" paint-order="stroke"')}
<ellipse cx="{scx-120}" cy="{scy-170}" rx="70" ry="26" fill="#fff" opacity=".13" transform="rotate(-30 {scx-120} {scy-170})"/></g>
'''
open(f'{OUT}/icon-3-seal.svg', 'w').write(svg(b3, d3))
print('ok')
