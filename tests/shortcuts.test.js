import test from 'node:test';
import assert from 'node:assert/strict';
import { shortcutStatus } from '../shortcuts.js';

test('順方向が登録済みなら未設定とは表示しない', () => {
  assert.deepEqual(shortcutStatus([
    { name: 'next-tab', shortcut: '⌥Q' },
    { name: 'previous-tab', shortcut: '' }
  ], 'mac'), {
    missingRequiredShortcut: false,
    missingReverseShortcut: true,
    nextShortcut: '⌥Q',
    previousShortcut: '',
    expectedNextShortcut: 'Alt+Q',
    expectedPreviousShortcut: 'Alt+Shift+Q'
  });
});

test('WindowsとMacでAltキーのショートカットを案内する', () => {
  assert.equal(shortcutStatus([], 'win').expectedNextShortcut, 'Alt+Q');
  assert.equal(shortcutStatus([], 'mac').expectedNextShortcut, 'Alt+Q');
});

test('順方向が空の場合だけ基本ショートカット未設定と判定する', () => {
  assert.equal(shortcutStatus([
    { name: 'next-tab', shortcut: '' },
    { name: 'previous-tab', shortcut: '⌥⇧Q' }
  ]).missingRequiredShortcut, true);
});

test('両方登録済みなら警告しない', () => {
  const result = shortcutStatus([
    { name: 'next-tab', shortcut: '⌥Q' },
    { name: 'previous-tab', shortcut: '⌥⇧Q' }
  ]);
  assert.equal(result.missingRequiredShortcut, false);
  assert.equal(result.missingReverseShortcut, false);
});
