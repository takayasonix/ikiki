import { mkdir, readFile, rename, stat } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';

const root = new URL('..', import.meta.url).pathname;
const manifest = JSON.parse(await readFile(join(root, 'manifest.json'), 'utf8'));
const output = join(root, 'dist', `ikiki-${manifest.version}.zip`);
const temporaryOutput = join(root, 'dist', `.ikiki-${randomUUID()}.zip`);
const files = [
  'manifest.json', 'background.js', 'mru.js', 'overlay.js', 'popup.html', 'popup.css', 'popup.js',
  'previews.js', 'i18n.js', 'privacy.html', 'privacy.css', 'privacy.js', 'shortcuts.js', 'switcher-input.js',
  'switcher-view.js', 'window-layout.js', 'assets/icons/icon-16.png', 'assets/icons/icon-32.png',
  'assets/icons/icon-48.png', 'assets/icons/icon-128.png',
  '_locales/en/messages.json', '_locales/ja/messages.json'
];

await mkdir(dirname(output), { recursive: true });
for (const file of files) await stat(join(root, file));
execFileSync('zip', ['-q', '-j', temporaryOutput, ...files.filter(file => !file.includes('/')).map(file => join(root, file))]);
execFileSync('zip', ['-q', temporaryOutput, ...files.filter(file => file.includes('/'))], { cwd: root });
await rename(temporaryOutput, output);
console.log(relative(root, output));
