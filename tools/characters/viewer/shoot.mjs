// Takes check screenshots of a GLB in headless Chromium.
// Usage: node shoot.mjs <model.glb> <out-prefix> [--bg #C40042] [--plan plan.json]
// Without a plan it writes a turnaround sheet and one frame strip per clip.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : fallback; };
const background = flag('--bg', '#FAF1E0');
const planFile = flag('--plan', null);
const threeDir = flag('--three', path.dirname(require.resolve('three')).replace(/build$/, ''));
const [modelPath, outPrefix] = args;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };

const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  let file;
  if (url === '/model.glb') file = path.resolve(modelPath);
  else if (url.startsWith('/three/')) file = path.join(threeDir, url.slice(7));
  else file = path.join(here, url === '/' ? 'index.html' : url);
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
});
await new Promise((r) => server.listen(0, r));
const port = server.address().port;

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(`http://localhost:${port}/`);
await page.waitForFunction(() => window.viewerReady);
const info = await page.evaluate(() => window.viewer.load('/model.glb'));
console.log(JSON.stringify(info, null, 1));

async function shot(name, cells, columns, size = [1600, 900]) {
  await page.setViewportSize({ width: size[0], height: size[1] });
  await page.evaluate(([w, h]) => window.viewer.renderer.setSize(w, h), size);
  await page.evaluate(([c, n, bg]) => window.viewer.sheet(c, n, bg), [cells, columns, background]);
  const file = `${outPrefix}-${name}.jpg`;
  await page.screenshot({ path: file, type: 'jpeg', quality: 88 });
  console.log('wrote', file);
}

if (planFile) {
  for (const item of JSON.parse(fs.readFileSync(planFile, 'utf8'))) await shot(item.name, item.cells, item.columns, item.size);
} else {
  await shot('turnaround', [{ az: 0 }, { az: 90 }, { az: 180 }, { az: 35, el: 12 }], 4, [1600, 620]);
  for (const clip of info.clips) {
    const cells = Array.from({ length: 8 }, (_, i) => ({ az: 30, el: 8, zoom: 0.78, anim: clip.name, t: (clip.duration * i) / 8 }));
    await shot(`clip-${clip.name}`, cells, 8, [1600, 380]);
  }
}
if (errors.length) console.log('PAGE ERRORS', errors);
await browser.close();
server.close();
