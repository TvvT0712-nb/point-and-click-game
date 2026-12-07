// Measure rendered contrast: sample canvas pixels in strips just above/below
// each text line (inside its backing pill / panel, clear of glyphs) and
// compute the WORST-CASE WCAG ratio against the known text fill color.
// Usage: node tools/measure.mjs
import { chromium } from '/home/hatch/workspace/makefun/racing-tools/node_modules/playwright-core/index.mjs';
import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = resolve(join(here, '..', 'game'));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  let pathname = url.pathname;
  if (pathname.endsWith('/')) pathname += 'index.html';
  const file = resolve(join(root, normalize(decodeURIComponent(pathname))));
  if (file !== root && !file.startsWith(root + sep)) { res.writeHead(403).end(); return; }
  try {
    const size = statSync(file).size;
    res.writeHead(200, { 'content-type': MIME[extname(file).toLowerCase()] ?? 'application/octet-stream', 'content-length': size, 'cache-control': 'no-store' });
    createReadStream(file).pipe(res);
  } catch { res.writeHead(404).end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

function lum(r, g, b) {
  const f = (c) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function ratio(fg, bg) {
  const l1 = lum(...fg), l2 = lum(...bg);
  const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
}
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

const browser = await chromium.launch({
  executablePath: '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

// [shot, label, textHex, need, strip: [x0,x1,y]...] — strips run just above/below glyphs
const checks = [
  ['path', 'ship label (cream 13px bold) on pill', '#f5f3ee', 4.5, [[300, 500, 334], [300, 500, 354]]],
  ['path', 'gate label (gold 16px bold) on pill', '#f2c94c', 4.5, [[550, 740, 143], [550, 740, 163]]],
  ['path', 'door label (cream 15px bold) on sky', '#f5f3ee', 4.5, [[1100, 1260, 224], [1100, 1260, 246]]],
  ['cover', 'objective (cream 15px) on top panel', '#f5f3ee', 4.5, [[480, 880, 18], [480, 880, 58]]],
  ['cover', 'log latest (cream 13px) on bottom panel', '#f5f3ee', 4.5, [[540, 1080, 622], [540, 1080, 694]]],
  ['cover', 'log older (muted 13px) on bottom panel', '#b8ab93', 4.5, [[540, 1080, 622], [540, 1080, 694]]],
  ['cover', 'tooltip (cream 14px bold) on pill', '#f5f3ee', 4.5, [[654, 880, 225], [654, 880, 247]]],
  ['cover', 'scene name (muted 13px) on top panel', '#b8ab93', 4.5, [[1180, 1260, 18], [1180, 1260, 56]]],
  ['win', 'win title (gold 58px bold) on overlay+room', '#f2c94c', 3.0, [[340, 940, 200], [340, 940, 272]]],
  ['win', 'win line (cream 19px) on overlay+room', '#f5f3ee', 4.5, [[300, 980, 286], [300, 980, 320]]],
  ['win', 'win stats (gold 17px) on overlay+room', '#c9b896', 4.5, [[480, 800, 332], [480, 800, 356]]],
];
for (const shot of [...new Set(checks.map((c) => c[0]))]) {
  await page.goto(`http://127.0.0.1:${port}/?shot=${shot}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__shotReady === true, { timeout: 15000 });
  const shotChecks = checks.filter((c) => c[0] === shot);
  const samples = await page.evaluate((strips) => {
    const c = document.getElementById('game');
    const ctx = c.getContext('2d');
    return strips.map(([x0, x1, y]) => {
      const out = [];
      for (let x = x0; x <= x1; x += 10) {
        const d = ctx.getImageData(x, y, 2, 2).data;
        let r = 0, g = 0, b = 0;
        for (let i = 0; i < 4; i += 1) { r += d[i * 4]; g += d[i * 4 + 1]; b += d[i * 4 + 2]; }
        out.push([Math.round(r / 4), Math.round(g / 4), Math.round(b / 4)]);
      }
      return out;
    });
  }, shotChecks.flatMap((c) => c[4]));
  let si = 0;
  for (const [, label, textHex, need, strips] of shotChecks) {
    const fg = hex(textHex);
    let worst = Infinity, worstBg = null;
    for (let s = 0; s < strips.length; s += 1) {
      for (const bg of samples[si + s]) {
        const r = ratio(fg, bg);
        if (r < worst) { worst = r; worstBg = bg; }
      }
    }
    si += strips.length;
    console.log(`${shot} | ${label} | worst bg rgb(${worstBg.join(',')}) | ratio ${worst.toFixed(2)}:1 | need ${need} | ${worst >= need ? 'PASS' : 'FAIL'}`);
  }
}
await browser.close();
server.close();
