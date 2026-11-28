#!/usr/bin/env python3
"""Import a campaign's Suno downloads into the game.

Usage: python3 tools/import-music.py <folder of downloaded mp3s> [--originals <folder>]

Each file in audio/campaign-music.json is found in the folder by its Suno title (as suno.com names the
download, e.g. "Gardens of Babylon.mp3"; a copy suffix like " (1)" is ignored). Pieces that share a title
(Temple Garden Rain) are both peace pieces in the same rotation, so either file fits either slot.

For each piece it:
  * copies the untouched download to --originals (default audio/originals/) as <key>.mp3,
  * writes audio/music/<key>.mp3: 128 kbps stereo MP3, 44.1 kHz, with a 2.5 s fade at the end so a piece
    that stops mid-phrase ends gently,
  * measures loudness (EBU R128) and writes the gain that brings it to about -17 LUFS, the level the Turkey
    set was matched to, into that piece's MUSIC_TRACKS entry in js/music.js.
Pieces not in the folder are reported and left as they were, so a set can be imported in several batches.
"""
import json, os, re, shutil, subprocess, sys, unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TARGET = -17.0

def norm(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    s = re.sub(r'\s*\(\d+\)$', '', s)          # "Title (1)"
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()

def duration(p):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p]).strip())

def lufs(p):
    out = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', p, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', out)[-1])

def main():
    args = sys.argv[1:]
    if not args: sys.exit(__doc__)
    src = args[0]
    orig = args[args.index('--originals') + 1] if '--originals' in args else os.path.join(ROOT, 'audio', 'originals')
    os.makedirs(orig, exist_ok=True)
    pieces = json.load(open(os.path.join(ROOT, 'audio', 'campaign-music.json')))['tracks']
    files = {}
    for dp, _, fs in os.walk(src):
        for f in sorted(fs):
            if f.lower().endswith('.mp3') and not f.startswith('._'): files.setdefault(norm(f[:-4]), []).append(os.path.join(dp, f))
    missing, lines = [], []
    for t in pieces:
        cands = files.get(norm(t['title'])) or []
        if not cands: missing.append(t['key']); continue
        f = cands.pop(0)
        shutil.copyfile(f, os.path.join(orig, t['key'] + '.mp3'))
        out = os.path.join(ROOT, 'audio', 'music', t['key'] + '.mp3')
        d = duration(f)
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', f, '-map_metadata', '-1', '-af', 'afade=t=out:st=%.2f:d=2.5' % max(0, d - 2.5),
                        '-ac', '2', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '128k', out], check=True)
        g = max(-8.0, min(3.0, round(TARGET - lufs(out), 1)))
        t['gain'] = g; t['duration'] = round(d, 1)
        lines.append("  '%s': { title: %s, src: 'audio/music/%s.mp3', gain: %s }," % (t['key'], json.dumps(t['title']), t['key'], g))
        print('%-14s %-34s %6.1fs gain %+.1f dB' % (t['key'], t['title'], d, g))
    # write the measured gains straight into js/music.js
    mj = os.path.join(ROOT, 'js', 'music.js'); js = open(mj).read()
    for t in pieces:
        if 'gain' in t: js = re.sub(r"('%s': \{[^}]*gain: )-?[\d.]+" % re.escape(t['key']), lambda m: m.group(1) + str(t['gain']), js)
    open(mj, 'w').write(js)
    if missing: print('\nnot found in %s (left as they were): %s' % (src, ', '.join(missing)))
    json.dump({'note': 'Campaign soundtracks generated in Suno; see docs/audio/CAMPAIGN-SOUNDTRACKS.md', 'tracks': pieces},
              open(os.path.join(ROOT, 'audio', 'campaign-music.json'), 'w'), indent=1, ensure_ascii=False)
    print('\nUpdated %d gains in js/music.js' % len(lines))

if __name__ == '__main__': main()
