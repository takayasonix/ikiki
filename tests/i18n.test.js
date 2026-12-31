import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const locales = Object.fromEntries(await Promise.all(['ja', 'en'].map(async locale =>
  [locale, JSON.parse(await read(`_locales/${locale}/messages.json`))])));
const sources = Object.fromEntries(await Promise.all(['manifest.json', 'popup.html', 'privacy.html', 'background.js', 'overlay.js',
  'privacy.js', 'switcher-view.js'].map(async file => [file, await read(file)])));

test('日本語と英語の文言キーと差し込みが一致する', () => {
  assert.deepEqual(Object.keys(locales.en), Object.keys(locales.ja));
  for (const key of Object.keys(locales.ja)) {
    assert.ok(locales.en[key].message.trim() && locales.ja[key].message.trim(), key);
    assert.deepEqual(locales.en[key].placeholders, locales.ja[key].placeholders, key);
  }
});

test('英語の文言に日本語が残っていない', () => {
  for (const [key, { message }] of Object.entries(locales.en)) assert.doesNotMatch(message, /[ぁ-んァ-ヶ一-龠]/, key);
});

test('画面とマニフェストが使うキーはすべて定義済み', () => {
  const used = Object.values(sources).flatMap(source =>
    [...source.matchAll(/data-i18n(?:-label)?="(\w+)"|__MSG_(\w+)__|(?:\bmessage|\btext|getMessage)\('(\w+)'/g)].map(match => match[1] || match[2] || match[3]));
  assert.ok(used.length > 30);
  for (const key of used) assert.ok(locales.ja[key], key);
});

test('スクリプトとマニフェストに日本語を直接書かない', () => {
  for (const [file, source] of Object.entries(sources)) if (!file.endsWith('.html')) assert.doesNotMatch(source, /[ぁ-んァ-ヶ一-龠]/, file);
});

test('ストアの文字数上限に収まる', () => {
  for (const locale of Object.values(locales)) {
    assert.ok(locale.extName.message.length <= 75);
    assert.ok(locale.extDescription.message.length <= 132);
  }
});
