import test from 'node:test';
import assert from 'node:assert/strict';
import { bindSwitcherInput, bindCardActivation } from '../switcher-input.js';

function fixture() {
  const target = new EventTarget();
  const calls = [];
  let active = true;
  const unbind = bindSwitcherInput({ target,
    step: delta => calls.push(['step', delta]), commit: () => calls.push(['commit']),
    cancel: () => { calls.push(['cancel']); active = false; }, isActive: () => active });
  const key = (type, properties) => {
    const event = new Event(type, { cancelable: true });
    for (const [name, value] of Object.entries(properties)) Object.defineProperty(event, name, { value });
    target.dispatchEvent(event);
    return event;
  };
  return { calls, key, unbind };
}

test('Spaceは修飾キーの有無にかかわらず選択を進めない', () => {
  const { key, calls } = fixture();
  for (const modifiers of [{}, { altKey: true }, { ctrlKey: true }, { shiftKey: true }, { ctrlKey: true, shiftKey: true }]) {
    const event = key('keydown', { key: ' ', code: 'Space', ...modifiers });
    assert.equal(event.defaultPrevented, false);
    key('keyup', { key: ' ', code: 'Space', ...modifiers });
  }
  assert.deepEqual(calls, []);
});

test('QショートカットはChrome commandsに任せて二重に進めない', () => {
  const { key, calls } = fixture();
  for (const modifiers of [{ altKey: true }, { ctrlKey: true }, { altKey: true, shiftKey: true }, { ctrlKey: true, shiftKey: true }]) {
    const event = key('keydown', { key: 'q', code: 'KeyQ', ...modifiers });
    assert.equal(event.defaultPrevented, false);
  }
  assert.deepEqual(calls, []);
});

test('矢印キーで左右へ選択できる', () => {
  const { key, calls } = fixture();
  key('keydown', { key: 'ArrowRight' });
  key('keydown', { key: 'ArrowLeft' });
  assert.deepEqual(calls, [['step', 1], ['step', -1]]);
});

test('AltとControlの解放で確定し、Shift解放では確定しない', () => {
  for (const modifier of ['Alt', 'Control']) {
    const { key, calls } = fixture();
    key('keyup', { key: 'Shift', code: 'ShiftLeft' });
    assert.deepEqual(calls, []);
    key('keyup', { key: modifier, code: `${modifier}Left` });
    assert.deepEqual(calls, [['commit']]);
  }
});

test('Esc後のOption解放でキャンセルを取り消して確定しない', () => {
  const { key, calls } = fixture();
  key('keydown', { key: 'Escape' });
  key('keyup', { key: 'Alt', code: 'AltRight' });
  assert.deepEqual(calls, [['cancel']]);
});

test('入力ハンドラーを外した後はキー操作に反応しない', () => {
  const { key, calls, unbind } = fixture();
  unbind();
  key('keydown', { key: 'ArrowRight' });
  key('keyup', { key: 'Alt' });
  assert.deepEqual(calls, []);
});

test('Enterで確定できる', () => {
  const { key, calls } = fixture();
  key('keydown', { key: 'Enter' });
  assert.deepEqual(calls, [['commit']]);
});

function cardFixture() {
  const target = new EventTarget();
  let activations = 0;
  bindCardActivation(target, () => activations++);
  return {
    activations: () => activations,
    mouse(type, properties) {
      const event = new Event(type, { cancelable: true });
      for (const [name, value] of Object.entries(properties)) Object.defineProperty(event, name, { value });
      target.dispatchEvent(event);
      return event;
    }
  };
}

test('通常の左クリックでカードを開き、右クリックと中クリックでは開かない', () => {
  const card = cardFixture();
  card.mouse('click', { button: 0 });
  card.mouse('click', { button: 1 });
  const right = card.mouse('contextmenu', { button: 2, ctrlKey: false });
  assert.equal(card.activations(), 1);
  assert.equal(right.defaultPrevented, false);
});

test('MacのControlクリックがcontextmenuになってもメニューを抑止してカードを開く', () => {
  for (const button of [0, 2]) {
    const card = cardFixture();
    const event = card.mouse('contextmenu', { button, ctrlKey: true });
    assert.equal(event.defaultPrevented, true);
    assert.equal(card.activations(), 1);
  }
});
