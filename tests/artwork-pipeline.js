// Tests the artwork pipeline on a scratch copy of the project: drop-in files, campaign variants, typo detection,
// and the rule that a character only ever gets their own portrait.  Usage: node tests/artwork-pipeline.js
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm'), { execFileSync } = require('child_process');
const SRC = path.resolve(__dirname, '..'), T = fs.mkdtempSync(path.join(os.tmpdir(), 'a81art-'));
const cp = (a, b) => { fs.mkdirSync(path.dirname(b), { recursive: true }); fs.copyFileSync(a, b); };
for (const d of ['js', 'tools', 'assets']) fs.cpSync(path.join(SRC, d), path.join(T, d), { recursive: true });
const img = path.join(T, 'assets/characters/epictetus/avatar.webp');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const scan = (...a) => { try { return { out: execFileSync('node', [path.join(T, 'tools/scan-artwork.js'), ...a], { encoding: 'utf8' }), code: 0 }; } catch (e) { return { out: e.stdout, code: e.status }; } };
// the test subjects start without art in the scratch copy, whatever has been installed in the real project
for (const id of ['karl-marx', 'john-maynard-keynes', 'sun-tzu']) fs.rmSync(path.join(T, 'assets/characters', id), { recursive: true, force: true });
const count = out => { const m = /character\s+final (\d+), concept (\d+), fallback (\d+)/.exec(out); return m ? m.slice(1).map(Number) : []; };
const base = count(scan().out);
cp(img, path.join(T, 'assets/characters/karl-marx/avatar.webp'));
cp(img, path.join(T, 'assets/characters/adam-smith/irq/card.webp'));
cp(img, path.join(T, 'assets/characters/adam-smyth/avatar.webp'));
cp(img, path.join(T, 'assets/characters/sun-tzu/portrait.webp'));
let r = scan('--check');
ok(r.code === 1 && /adam-smyth.*not a character id/.test(r.out), 'a misspelt character folder is an error, not matched to anyone');
ok(/sun-tzu\/portrait\.webp: not a known slot/.test(r.out), 'an unknown image name is an error');
fs.rmSync(path.join(T, 'assets/characters/adam-smyth'), { recursive: true }); fs.rmSync(path.join(T, 'assets/characters/sun-tzu'), { recursive: true });
r = scan(); ok(r.code === 0 && count(r.out).join() === [base[0] + 1, base[1], base[2] - 1].join(), 'a dropped-in portrait is counted as final, the rest stay fallback');
const c = { console, esc: s => s }; vm.createContext(c);
vm.runInContext(fs.readFileSync(path.join(T, 'js/maps.js'), 'utf8').replace(/^const MAPS/m, 'var MAPS') + '\n' + fs.readFileSync(path.join(T, 'js/roster.js'), 'utf8') + '\n' + fs.readFileSync(path.join(T, 'js/engine.js'), 'utf8').split('// ---------- online')[0], c);
vm.runInContext(['artwork-spec', 'artwork-registry', 'artwork'].map(f => fs.readFileSync(path.join(T, `js/${f}.js`), 'utf8')).join('\n') + ';this.X = { portraitFor, artFor, slug, council, MAPS };', c);
const { portraitFor } = c.X;
ok(portraitFor('Adam Smith', 'card', 'irq').src.endsWith('adam-smith/irq/card.webp'), 'campaign variant is used in its campaign');
ok(portraitFor('Adam Smith', 'card', 'gbr').src.endsWith('adam-smith/card.webp'), 'other campaigns get the main portrait (no Turkey-only restriction)');
ok(portraitFor('Karl Marx', 'card', 'gbr').src.endsWith('karl-marx/avatar.webp'), 'a missing card falls back to the same person\'s avatar');
ok(portraitFor('John Maynard Keynes', 'avatar', 'gbr') === null, 'a person without art gets no picture (so the drawn emblem shows)');
// every roster entry resolves only to its own folder
let wrong = 0; for (const m of Object.keys(c.X.MAPS)) { const C = c.X.council(m); for (const x of [...C.treas, ...C.marsh, ...C.ch]) for (const sh of ['avatar', 'card', 'full']) { const a = portraitFor(x.name, sh, m); if (a && !a.src.includes(`/characters/${c.X.slug(x.name)}/`)) wrong++; } }
ok(wrong === 0, 'all 224 roster entries resolve only to their own portrait folder');
fs.rmSync(T, { recursive: true });
console.log(fails ? `${fails} failed` : 'all passed'); process.exit(fails ? 1 : 0);
