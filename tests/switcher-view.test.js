import test from 'node:test';
import assert from 'node:assert/strict';
import { mountSwitcher, preparePreviews } from '../switcher-view.js';

class Element extends EventTarget {
  children = [];
  attributes = {};
  writes = 0;
  scrolls = 0;
  classes = new Set();
  classList = { add: value => this.classes.add(value), remove: value => this.classes.delete(value) };
  style = { setProperty() {} };
  append(...nodes) { this.children.push(...nodes); }
  replaceChildren(...nodes) { this.children = nodes; }
  setAttribute(key, value) { this.attributes[key] = value; this.writes++; }
  scrollIntoView() { this.scrolls++; }
  focus() {}
}

function setup(t, width = 1200) {
  const nodes = Object.fromEntries(['#tabs', '#status', '.switcher', '#shortcuts', '#next-shortcut-label']
    .map(selector => [selector, new Element()]));
  const previousDocument = globalThis.document;
  const previousWindow = globalThis.window;
  t.after(() => { globalThis.document = previousDocument; globalThis.window = previousWindow; });
  globalThis.document = {
    body: new Element(),
    querySelector: selector => nodes[selector],
    createElement: () => new Element(),
    addEventListener() {}
  };
  const window = new EventTarget();
  window.innerWidth = width;
  globalThis.window = window;
  const view = mountSwitcher({ send() {}, faviconUrl: () => null, close() {} });
  const init = () => view.receive({ type: 'init', index: 1,
    items: Array.from({ length: 5 }, (_, i) => ({ id: i, title: `Tab ${i}`, url: `https://example.com/${i}` })),
    nextShortcut: 'Alt+Q' });
  init();
  return { view, init, body: document.body, list: nodes['#tabs'], window };
}

test('デスクトップの選択移動は前後2枚だけを更新し、スクロール処理を呼ばない', t => {
  const { view, list } = setup(t);
  list.children.forEach(card => { card.writes = 0; });
  view.receive({ type: 'selection', index: 2 });
  assert.deepEqual(list.children.map(card => card.writes), [0, 1, 1, 0, 0]);
  assert.equal(list.children[1].attributes['aria-selected'], 'false');
  assert.equal(list.children[2].attributes['aria-selected'], 'true');
  assert.equal(list.attributes['aria-activedescendant'], 'tab-2');
  assert.equal(list.children.reduce((sum, card) => sum + card.scrolls, 0), 0);
  view.receive({ type: 'selection', index: 2 });
  assert.deepEqual(list.children.map(card => card.writes), [0, 1, 1, 0, 0]);
});

test('狭い画面では選択先をスクロールし、リサイズと再表示でも選択を保つ', t => {
  const { view, init, list, window } = setup(t, 500);
  assert.equal(list.children[1].scrolls, 1);
  view.receive({ type: 'selection', index: 4 });
  assert.equal(list.children[4].scrolls, 1);
  window.dispatchEvent(new Event('resize'));
  assert.equal(list.children[4].scrolls, 2);
  init();
  assert.equal(list.children[1].attributes['aria-selected'], 'true');
  assert.equal(list.children[1].scrolls, 1);
});


test('画像が揃うまで待ち、壊れた画像はプレースホルダーに戻す', async () => {
  let finish;
  const image = { decode: () => new Promise(resolve => { finish = resolve; }), remove() { assert.fail('正常画像は残す'); } };
  let removed = false;
  const broken = { decode: async () => { throw new Error('broken'); }, remove() { removed = true; } };
  let ready = false;
  const preparation = preparePreviews([image, broken]).then(() => { ready = true; });
  await Promise.resolve();
  assert.equal(ready, false);
  finish();
  await preparation;
  assert.equal(ready, true);
  assert.equal(removed, true);
});

test('遅い画像を待ち続けず、後から画像が飛び込まないよう外す', async () => {
  let removed = false;
  await preparePreviews([{ decode: () => new Promise(() => {}), remove() { removed = true; } }], 5);
  assert.equal(removed, true);
});

test('カード準備後に表示し、閉じた一覧は非同期処理の完了で再表示しない', async t => {
  const { view, init, body } = setup(t);
  assert.equal(body.classes.has('loading'), true);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(body.classes.has('is-ready'), true);
  init();
  view.receive({ type: 'closed' });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(body.classes.has('is-ready'), false);
});
