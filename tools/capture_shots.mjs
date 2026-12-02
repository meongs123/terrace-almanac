// capture_shots.mjs — real gameplay screenshots via Playwright (chromium-1255).
// Serves game/ on localhost, opens each ?shot=N&seed=7, waits for
// window.__shotReady (raised after one frozen, deterministic frame), and
// saves 1280x720 PNGs to screenshots/. Readability downscales are captured
// by re-opening the same shot at a 768x480 and a 300px-wide viewport —
// exactly what a small judge view sees — into /tmp (not part of the entry).
// Run: node tools/capture_shots.mjs  (serves itself, kills its own server)
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, statSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('/home/hatch/workspace/node_modules/playwright-core');

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..');
const SHOTS = [
  { n: 1, name: '01-cover-garden.png' },
  { n: 2, name: '02-seed-almanac.png' },
  { n: 3, name: '03-harvest-growth.png' },
  { n: 4, name: '04-victory-summary.png' },
];

const server = spawn(process.execPath, [join(repo, 'serve.ts'), '--port', '8080'], {
  cwd: repo, stdio: ['ignore', 'pipe', 'pipe'],
});
await new Promise((res, rej) => {
  server.stdout.on('data', (d) => { if (String(d).includes('8080')) res(); });
  server.stderr.on('data', (d) => process.stderr.write(d));
  setTimeout(() => rej(new Error('server did not start')), 15000);
});

const browser = await chromium.launch({
  executablePath: `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`,
  args: ['--no-sandbox', '--disable-gpu'],
});
let failed = false;
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('favicon')) errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  for (const shot of SHOTS) {
    await page.goto(`http://localhost:8080/?shot=${shot.n}&seed=7`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 15000 });
    await page.waitForTimeout(150);
    const out = join(repo, 'screenshots', shot.name);
    await page.screenshot({ path: out, type: 'png' });
    const bytes = statSync(out).size;
    const sha = createHash('sha256').update(readFileSync(out)).digest('hex');
    console.log(`${shot.name}: ${bytes} bytes (${(bytes / 1024).toFixed(1)} KiB) sha256=${sha.slice(0, 16)}… ${bytes <= 262144 ? 'OK' : 'OVER 256 KiB!'}`);
    if (bytes > 262144) failed = true;
    // readability captures at judge sizes (same shot, smaller viewport)
    const tmp = '/tmp/terrace-shots';
    mkdirSync(tmp, { recursive: true });
    for (const [w, h, tag] of [[768, 480, '768x480'], [300, 169, '300px']]) {
      await page.setViewportSize({ width: w, height: h });
      await page.waitForTimeout(120);
      await page.screenshot({ path: join(tmp, shot.name.replace('.png', `-${tag}.png`)), type: 'png' });
    }
    await page.setViewportSize({ width: 1280, height: 720 });
  }
  console.log(errors.length ? `CONSOLE ERRORS: ${errors.join(' | ')}` : 'no console errors');
  if (errors.length) failed = true;
} finally {
  await browser.close();
  server.kill();
}
console.log(failed ? 'CAPTURE: FAILED (see above)' : 'CAPTURE: ALL 4 SHOTS OK');
process.exit(failed ? 1 : 0);
