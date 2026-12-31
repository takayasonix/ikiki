import test from 'node:test';
import assert from 'node:assert/strict';
import { remember, recentTabs, move } from '../mru.js';

const tabs = Array.from({ length: 7 }, (_, i) => ({ id: i + 1, active: i === 0, lastAccessed: i * 100 }));

test('選択したタブだけを先頭へ移動して重複を除く', () => {
  assert.deepEqual(remember([1, 3, 2, 4], 2), [2, 1, 3, 4]);
});
test('現在のタブを含めた直近5件をMRU順に返す', () => {
  assert.deepEqual(recentTabs(tabs, [1, 3, 2, 4, 6, 5, 7]).map(t => t.id), [1, 3, 2, 4, 6]);
});
test('閉じたタブと別ウィンドウのタブを除外する', () => {
  assert.deepEqual(recentTabs(tabs.slice(0, 3), [99, 3, 88, 2]).map(t => t.id), [1, 3, 2]);
});
test('導入直後はlastAccessedで順序を復元する', () => {
  assert.deepEqual(recentTabs(tabs, []).map(t => t.id), [1, 7, 6, 5, 4]);
});
test('順方向・逆方向ともに端で循環する', () => {
  assert.equal(move(0, 1, 5), 1);
  assert.equal(move(4, 1, 5), 0);
  assert.equal(move(0, -1, 5), 4);
  assert.equal(move(0, -6, 5), 4);
  assert.equal(move(0, 1, 0), 0);
});
test('一覧の移動ではMRUを変えず、確定すると次は元のタブに戻れる', () => {
  const history = [1, 3, 2, 4, 5];
  const snapshot = recentTabs(tabs, history);
  const selected = snapshot[move(0, 2, snapshot.length)];
  assert.deepEqual(history, [1, 3, 2, 4, 5]);
  const updated = tabs.map(tab => ({ ...tab, active: tab.id === selected.id }));
  assert.deepEqual(recentTabs(updated, remember(history, selected.id)).map(t => t.id), [2, 1, 3, 4, 5]);
});
