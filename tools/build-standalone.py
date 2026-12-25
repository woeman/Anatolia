#!/usr/bin/env python3
"""Bundle the enhanced build into one self-contained HTML file.

Usage: python3 tools/build-standalone.py   ->  dist/Vassalia.html

Stylesheets, fonts, scripts, the soundtrack and every image the game references are inlined (fonts and images as
base64 data: URLs), so the single file works offline from anywhere, like the original did.
The multi-file build in the project folder remains the source of truth; this script only copies it.
"""
import base64, gzip, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'dist', 'Vassalia.html')
MIME = {'.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.glb': 'model/gltf-binary', '.gz': 'application/gzip'}

def read(p):
    with open(os.path.join(ROOT, p), encoding='utf-8') as f: return f.read()

# The single file must stay under GitHub's 100 MB limit, so it carries lighter copies of the paintings: wide paintings
# at 1440 px instead of 1920, portrait cards at 640x480 (they show at most 150 px tall, in the council choices),
# avatars at 256, and painted coats of arms at 256 (the largest crest on screen is 84 px). The multi-file build keeps
# the full sizes.
SHRINK = [(r'-1920\.webp$', 1440, 70), (r'/card\.webp$', 640, 80), (r'/avatar\.webp$', 256, 80), (r'/full\.webp$', 600, 78), (r'/crest-384\.webp$', 256, 85)]

def shrink(p, b):
    for pat, w, q in SHRINK:
        if re.search(pat, p.replace(os.sep, '/')):
            from PIL import Image
            import io
            im = Image.open(io.BytesIO(b))
            if im.width <= w: return b
            im = im.resize((w, round(w * im.height / im.width)), Image.LANCZOS)
            out = io.BytesIO(); im.save(out, 'WEBP', quality=q, method=6)
            return out.getvalue() if out.tell() < len(b) else b
    return b

def data_url(rel):
    p = os.path.normpath(os.path.join(ROOT, rel))
    with open(p, 'rb') as f: b = f.read()
    if p.endswith('.webp'): b = shrink(p, b)
    # the landmark models are mostly repeated 16-bit vertex data, which gzip cuts by about 70%; js/models3d.js
    # unpacks them with DecompressionStream (the 3D tour guides already ship this way)
    if p.endswith('.glb'): b = gzip.compress(b, 9, mtime=0); p += '.gz'
    return 'data:%s;base64,%s' % (MIME[os.path.splitext(p)[1]], base64.b64encode(b).decode())

def inline_css(rel):
    css = read(rel); base = os.path.dirname(rel)
    return re.sub(r'url\((["\']?)([^)"\']+\.(?:woff2|webp))\1\)', lambda m: 'url(%s)' % data_url(os.path.join(base, m.group(2))), css)

def inline_assets(js):
    # the single file uses each image's main src only: a srcset would embed the same painting a second time
    js = re.sub(r'"srcset": "assets/[^"]*"', '"srcset": ""', js)
    # every 'assets/....webp' path in the scripts (manifest src, srcset and portraits) becomes a data URL
    js = re.sub(r'assets/[\w./-]+\.webp', lambda m: data_url(m.group(0)), js)
    # the sculpted landmark models, each named once in js/models3d.js (a missing one stays a path and falls back)
    js = re.sub(r'assets/models/[\w-]+\.glb', lambda m: data_url(m.group(0)) if os.path.exists(os.path.join(ROOT, m.group(0))) else '', js)
    # the 3D tour guides (gzipped, meshopt-compressed glTF), each named once in js/guide.js
    js = re.sub(r'assets/guides/[\w-]+\.glb\.gz', lambda m: data_url(m.group(0)), js)
    # the soundtrack: each music file is named once, in js/music.js, so each is embedded exactly once. Only the shared
    # tur-* pieces go in: the country pieces would take the file past GitHub's 100 MB limit, so their src is left
    # empty and those campaigns play the shared soundtrack (js/music.js skips a piece with no src)
    js = re.sub(r'audio/music/(?!tur-)[\w-]+\.mp3', '', js)
    return re.sub(r'audio/music/[\w-]+\.mp3', lambda m: data_url(m.group(0)), js)

def main():
    html = read('index.html')
    html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', lambda m: '<style>\n%s\n</style>' % inline_css(m.group(1)), html)
    # the tab icon and home-screen icon (made by tools/build-icons.py)
    html = re.sub(r'(<link rel="(?:icon|apple-touch-icon)"[^>]*? href=")(assets/icons/[\w.-]+\.png)(")', lambda m: m.group(1) + data_url(m.group(2)) + m.group(3), html)
    def script(m):
        js = inline_assets(read(m.group(1))).replace('</script', '<\\/script')
        return '<script>\n%s\n</script>' % js
    html = re.sub(r'<script src="([^"]+)"></script>', script, html)
    markup = re.sub(r'<script>.*?</script>', '', html, flags=re.S)
    left = re.findall(r'(?:src|href)="(?!data:|#|https?:)[^"]+"', markup) + re.findall(r'assets/[\w./-]+\.(?:webp|glb)(?!\.gz)', html) + re.findall(r'assets/guides/[\w-]+\.glb\.gz', html) + re.findall(r'audio/music/[\w-]+\.mp3', html)
    if left: sys.exit('unbundled references left: %s' % left[:5])
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w', encoding='utf-8') as f: f.write(html)
    print('wrote %s (%.1f MB)' % (os.path.relpath(OUT, ROOT), os.path.getsize(OUT) / 1e6))

if __name__ == '__main__': main()
