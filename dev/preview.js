import { localizePage } from '../i18n.js';
import { mountSwitcher } from '../switcher-view.js';

// Stand-in for chrome.i18n. Add ?lang=en to check the English text.
const lang = new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'ja';
const messages = await (await fetch(`/_locales/${lang}/messages.json`)).json();
globalThis.chrome = { ...globalThis.chrome, i18n: {
  getMessage: (key, [value] = []) => messages[key]?.message.replace('$SHORTCUT$', value) ?? ''
} };
localizePage();

const svgUrl = svg => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
const examples = [
  { title: 'Idea notes', url: 'https://notes.example/ideas', color: '#cb8362', letter: 'N', heading: 'Ideas for this week', layout: 'chat' },
  { title: 'Research', url: 'https://search.example/flow', color: '#294b4c', letter: 'S', heading: 'What would you like to know?', layout: 'article' },
  { title: 'Team chat', url: 'https://chat.example/design', color: '#717ac4', letter: '#', heading: 'A little help with your next idea', layout: 'chat' },
  { title: '講座の一覧 | Example', url: 'https://learn.example/home', color: '#9d4cda', letter: 'L', heading: 'Keep learning. Keep growing.', layout: 'cards' },
  { title: 'Videos', url: 'https://video.example/home', color: '#ee2727', letter: '▶', heading: 'Recommended for you', layout: 'cards' }
];
function mockPage(item) {
  const lines = Array.from({ length: 6 }, (_, i) => `<rect x="135" y="${120 + i * 19}" width="${(i % 3 === 0 ? 260 : 330)}" height="5" rx="2" fill="#deded9"/>`).join('');
  const cards = Array.from({ length: 6 }, (_, i) => `<rect x="${124 + i % 3 * 143}" y="${118 + Math.floor(i / 3) * 107}" width="130" height="73" rx="4" fill="${['#d3dbd2', '#d9cdbf', '#b5c9d0', '#c8c4d3', '#dfd8ca', '#a8c1b3'][i]}"/><rect x="${124 + i % 3 * 143}" y="${200 + Math.floor(i / 3) * 107}" width="105" height="4" fill="#c6c8c3"/>`).join('');
  return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><rect width="600" height="400" fill="#fafaf7"/><rect width="600" height="20" fill="#eeefeb"/><circle cx="11" cy="10" r="3" fill="#d8aaa0"/><circle cx="21" cy="10" r="3" fill="#dac698"/><circle cx="31" cy="10" r="3" fill="#b3c5a4"/><rect x="210" y="5" width="190" height="10" rx="5" fill="#fafaf7"/><rect y="20" width="100" height="380" fill="#eeeee7"/><text x="13" y="48" font-size="13" font-family="Arial" fill="${item.color}" font-weight="bold">${item.title.split(' ')[0]}</text><rect x="13" y="73" width="73" height="5" fill="#cdcec5"/><rect x="13" y="99" width="58" height="4" fill="#d8d9d1"/><rect x="13" y="121" width="67" height="4" fill="#d8d9d1"/><rect x="13" y="143" width="48" height="4" fill="#d8d9d1"/><text x="126" y="84" font-family="Georgia" font-size="18" fill="#4e554e">${item.heading}</text>${item.layout === 'cards' ? cards : lines}<rect x="145" y="${item.layout === 'cards' ? 351 : 286}" width="385" height="35" rx="10" fill="#fff" stroke="#e1e2dc"/><text x="160" y="${item.layout === 'cards' ? 374 : 308}" font-family="Arial" font-size="10" fill="#a4a79e">${item.layout === 'article' ? 'Ask a follow-up question…' : 'What would you like to explore?'}</text></svg>`);
}
const count = Math.max(1, Math.min(5, Number(new URLSearchParams(location.search).get('count')) || 5));
const items = examples.slice(0, count).map((item, i) => ({ ...item, id: i + 1, active: i === 0,
  preview: new URLSearchParams(location.search).has('missing') && i === 2 ? null : mockPage(item) }));
let index = items.length > 1 ? 1 : 0;
const main = document.querySelector('main');
const view = mountSwitcher({
  surface: new URLSearchParams(location.search).has('popup') ? 'popup' : 'overlay',
  faviconUrl(url) {
    const item = examples.find(item => item.url === url);
    return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" rx="12" fill="${item.color}"/><text x="32" y="45" text-anchor="middle" font-family="Arial" font-size="44" font-weight="bold" fill="white">${item.letter}</text></svg>`);
  },
  send(message) {
    if (message.type === 'step') {
      index = (index + message.delta + items.length) % items.length;
      view.receive({ type: 'selection', index });
    } else if (message.type === 'select') {
      const selected = items.findIndex(item => item.id === message.tabId);
      if (selected !== -1) { index = selected; view.receive({ type: 'selection', index }); }
    } else if (message.type === 'commit' || message.type === 'cancel') {
      document.querySelector('#result').textContent = message.type === 'commit'
        ? `選択：${items.find(item => item.id === (message.tabId ?? items[index].id)).title}（サンプル）` : 'キャンセルしました（サンプル）';
      view.receive({ type: 'closed' });
    } else if (message.type === 'settings') document.querySelector('#result').textContent = '実際の拡張ではChromeのショートカット設定を開きます';
  },
  close() { main.hidden = true; }
});
function open() {
  main.hidden = false;
  view.receive({ type: 'init', items, index, missingRequiredShortcut: false, missingReverseShortcut: false,
    nextShortcut: 'Alt+Q', expectedNextShortcut: 'Alt+Q', expectedPreviousShortcut: 'Alt+Shift+Q' });
}
document.querySelector('#reopen').addEventListener('click', open);
open();
