import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';

function event() {
  const listeners = [];
  return { addListener: fn => listeners.push(fn), emit: (...args) => listeners.forEach(fn => fn(...args)) };
}
const settle = async () => { for (let i = 0; i < 8; i++) await new Promise(resolve => setImmediate(resolve)); };

// Each test loads its own worker but shares the global chrome stub. Drop capture timers
// left by earlier workers, or a slow run lets them fire inside a later test.
const captureTimers = new Set();
const nativeSetTimeout = globalThis.setTimeout;
globalThis.setTimeout = (callback, delay, ...args) => {
  const timer = nativeSetTimeout(callback, delay, ...args);
  if (delay === 800) captureTimers.add(timer);
  return timer;
};
afterEach(() => { for (const timer of captureTimers) clearTimeout(timer); captureTimers.clear(); });

async function setup({ restricted = false, released = false, previewConsent } = {}) {
  let storage = {};
  let localStorage = previewConsent === undefined ? {} : { previewConsent };
  let captures = 0;
  const tabs = [
    { id: 1, windowId: 10, active: true, lastAccessed: 300, url: 'https://one.example' },
    { id: 2, windowId: 10, active: false, lastAccessed: 200, url: 'https://two.example' },
    { id: 3, windowId: 10, active: false, lastAccessed: 100, url: 'https://three.example' },
    { id: 4, windowId: 20, active: true, lastAccessed: 400, url: 'https://four.example' }
  ];
  const opened = [];
  const overlays = [];
  const popupAssignments = [];
  let focusedWindowId = 10;
  const windows = new Map([
    [10, { id: 10, left: 240, top: 120, width: 1280, height: 900, incognito: false }],
    [20, { id: 20, left: -1400, top: 40, width: 1200, height: 800, incognito: false }]
  ]);
  const focusChanged = event();
  const emitFocus = focusChanged.emit;
  focusChanged.emit = id => { focusedWindowId = id; emitFocus(id); };
  const api = {
    storage: { session: {
      get: async () => structuredClone(storage),
      set: async value => { storage = { ...storage, ...structuredClone(value) }; },
      remove: async key => { delete storage[key]; }
    }, local: {
      get: async () => structuredClone(localStorage),
      set: async value => { localStorage = { ...localStorage, ...structuredClone(value) }; }
    }, onChanged: event() },
    tabs: {
      captureVisibleTab: async () => { captures++; throw new Error('Capture stub'); },
      onActivated: event(), onRemoved: event(), onDetached: event(), onAttached: event(), onUpdated: event(),
      query: async ({ windowId }) => tabs.filter(tab => tab.windowId === windowId),
      get: async id => { const tab = tabs.find(tab => tab.id === id); if (!tab) throw new Error('Missing tab'); return tab; },
      sendMessage: async (id, message) => {
        if (restricted) throw new Error('Cannot access chrome:// pages');
        overlays.push({ tabId: id, ...message });
        return { ok: true, released };
      },
      update: async id => {
        const tab = await api.tabs.get(id);
        tabs.filter(t => t.windowId === tab.windowId).forEach(t => { t.active = t.id === id; });
        api.tabs.onActivated.emit({ tabId: id, windowId: tab.windowId });
        return tab;
      },
      create: async options => options
    },
    windows: {
      WINDOW_ID_NONE: -1,
      onRemoved: event(), onFocusChanged: focusChanged, onBoundsChanged: event(),
      get: async id => {
        if (!windows.has(id)) throw new Error('Window closed');
        return { ...windows.get(id), focused: id === focusedWindowId };
      },
      getLastFocused: async () => ({ ...windows.get(focusedWindowId), id: focusedWindowId, focused: focusedWindowId !== -1 }),
      update: async (id, changes) => {
        if (!windows.has(id)) throw new Error('Window closed');
        Object.assign(windows.get(id), changes);
        if (changes.focused) focusChanged.emit(id);
        return windows.get(id);
      }
    },
    commands: { onCommand: event(), getAll: async () => [{ name: 'next-tab', shortcut: '⌥Q' }] },
    action: { onClicked: event(),
      setPopup: async options => { popupAssignments.push(options); },
      openPopup: async options => { opened.push(options); }
    },
    scripting: { executeScript: async () => { if (restricted) throw new Error('Cannot inject'); } },
    runtime: { onConnect: event(), onMessage: event(), onInstalled: event(), getURL: path => `chrome-extension://ikiki/${path}`,
      getPlatformInfo: async () => ({ os: 'mac' }) }
  };
  globalThis.chrome = api;
  await import(`../background.js?test=${Math.random()}`);
  function connect({ sessionId, tabId = 1, popup = restricted } = {}) {
    const messages = [];
    const id = sessionId ?? (popup
      ? new URL(popupAssignments.at(-1).popup, 'https://extension.test/').searchParams.get('session')
      : overlays.findLast(message => message.type === 'overlay-show')?.sessionId);
    const port = { name: 'switcher', sender: { url: api.runtime.getURL('popup.html'),
      ...(popup ? {} : { tab: { id: tabId, windowId: 10 } }) },
      onMessage: event(), onDisconnect: event(), postMessage: message => messages.push(message) };
    api.runtime.onConnect.emit(port);
    port.onMessage.emit({ type: 'init', sessionId: id });
    return { port, messages };
  }
  return { api, captures: () => captures, opened, overlays, popupAssignments, connect, tabs, storage: () => storage };
}

test('連続コマンドを蓄積し、一覧を固定して、確定時だけMRUを更新する', async () => {
  const { api, opened, connect, storage } = await setup();
  api.tabs.onActivated.emit({ tabId: 2, windowId: 10 });
  api.tabs.onActivated.emit({ tabId: 3, windowId: 10 });
  api.tabs.onActivated.emit({ tabId: 1, windowId: 10 });
  api.commands.onCommand.emit('next-tab', { windowId: 10 });
  api.commands.onCommand.emit('next-tab', { windowId: 10 });
  await settle();
  const { port, messages } = connect();
  await settle();
  assert.equal(opened.length, 0);
  assert.equal(messages[0].index, 2);
  assert.deepEqual(messages[0].items.map(t => t.id), [1, 3, 2]);
  api.commands.onCommand.emit('previous-tab', { windowId: 10 });
  await settle();
  assert.deepEqual(messages.at(-1), { type: 'selection', index: 1 });
  assert.deepEqual(storage().histories[10], [1, 3, 2]);
  port.onMessage.emit({ type: 'commit', tabId: 3 });
  await settle();
  assert.deepEqual(storage().histories[10], [3, 1, 2]);
  assert.equal(messages.at(-1).type, 'closed');
});

test('キャンセル後の再表示では選択をリセットし、他ウィンドウを混ぜない', async () => {
  const { api, connect } = await setup();
  api.commands.onCommand.emit('previous-tab', { windowId: 10 });
  await settle();
  const first = connect();
  await settle();
  assert.equal(first.messages[0].index, 2);
  assert.deepEqual(first.messages[0].items.map(t => t.id), [1, 2, 3]);
  first.port.onDisconnect.emit();
  api.action.onClicked.emit({ windowId: 10 });
  await settle();
  const second = connect();
  await settle();
  assert.equal(second.messages[0].index, 0);
});

test('削除・ウィンドウ間移動・ウィンドウ終了で履歴を整理する', async () => {
  const { api, storage } = await setup();
  api.tabs.onActivated.emit({ tabId: 1, windowId: 10 });
  api.tabs.onActivated.emit({ tabId: 2, windowId: 10 });
  api.tabs.onActivated.emit({ tabId: 4, windowId: 20 });
  api.tabs.onRemoved.emit(2);
  api.tabs.onDetached.emit(1);
  api.windows.onRemoved.emit(20);
  await settle();
  assert.deepEqual(storage().histories, { 10: [] });
});

test('中央に挿入できないChrome専用ページは標準ポップアップに限定する', async () => {
  const { api, opened, connect, popupAssignments } = await setup({ restricted: true });
  api.commands.onCommand.emit('next-tab', { windowId: 10 });
  await settle();
  const { messages, port } = connect();
  await settle();
  assert.equal(opened.length, 1);
  assert.equal(messages[0].index, 1);
  port.onMessage.emit({ type: 'cancel' });
  await settle();
  assert.deepEqual(popupAssignments.at(-1), { tabId: 1, popup: '' });
});

test('UI読込前の⌥解放でも前回のタブへ確定する', async () => {
  const { api, overlays, tabs } = await setup({ released: true });
  api.commands.onCommand.emit('next-tab', { windowId: 10 });
  await settle();
  assert.equal(tabs.find(tab => tab.id === 2).active, true);
  assert.equal(overlays.at(-1).type, 'overlay-hide');
});

test('セッションIDや表示元タブが一致しないフレームに一覧を渡さない', async () => {
  const { api, connect } = await setup();
  api.commands.onCommand.emit('next-tab', { windowId: 10 });
  await settle();
  const wrongId = connect({ sessionId: 'not-the-session' });
  const wrongTab = connect({ tabId: 4 });
  await settle();
  assert.deepEqual(wrongId.messages, [{ type: 'closed' }]);
  assert.deepEqual(wrongTab.messages, [{ type: 'closed' }]);
});

test('保存されたプレビューはURLが一致するタブだけに返す', async () => {
  const { api, connect } = await setup();
  await api.storage.session.set({ previews: {
    1: { url: 'https://one.example', dataUrl: 'data:image/jpeg;base64,cached' },
    2: { url: 'https://old.example', dataUrl: 'data:image/jpeg;base64,stale' }
  } });
  api.commands.onCommand.emit('next-tab', { windowId: 10 });
  await settle();
  const { messages } = connect();
  await settle();
  assert.equal(messages[0].items[0].preview, 'data:image/jpeg;base64,cached');
  assert.equal(messages[0].items[1].preview, null);
});

test('キャンセルはタブを変更せず、別ウィンドウへ移動すると表示を閉じる', async () => {
  const { api, connect, tabs, overlays } = await setup();
  api.commands.onCommand.emit('next-tab', { windowId: 10 });
  await settle();
  const { messages } = connect();
  await settle();
  api.windows.onFocusChanged.emit(20);
  await settle();
  assert.equal(tabs[0].active, true);
  assert.equal(messages.at(-1).type, 'closed');
  assert.equal(overlays.at(-1).type, 'overlay-hide');
});

test('連続コマンド直後のキー解放はUI描画を待たず最新の選択を確定する', async () => {
  const { api, connect, tabs } = await setup();
  api.commands.onCommand.emit('next-tab', { windowId: 10 });
  await settle();
  const { port } = connect();
  await settle();
  api.commands.onCommand.emit('next-tab', { windowId: 10 });
  port.onMessage.emit({ type: 'commit' });
  await settle();
  assert.equal(tabs.find(tab => tab.id === 3).active, true);
});

test('アイコンからも別ウィンドウを作らずページ中央のUIを開く', async () => {
  const { api, connect, opened, overlays, tabs } = await setup();
  api.action.onClicked.emit({ windowId: 10 });
  await settle();
  const { port, messages } = connect();
  await settle();
  assert.equal(messages[0].index, 0);
  assert.equal(overlays[0].type, 'overlay-show');
  port.onMessage.emit({ type: 'step', delta: 1 });
  port.onMessage.emit({ type: 'step', delta: 1 });
  await settle();
  assert.equal(opened.length, 0);
  assert.deepEqual(messages.at(-1), { type: 'selection', index: 2 });
  assert.equal(tabs.find(tab => tab.id === 1).active, true);
  port.onMessage.emit({ type: 'commit' });
  await settle();
  assert.equal(tabs.find(tab => tab.id === 3).active, true);
  assert.equal(overlays.at(-1).type, 'overlay-hide');
});

test('同じChromeウィンドウ内でのフォーカス通知ではキャンセルしない', async () => {
  const { api, connect } = await setup();
  api.commands.onCommand.emit('next-tab', { windowId: 10 });
  await settle();
  const { messages } = connect();
  await settle();
  api.windows.onFocusChanged.emit(10);
  await settle();
  assert.equal(messages.at(-1).type, 'init');
});

test('マウスで選択しても確定前はタブを切り替えず、キー解放で選択先を開く', async () => {
  const { api, connect, tabs } = await setup();
  api.commands.onCommand.emit('next-tab', { windowId: 10 });
  await settle();
  const { port, messages } = connect();
  await settle();
  port.onMessage.emit({ type: 'select', tabId: 3 });
  await settle();
  assert.deepEqual(messages.at(-1), { type: 'selection', index: 2 });
  assert.equal(tabs.find(tab => tab.id === 1).active, true);
  port.onMessage.emit({ type: 'select', tabId: 4 });
  port.onMessage.emit({ type: 'commit' });
  await settle();
  assert.equal(tabs.find(tab => tab.id === 3).active, true);
});

test('マウス選択後はその位置からキーで移動でき、クリックは指定カードを開く', async () => {
  const { api, connect, tabs } = await setup();
  api.action.onClicked.emit({ windowId: 10 });
  await settle();
  const { port, messages } = connect();
  await settle();
  port.onMessage.emit({ type: 'select', tabId: 3 });
  port.onMessage.emit({ type: 'step', delta: -1 });
  await settle();
  assert.deepEqual(messages.at(-1), { type: 'selection', index: 1 });
  port.onMessage.emit({ type: 'commit', tabId: 1 });
  await settle();
  assert.equal(tabs.find(tab => tab.id === 1).active, true);
  assert.equal(messages.at(-1).type, 'closed');
});


for (const [label, preference, expected] of [['未設定は有効', undefined, 1], ['有効設定を維持', true, 1], ['無効設定を維持', false, 0]]) {
  test(`プレビュー初期設定：${label}`, async t => {
    const scheduled = [];
    const realTimeout = globalThis.setTimeout;
    t.mock.method(globalThis, 'setTimeout', (callback, delay, ...args) => {
      if (delay === 800) { scheduled.push(callback); return { unref() {} }; }
      return realTimeout(callback, delay, ...args);
    });
    const { api, captures, tabs } = await setup({ previewConsent: preference });
    // An event arriving during preference loading must not lose the first capture.
    api.tabs.onUpdated.emit(1, { status: 'complete' }, tabs[0]);
    await settle();
    assert.equal(scheduled.length, expected);
    scheduled.forEach(callback => callback());
    await settle();
    assert.equal(captures(), expected);
  });
}

test('無効にした後は予約済みの撮影も実行せず、画像キャッシュを消す', async t => {
  const scheduled = [];
  const realTimeout = globalThis.setTimeout;
  t.mock.method(globalThis, 'setTimeout', (callback, delay, ...args) => {
    if (delay === 800) { scheduled.push(callback); return { unref() {} }; }
    return realTimeout(callback, delay, ...args);
  });
  const { api, captures, tabs, storage } = await setup();
  api.tabs.onUpdated.emit(1, { status: 'complete' }, tabs[0]);
  await settle();
  assert.equal(scheduled.length, 1);
  await api.storage.session.set({ previews: { 1: { dataUrl: 'cached' } } });
  api.storage.onChanged.emit({ previewConsent: { newValue: false } }, 'local');
  scheduled[0]();
  await settle();
  assert.equal(captures(), 0);
  assert.equal(storage().previews, undefined);
});
