import test from 'node:test';
import assert from 'node:assert/strict';
import { createPreviewCapture, prunePreviews } from '../previews.js';

test('プレビューを新しい順に保持して容量と枚数を制限する', () => {
  const entries = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [i, { capturedAt: i, dataUrl: 'x'.repeat(100) }]));
  const result = prunePreviews(entries, 2_000_000, 24);
  assert.equal(Object.keys(result).length, 24);
  assert.ok(result[29]);
  assert.equal(result[0], undefined);
  assert.ok(Object.keys(prunePreviews(entries, 600, 24)).length < 3);
});

function fakeChrome({ switched = false, incognito = false } = {}) {
  let captures = 0;
  let stored = {};
  globalThis.chrome = {
    tabs: {
      get: async () => ({ id: 1, windowId: 10, active: !(switched && captures), url: 'https://example.com', incognito }),
      captureVisibleTab: async () => { captures++; return 'original'; }
    },
    windows: { get: async () => ({ focused: true }) },
    storage: { session: { get: async () => stored, set: async value => { stored = value; } } }
  };
  return { captures: () => captures, stored: () => stored };
}

test('撮影後にタブが変わった場合は画像を保存しない', async () => {
  const state = fakeChrome({ switched: true });
  const capture = createPreviewCapture(() => false, async () => 'compressed');
  await capture.capture(1, 10);
  assert.equal(state.captures(), 1);
  assert.deepEqual(state.stored(), {});
});

test('UI表示中とシークレットタブは撮影しない', async () => {
  const state = fakeChrome({ incognito: true });
  await createPreviewCapture(() => true).capture(1, 10);
  await createPreviewCapture(() => false).capture(1, 10);
  assert.equal(state.captures(), 0);
});

test('縮小画像だけを保存し、短時間の連続撮影を抑える', async () => {
  const state = fakeChrome();
  const capture = createPreviewCapture(() => false, async () => 'compressed');
  await capture.capture(1, 10);
  await capture.capture(1, 10);
  assert.equal(state.captures(), 1);
  assert.equal(state.stored().previews[1].dataUrl, 'compressed');
});

test('撮影中に一覧を開いたら不要な画像圧縮と保存を省く', async () => {
  const state = fakeChrome();
  let switching = false;
  let compressions = 0;
  chrome.tabs.captureVisibleTab = async () => { switching = true; return 'original'; };
  const capture = createPreviewCapture(() => switching, async () => { compressions++; return 'compressed'; });
  await capture.capture(1, 10);
  assert.equal(compressions, 0);
  assert.deepEqual(state.stored(), {});
});
