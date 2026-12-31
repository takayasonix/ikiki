// Renders the Chrome Web Store images from assets/store/src with headless Chrome.
// Usage: npm run store-images   (set CHROME_PATH to use another Chrome binary)
import http from 'node:http';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { tmpdir } from 'node:os';
import { dirname, extname, join, normalize, relative } from 'node:path';

// Async on purpose: Chrome loads the pages from the server in this process.
const run = promisify(execFile);
const root = new URL('..', import.meta.url).pathname;
const chrome = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png' };
const images = [
  ['screenshot-1280x800.png', 'shot.html', 1280, 800],
  ['small-promo-440x280.png', 'promo.html?size=small', 440, 280],
  ['marquee-promo-1400x560.png', 'promo.html?size=marquee', 1400, 560],
  ['en/screenshot-1280x800.png', 'shot.html?lang=en', 1280, 800],
  ['en/small-promo-440x280.png', 'promo.html?size=small&lang=en', 440, 280],
  ['en/marquee-promo-1400x560.png', 'promo.html?size=marquee&lang=en', 1400, 560]
];
// The website is not part of this repository, so its share image is optional.
if (existsSync(join(root, 'website/public'))) images.push(['../../website/public/og.png', 'og.html', 1200, 630]);

const server = http.createServer(async (request, response) => {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  const path = normalize(pathname);
  if (!types[extname(path)] || path.includes('..')) { response.writeHead(404).end(); return; }
  try {
    const data = await readFile(join(root, path));
    response.writeHead(200, { 'Content-Type': types[extname(path)], 'Cache-Control': 'no-store' }).end(data);
  } catch { response.writeHead(404).end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const profile = await mkdtemp(join(tmpdir(), 'ikiki-store-'));
try {
  // Each Chrome gets its own profile so the images can render at the same time.
  await Promise.all(images.map(async ([file, page, width, height]) => {
    const output = join(root, 'assets/store', file);
    await mkdir(dirname(output), { recursive: true });
    await rm(output, { force: true });
    // Headless Chrome can exit non-zero during teardown after it has written the file,
    // so success is judged by the file itself.
    await run(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--force-device-scale-factor=1',
      `--user-data-dir=${join(profile, file.replaceAll(/[^\w-]/g, '_'))}`, `--window-size=${width},${height}`, '--virtual-time-budget=4000',
      `--screenshot=${output}`, `${origin}/assets/store/src/${page}`], { timeout: 60000 }).catch(() => {});
    await stat(output);
    console.log(relative(root, output));
  }));
} finally {
  server.close();
  await rm(profile, { recursive: true, force: true });
}
