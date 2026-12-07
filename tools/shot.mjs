// Screenshot the game with headless Chromium (playwright-core, cached browser).
// Serves game/ over a local static server, loads each ?shot=, waits for
// window.__shotReady, saves a JPEG and prints its byte size (cap: 256 KiB).
import { chromium } from '/home/hatch/workspace/makefun/racing-tools/node_modules/playwright-core/index.mjs';
import { createServer } from 'node:http';
import { createReadStream, statSync, writeFileSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = resolve(join(here, '..', 'game'));
const outDir = resolve(join(here, '..', 'screenshots'));

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
};

const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  let pathname = url.pathname;
  if (pathname.endsWith('/')) pathname += 'index.html';
  let decoded;
  try { decoded = decodeURIComponent(pathname); } catch { res.writeHead(400).end(); return; }
  const file = resolve(join(root, normalize(decoded)));
  if (file !== root && !file.startsWith(root + sep)) { res.writeHead(403).end(); return; }
  try {
    const size = statSync(file).size;
    res.writeHead(200, { 'content-type': MIME[extname(file).toLowerCase()] ?? 'application/octet-stream', 'content-length': size, 'cache-control': 'no-store' });
    createReadStream(file).pipe(res);
  } catch { res.writeHead(404).end(); }
});

await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const shots = [
  { name: '1-cover.jpg', query: '?shot=cover' },
  { name: '2-pickup.jpg', query: '?shot=pickup' },
  { name: '3-path.jpg', query: '?shot=path' },
  { name: '4-win.jpg', query: '?shot=win' },
];

const browser = await chromium.launch({
  executablePath: '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.error('PAGE ERROR:', e.message));
page.on('console', (m) => { if (m.type() === 'error') console.error('CONSOLE ERROR:', m.text()); });

for (const shot of shots) {
  await page.goto(`http://127.0.0.1:${port}/${shot.query}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__shotReady === true, { timeout: 15000 });
  const buf = await page.screenshot({ type: 'jpeg', quality: 82 });
  const path = join(outDir, shot.name);
  writeFileSync(path, buf);
  const bytes = statSync(path).size;
  console.log(`${shot.name}: ${bytes} bytes ${bytes <= 262144 ? 'OK' : 'OVER 256KiB CAP'}`);
}
await browser.close();
server.close();
console.log('done');
