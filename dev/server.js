import http from 'node:http';
import { readFile } from 'node:fs/promises';

const files = new Set(['/dev/preview.html', '/dev/preview.js', '/popup.css', '/switcher-view.js', '/switcher-input.js', '/window-layout.js', '/dev/frame.html', '/privacy.html', '/privacy.css', '/privacy.js',
  '/i18n.js', '/_locales/ja/messages.json', '/_locales/en/messages.json']);
const types = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json; charset=utf-8', css: 'text/css; charset=utf-8' };
http.createServer(async (request, response) => {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  if (pathname === '/') { response.writeHead(302, { Location: '/dev/preview.html' }).end(); return; }
  const path = pathname === '/' ? '/dev/preview.html' : pathname;
  if (!files.has(path)) { response.writeHead(404).end(); return; }
  try {
    const data = await readFile(new URL(`..${path}`, import.meta.url));
    response.writeHead(200, { 'Content-Type': types[path.split('.').at(-1)], 'Cache-Control': 'no-store' });
    response.end(data);
  } catch { response.writeHead(500).end(); }
}).listen(4173, '127.0.0.1', () => console.log('UI preview: http://127.0.0.1:4173'));
