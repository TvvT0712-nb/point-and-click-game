// Full play-through test: real mouse clicks through the whole puzzle chain in
// headless Chromium, asserting the win state is reached. Also screenshots the
// title screen. Serves game/ over a local static server (same as shot.mjs).
import { chromium } from '/home/hatch/workspace/makefun/racing-tools/node_modules/playwright-core/index.mjs';
import { createServer } from 'node:http';
import { createReadStream, statSync, writeFileSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = resolve(join(here, '..', 'game'));
const outDir = resolve(join(here, '..', 'screenshots'));

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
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

const browser = await chromium.launch({
  executablePath: '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'load' });
await page.waitForTimeout(500);
// title preview goes beside the tools, NOT into screenshots/ (cap is 4)
await page.screenshot({ path: join(here, 'title-preview.jpg'), type: 'jpeg', quality: 82 });

const click = async (x, y) => { await page.mouse.click(x, y); await page.waitForTimeout(120); };
const state = () => page.evaluate(() => ({
  scene: window.__game.state.scene,
  inv: [...window.__game.state.inventory],
  flags: { ...window.__game.state.flags },
  won: window.__game.state.won,
  screen: window.__game.screen,
  log: [...window.__game.state.log],
}));

// title -> play (keyboard: Enter starts)
await page.keyboard.press('Enter');
await page.waitForTimeout(200);
let s = await state();
console.log('after Enter start:', s.screen, s.scene);
if (s.screen !== 'play') throw new Error('Enter did not start the game from title');
// keyboard: Tab focuses the first hotspot (mantel), Enter takes the matches
await page.keyboard.press('Tab');
await page.waitForTimeout(150);
await page.keyboard.press('Enter');
await page.waitForTimeout(150);
s = await state();
if (!s.inv.includes('matches')) throw new Error('keyboard Tab+Enter did not take matches');
console.log('keyboard OK: Tab+Enter took matches, focus ring works');

// cottage: oil, note, drawer, key, exit (matches already taken by keyboard)
await click(635, 168); // shelf -> oil
await click(765, 372); // note
await click(955, 435); // drawer
await click(955, 400); // brass key
s = await state();
console.log('cottage done:', s.inv.join(','));
if (!s.inv.includes('matches') || !s.inv.includes('oil') || !s.inv.includes('key')) throw new Error('cottage pickups failed: ' + s.inv.join(','));
await click(1180, 430); // exit to path
s = await state();
if (s.scene !== 'path') throw new Error('did not reach path, scene=' + s.scene);

// path: crank, cloth, key->gate, oil->door, enter
await click(390, 510); // crank
await click(885, 345); // cloth
await click(226, 660); // select key (slot 2)
await click(650, 320); // gate
s = await state();
if (!s.flags.gateUnlocked) throw new Error('gate did not unlock');
await click(140, 660); // select oil (slot 1)
await click(1195, 400); // door
s = await state();
if (!s.flags.doorOiled) throw new Error('door did not oil');
await click(1195, 400); // enter lighthouse
s = await state();
if (s.scene !== 'lighthouse') throw new Error('did not enter lighthouse, scene=' + s.scene);

// lamp room: oil->lamp, matches->lamp, combine, oiled cloth->lens, crank->lens
await click(140, 660); // select oil
await click(640, 350); // lamp
await click(54, 660); // select matches
await click(640, 350); // lamp
s = await state();
if (!s.flags.lampLit) throw new Error('lamp did not light');
await click(312, 660); // select cloth (slot 3)
await click(140, 660); // click oil -> combine
s = await state();
if (!s.inv.includes('oiledCloth')) throw new Error('combine failed: ' + s.inv.join(','));
await click(312, 660); // select oiled cloth
await click(640, 205); // lens
s = await state();
if (!s.flags.lensClean) throw new Error('lens did not clean');
await click(226, 660); // select crank (slot 2)
await click(640, 205); // lens -> beam -> win
await page.waitForTimeout(400);
s = await state();
console.log('final:', JSON.stringify({ won: s.won, screen: s.screen, clicks: s.flags, inv: s.inv }));
console.log('last log:', s.log[s.log.length - 1]);
if (!s.won || s.screen !== 'win') throw new Error('WIN STATE NOT REACHED');

console.log('PLAY-THROUGH PASSED: full chain solvable by real clicks, win screen shown');
console.log('page errors:', errors.length ? errors : 'none');
await browser.close();
server.close();
