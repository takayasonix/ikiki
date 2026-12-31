import test from 'node:test';
import assert from 'node:assert/strict';
import { switcherPanelWidth } from '../window-layout.js';

test('サイドバーでページ幅が狭まったらパネル幅も収める', () => {
  const full = switcherPanelWidth(1200, 5);
  const withSidebar = switcherPanelWidth(880, 5);
  assert.ok(withSidebar < full);
  assert.ok(withSidebar <= 880 - 80);
});
test('狭いコンテンツ領域でも幅をはみ出さず余白を確保する', () => {
  assert.equal(switcherPanelWidth(400, 5), 376);
  assert.equal(switcherPanelWidth(0, 5), 0);
});
test('大きなディスプレイでも最大5枚分の幅に制限する', () => {
  assert.equal(switcherPanelWidth(5000, 5), 1280);
  assert.equal(switcherPanelWidth(5000, 100), 1280);
});
test('1タブの場合は5枚分に引き伸ばさない', () => {
  assert.equal(switcherPanelWidth(1600, 1), 286);
  assert.ok(switcherPanelWidth(1600, 1) < switcherPanelWidth(1600, 5));
});
