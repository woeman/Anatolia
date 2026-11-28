#!/usr/bin/env python3
"""Bundle the enhanced build into one self-contained HTML file.

Usage: python3 tools/build-standalone.py   ->  dist/Anatolia-81-Soundtrack-Edition.html

Stylesheets, fonts, scripts, the soundtrack and every image the game references are inlined (fonts and images as
base64 data: URLs), so the single file works offline from anywhere, like the original did.
The multi-file build in the project folder remains the source of truth; this script only copies it.
"""
import base64, hashlib, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'dist', 'Anatolia-81-Soundtrack-Edition.html')
MIME = {'.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg'}

def read(p):
    with open(os.path.join(ROOT, p), encoding='utf-8') as f: return f.read()

def data_url(rel):
    p = os.path.normpath(os.path.join(ROOT, rel))
    with open(p, 'rb') as f: b = f.read()
    return 'data:%s;base64,%s' % (MIME[os.path.splitext(p)[1]], base64.b64encode(b).decode())

def inline_css(rel):
    css = read(rel); base = os.path.dirname(rel)
    return re.sub(r'url\((["\']?)([^)"\']+\.woff2)\1\)', lambda m: 'url(%s)' % data_url(os.path.join(base, m.group(2))), css)

# The multi-file build plays 128 kbps MP3s. Eight campaigns' soundtracks (56 pieces, about 2.5 hours) at that rate
# would make a ~200 MB page, so the single file carries each piece as 48 kbps stereo Opus in WebM instead, which
# sounds close to the MP3 for background music at about a third of the size. Conversions are cached in
# tools/.cache/ (not committed). Browsers: Chrome, Edge, Firefox, and Safari 15 or later.
MUSIC_KBPS = 48
CACHE = os.path.join(ROOT, 'tools', '.cache')

def music_url(rel):
    src = os.path.join(ROOT, rel)
    with open(src, 'rb') as f: h = hashlib.sha1(f.read()).hexdigest()[:12]
    os.makedirs(CACHE, exist_ok=True)
    out = os.path.join(CACHE, '%s-%s-%dk.webm' % (os.path.basename(rel)[:-4], h, MUSIC_KBPS))
    if not os.path.exists(out):
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', src, '-map_metadata', '-1', '-c:a', 'libopus', '-b:a', '%dk' % MUSIC_KBPS,
                        '-vbr', 'on', '-ac', '2', out + '.part.webm'], check=True)
        os.replace(out + '.part.webm', out)
    with open(out, 'rb') as f: return 'data:audio/webm;codecs=opus;base64,' + base64.b64encode(f.read()).decode()

def inline_assets(js):
    # every 'assets/....webp' path in the scripts (manifest src, srcset and portraits) becomes a data URL
    js = re.sub(r'assets/[\w./-]+\.webp', lambda m: data_url(m.group(0)), js)
    # the soundtrack: each music file is named once, in js/music.js, so each is embedded exactly once
    return re.sub(r'audio/music/[\w-]+\.mp3', lambda m: music_url(m.group(0)), js)

def main():
    html = read('index.html')
    html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', lambda m: '<style>\n%s\n</style>' % inline_css(m.group(1)), html)
    def script(m):
        js = inline_assets(read(m.group(1))).replace('</script', '<\\/script')
        return '<script>\n%s\n</script>' % js
    html = re.sub(r'<script src="([^"]+)"></script>', script, html)
    markup = re.sub(r'<script>.*?</script>', '', html, flags=re.S)
    left = re.findall(r'(?:src|href)="(?!data:|#|https?:)[^"]+"', markup) + re.findall(r'assets/[\w./-]+\.webp', html) + re.findall(r'audio/music/[\w-]+\.mp3', html)
    if left: sys.exit('unbundled references left: %s' % left[:5])
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w', encoding='utf-8') as f: f.write(html)
    print('wrote %s (%.1f MB)' % (os.path.relpath(OUT, ROOT), os.path.getsize(OUT) / 1e6))

if __name__ == '__main__': main()
