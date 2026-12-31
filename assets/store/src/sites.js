// Fictional sample tabs for the store images. No real products or brands.
const FONT = `font-family="-apple-system,BlinkMacSystemFont,'Hiragino Sans',sans-serif"`;
const svgUrl = svg => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
// Every store page takes ?lang=en.
export const english = new URLSearchParams(location.search).get('lang') === 'en';
const range = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join('');

export const sites = [
  { title: english ? 'Idea notes' : 'アイデアノート', url: 'https://notes.example/ideas', color: '#f08a6c', letter: 'N', kind: 'notes' },
  { title: english ? 'Team chat' : 'チームチャット', url: 'https://chat.example/design', color: '#5b63f5', letter: '#', kind: 'chat' },
  { title: english ? 'This week' : '今週の予定', url: 'https://calendar.example/week', color: '#2f9e8f', letter: 'C', kind: 'calendar' },
  { title: english ? 'Project board' : 'プロジェクト', url: 'https://board.example/launch', color: '#8a5cd6', letter: 'P', kind: 'board' },
  { title: english ? 'Research' : '調べもの', url: 'https://search.example/flow', color: '#e0a321', letter: 'S', kind: 'search' }
];

const sidebar = (fill, line, active) => `<rect width="170" height="500" fill="${fill}"/><rect x="22" y="26" width="92" height="12" rx="6" fill="${active}"/>`
  + range(8, i => `<rect x="22" y="${74 + i * 34}" width="${[104, 82, 118, 70, 96, 110, 64, 88][i]}" height="9" rx="4.5" fill="${i === 3 ? active : line}"/>`);

const pages = {
  notes: () => sidebar('#f6f3ec', '#dcd8cd', '#f08a6c')
    + `<circle cx="252" cy="78" r="24" fill="#ffd9cc"/><text x="252" y="88" text-anchor="middle" font-size="26" fill="#e2603c" ${FONT}>✳</text>`
    + `<text x="228" y="152" font-size="36" font-weight="700" fill="#252529" ${FONT}>${english ? 'Idea notes' : 'アイデアノート'}</text>`
    + `<rect x="228" y="182" width="500" height="52" rx="10" fill="#fff1ea"/><rect x="250" y="203" width="300" height="10" rx="5" fill="#f3b8a3"/>`
    + range(3, i => `<rect x="228" y="${268 + i * 26}" width="${[470, 420, 330][i]}" height="10" rx="5" fill="#dedeea"/>`)
    + range(3, i => `<rect x="228" y="${366 + i * 38}" width="20" height="20" rx="5" fill="${i ? '#fff' : '#3139fb'}" stroke="${i ? '#c9c9d8' : '#3139fb'}" stroke-width="2"/><rect x="262" y="${371 + i * 38}" width="${[250, 210, 290][i]}" height="10" rx="5" fill="#c9c9d8"/>`),
  chat: () => sidebar('#2d2f52', '#4a4d78', '#9aa2ff')
    + `<rect x="170" width="630" height="62" fill="#fff"/><text x="198" y="40" font-size="22" font-weight="700" fill="#252529" ${FONT}># design</text><rect x="170" y="62" width="630" height="2" fill="#ececf4"/>`
    + range(3, i => `<circle cx="218" cy="${118 + i * 112}" r="20" fill="${['#ffb8a6', '#b9c4ff', '#a9dccf'][i]}"/><rect x="254" y="${102 + i * 112}" width="${[110, 90, 100][i]}" height="11" rx="5.5" fill="#3b3d52"/><rect x="254" y="${126 + i * 112}" width="${[420, 360, 300][i]}" height="10" rx="5" fill="#d5d6e2"/><rect x="254" y="${146 + i * 112}" width="${[300, 220, 0][i]}" height="10" rx="5" fill="#d5d6e2"/>`)
    + `<rect x="198" y="428" width="574" height="48" rx="12" fill="#fff" stroke="#d5d6e2" stroke-width="2"/><rect x="220" y="447" width="180" height="10" rx="5" fill="#d5d6e2"/><circle cx="744" cy="452" r="13" fill="#5b63f5"/>`,
  calendar: () => `<rect width="800" height="66" fill="#fff"/><rect x="30" y="18" width="32" height="32" rx="8" fill="#2f9e8f"/><text x="76" y="43" font-size="22" font-weight="700" fill="#252529" ${FONT}>${english ? 'This week' : '今週の予定'}</text><rect y="66" width="800" height="2" fill="#e6e9e4"/>`
    + range(5, i => `<rect x="${78 + i * 144}" y="68" width="2" height="432" fill="#eef0ec"/><text x="${150 + i * 144}" y="108" text-anchor="middle" font-size="20" font-weight="700" fill="${i === 1 ? '#2f9e8f' : '#767687'}" ${FONT}>${21 + i}</text>`)
    + range(5, i => `<rect y="${150 + i * 70}" width="800" height="1" fill="#eef0ec"/>`)
    + [[0, 150, 70, '#ffd9cc'], [1, 220, 140, '#cfd6ff'], [1, 400, 60, '#c9eadf'], [2, 150, 180, '#e4d6fa'], [3, 290, 70, '#ffe9b8'], [4, 220, 110, '#cfd6ff'], [0, 330, 100, '#c9eadf']]
      .map(([day, y, height, fill]) => `<rect x="${88 + day * 144}" y="${y + 6}" width="126" height="${height - 12}" rx="9" fill="${fill}"/><rect x="${100 + day * 144}" y="${y + 20}" width="70" height="8" rx="4" fill="#00000030"/>`).join(''),
  board: () => sidebar('#f4f1fa', '#dcd5ea', '#8a5cd6')
    + `<text x="198" y="56" font-size="28" font-weight="700" fill="#252529" ${FONT}>${english ? 'Project board' : 'プロジェクト'}</text><rect x="652" y="34" width="118" height="30" rx="15" fill="#e3f4ec"/><circle cx="672" cy="49" r="5" fill="#2f9e8f"/><rect x="686" y="44" width="66" height="10" rx="5" fill="#8fcab7"/>`
    + range(3, col => `<rect x="${198 + col * 196}" y="92" width="180" height="384" rx="12" fill="#f5f5f9"/><rect x="${214 + col * 196}" y="110" width="${[70, 96, 52][col]}" height="10" rx="5" fill="#9a9aab"/>`
      + range([3, 2, 3][col], row => `<rect x="${210 + col * 196}" y="${136 + row * 106}" width="156" height="94" rx="9" fill="#fff" stroke="#e3e3ee" stroke-width="1.5"/><rect x="${224 + col * 196}" y="${154 + row * 106}" width="${[108, 84, 120][row]}" height="10" rx="5" fill="#3b3d52"/><rect x="${224 + col * 196}" y="${176 + row * 106}" width="76" height="8" rx="4" fill="#d5d6e2"/><rect x="${224 + col * 196}" y="${200 + row * 106}" width="46" height="16" rx="8" fill="${['#e4d6fa', '#ffd9cc', '#cfd6ff'][(row + col) % 3]}"/><circle cx="${346 + col * 196}" cy="${208 + row * 106}" r="9" fill="${['#b9c4ff', '#ffb8a6', '#a9dccf'][row]}"/>`)),
  search: () => `<text x="36" y="54" font-size="28" font-weight="700" fill="#e0a321" ${FONT}>seek</text><rect x="130" y="24" width="470" height="46" rx="23" fill="#fff" stroke="#dedeea" stroke-width="2"/><rect x="156" y="42" width="170" height="10" rx="5" fill="#3b3d52"/><circle cx="744" cy="47" r="18" fill="#ffe9b8"/><rect y="92" width="800" height="2" fill="#ececf4"/>`
    + range(3, i => `<rect x="130" y="${128 + i * 118}" width="150" height="8" rx="4" fill="#a9abbb"/><rect x="130" y="${148 + i * 118}" width="${[300, 340, 270][i]}" height="15" rx="7.5" fill="#3139fb"/><rect x="130" y="${176 + i * 118}" width="410" height="9" rx="4.5" fill="#d5d6e2"/><rect x="130" y="${194 + i * 118}" width="${[360, 300, 390][i]}" height="9" rx="4.5" fill="#d5d6e2"/>`)
    + `<rect x="590" y="124" width="180" height="230" rx="14" fill="#fff8e6"/><circle cx="680" cy="194" r="38" fill="#ffe2a0"/><rect x="620" y="262" width="120" height="12" rx="6" fill="#3b3d52"/><rect x="620" y="288" width="96" height="9" rx="4.5" fill="#dccb9c"/><rect x="620" y="308" width="110" height="9" rx="4.5" fill="#dccb9c"/>`
};

export const pageImage = site => svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500"><rect width="800" height="500" fill="#fffdf8"/>${pages[site.kind]()}</svg>`);
export const faviconImage = site => svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" rx="14" fill="${site.color}"/><text x="32" y="46" text-anchor="middle" font-size="40" font-weight="700" fill="#fff" ${FONT}>${site.letter}</text></svg>`);
