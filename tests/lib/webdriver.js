// Minimal W3C WebDriver client, used by tests/webkit-layout.js to drive WebKitGTK (MiniBrowser) without Playwright.
const BASE = 'http://127.0.0.1:' + (process.env.WDPORT || 4444);
async function cmd(method, p, body) { const r = await fetch(BASE + p, { method, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); const j = await r.json(); if (j.value && j.value.error) throw Error(j.value.error + ': ' + j.value.message); return j.value; }
async function session(w, h) {
  const v = await cmd('POST', '/session', { capabilities: { alwaysMatch: { 'webkitgtk:browserOptions': { binary: '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation'] } } } });
  const id = v.sessionId, s = '/session/' + id;
  const W = {
    id, async exec(src, ...args) { return cmd('POST', s + '/execute/sync', { script: src, args }); },
    async ev(fn, arg) { return W.exec(`return (${fn.toString()})(arguments[0])`, arg); },
    async go(u) { return cmd('POST', s + '/url', { url: u }); },
    async size(w, h) { await cmd('POST', s + '/window/rect', { width: w, height: h }); const r = await W.exec('return [innerWidth, innerHeight]'); await cmd('POST', s + '/window/rect', { width: w + (w - r[0]), height: h + (h - r[1]) }); return W.exec('return [innerWidth, innerHeight]'); },
    async click(css) { const e = await cmd('POST', s + '/element', { using: 'css selector', value: css }); return cmd('POST', s + '/element/' + Object.values(e)[0] + '/click', {}); },
    async key(k) { return cmd('POST', s + '/actions', { actions: [{ type: 'key', id: 'kb', actions: [{ type: 'keyDown', value: k }, { type: 'keyUp', value: k }] }] }); },
    async shot(file) { const b64 = await cmd('GET', s + '/screenshot'); require('fs').writeFileSync(file, Buffer.from(b64, 'base64')); },
    async wait(fn, ms = 120000) { const t = Date.now(); while (Date.now() - t < ms) { if (await W.ev(fn)) return true; await new Promise(r => setTimeout(r, 250)); } throw Error('wait timeout ' + fn); },
    sleep: ms => new Promise(r => setTimeout(r, ms)),
    async quit() { return cmd('DELETE', s); },
  };
  if (w) await W.size(w, h); return W;
}
module.exports = { session, cmd };
