import { remember, recentTabs, move } from './mru.js';
import { createPreviewCapture } from './previews.js';
import { shortcutStatus } from './shortcuts.js';
import { message as text } from './i18n.js';

let queue = Promise.resolve();
const enqueue = task => {
  const result = queue.then(task);
  queue = result.catch(error => console.error('ikiki:', error));
  return result;
};
const sessions = new Map();
let previewEnabled = false;
const capture = createPreviewCapture(windowId => !previewEnabled || sessions.has(windowId), undefined, enqueue);

async function loadPreviewPreference() {
  const { previewConsent } = await chrome.storage.local.get('previewConsent');
  previewEnabled = previewConsent !== false;
}

function schedulePreview(tabId, windowId) {
  previewReady.then(() => {
    if (previewEnabled) capture.schedule(tabId, windowId);
  });
}

const previewReady = loadPreviewPreference().catch(error => console.error('ikiki:', error));
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local' || !changes.previewConsent) return;
  previewEnabled = changes.previewConsent.newValue !== false;
  if (!previewEnabled) enqueue(() => chrome.storage.session.remove('previews'));
});
const notify = (session, message) => {
  try { session.port?.postMessage(message); } catch { /* UI already closed. */ }
};

async function record(tabId, windowId) {
  const { histories = {} } = await chrome.storage.session.get('histories');
  histories[windowId] = remember(histories[windowId] || [], tabId);
  await chrome.storage.session.set({ histories });
}

async function closeSession(session) {
  if (sessions.get(session.windowId) !== session) return;
  sessions.delete(session.windowId);
  notify(session, { type: 'closed' });
  await chrome.tabs.sendMessage(session.sourceTabId, {
    type: 'overlay-hide', sessionId: session.id
  }, { frameId: 0 }).catch(() => {});
  if (session.surface === 'popup') {
    await chrome.action.setPopup({ tabId: session.sourceTabId, popup: '' }).catch(() => {});
  }
}

chrome.tabs.onActivated.addListener(({ tabId, windowId }) => {
  enqueue(async () => {
    const session = sessions.get(windowId);
    if (session && session.sourceTabId !== tabId) await closeSession(session);
    await record(tabId, windowId);
  });
  schedulePreview(tabId, windowId);
});
chrome.tabs.onUpdated.addListener((tabId, change, tab) => {
  if (change.url) enqueue(async () => {
    const { previews = {} } = await chrome.storage.session.get('previews');
    delete previews[tabId];
    await chrome.storage.session.set({ previews });
    const session = sessions.get(tab.windowId);
    if (session?.sourceTabId === tabId) await closeSession(session);
  });
  if (tab.active && (change.status === 'complete' || change.url)) schedulePreview(tabId, tab.windowId);
});

async function forget(tabId) {
  for (const session of sessions.values()) {
    if (session.items.some(tab => tab.id === tabId)) await closeSession(session);
  }
  const { histories = {}, previews = {} } = await chrome.storage.session.get(['histories', 'previews']);
  for (const id of Object.keys(histories)) histories[id] = histories[id].filter(value => value !== tabId);
  delete previews[tabId];
  await chrome.storage.session.set({ histories, previews });
}
chrome.tabs.onRemoved.addListener(tabId => enqueue(() => forget(tabId)));
chrome.tabs.onDetached.addListener(tabId => enqueue(() => forget(tabId)));
chrome.tabs.onAttached.addListener(tabId => enqueue(async () => {
  const tab = await chrome.tabs.get(tabId);
  if (tab.active) { await record(tab.id, tab.windowId); schedulePreview(tab.id, tab.windowId); }
}));
chrome.windows.onRemoved.addListener(windowId => enqueue(async () => {
  capture.cancel(windowId);
  const session = sessions.get(windowId);
  if (session) await closeSession(session);
  const { histories = {}, previews = {} } = await chrome.storage.session.get(['histories', 'previews']);
  delete histories[windowId];
  for (const [id, preview] of Object.entries(previews)) if (preview.windowId === windowId) delete previews[id];
  await chrome.storage.session.set({ histories, previews });
}));
chrome.windows.onFocusChanged.addListener(windowId => {
  const check = () => enqueue(async () => {
    if (!sessions.size) return;
    const focused = await chrome.windows.getLastFocused();
    for (const session of sessions.values()) {
      if (!focused.focused || focused.id !== session.windowId) {
        await closeSession(session);
      }
    }
  });
  if (windowId === chrome.windows.WINDOW_ID_NONE) {
    const timer = setTimeout(check, 120);
    timer.unref?.();
  } else check();
});

async function createSession(windowId, delta, startedAt) {
  const [tabs, { histories = {}, previews = {} }] = await Promise.all([
    chrome.tabs.query({ windowId }),
    chrome.storage.session.get(['histories', 'previews'])
  ]);
  const items = recentTabs(tabs, histories[windowId] || []).map(tab => ({
    id: tab.id, title: tab.title || text('untitledTab'), url: tab.url || tab.pendingUrl || '', active: tab.active,
    preview: previews[tab.id]?.url === tab.url ? previews[tab.id].dataUrl : null
  }));
  if (!items.length) return null;
  const session = { id: crypto.randomUUID(), windowId, sourceTabId: items[0].id,
    items, index: move(0, delta, items.length), startedAt, surface: 'overlay', port: null };
  sessions.set(windowId, session);
  capture.cancel(windowId);
  return session;
}

function step(session, delta) {
  session.index = move(session.index, delta, session.items.length);
  notify(session, { type: 'selection', index: session.index });
}

async function commit(session, tabId = session.items[session.index]?.id) {
  if (!session.items.some(tab => tab.id === tabId)) return;
  const [source, target] = await Promise.all([
    chrome.tabs.get(session.sourceTabId), chrome.tabs.get(tabId)
  ]);
  if (!source.active || target.windowId !== session.windowId) { await closeSession(session); return; }
  await closeSession(session);
  await chrome.tabs.update(tabId, { active: true });
}

async function openFallback(session) {
  if (sessions.get(session.windowId) !== session) return;
  await chrome.tabs.sendMessage(session.sourceTabId, {
    type: 'overlay-hide', sessionId: session.id
  }, { frameId: 0 }).catch(() => {});
  session.surface = 'popup';
  try {
    await chrome.action.setPopup({ tabId: session.sourceTabId,
      popup: `popup.html?surface=popup&session=${encodeURIComponent(session.id)}` });
    await chrome.action.openPopup({ windowId: session.windowId });
  } catch (error) { await closeSession(session); throw error; }
}

function openSwitcher(delta, tab, startedAt = Date.now()) {
  return enqueue(async () => {
    const windowId = tab?.windowId ?? (await chrome.windows.getLastFocused()).id;
    const existing = sessions.get(windowId);
    if (existing && (existing.port || startedAt - existing.startedAt < 5000)) { step(existing, delta); return; }
    if (existing) await closeSession(existing);
    const session = await createSession(windowId, delta, startedAt);
    if (!session) return;
    try {
      const message = { type: 'overlay-show', sessionId: session.id, startedAt,
        commitOnEarlyRelease: delta !== 0 };
      let response = null;
      try {
        response = await chrome.tabs.sendMessage(session.sourceTabId, message, { frameId: 0 });
      } catch {
        await chrome.scripting.executeScript({ target: { tabId: session.sourceTabId }, files: ['overlay.js'] });
        response = await chrome.tabs.sendMessage(session.sourceTabId, message, { frameId: 0 });
      }
      if (!response?.ok) throw new Error('Overlay unavailable');
      if (delta !== 0 && response?.released) { await commit(session); return; }
      const timer = setTimeout(() => enqueue(async () => {
        if (sessions.get(windowId) === session && !session.port) await openFallback(session);
      }), 2000);
      timer.unref?.();
    } catch { await openFallback(session); }
  });
}

chrome.commands.onCommand.addListener((command, tab) => {
  if (!['next-tab', 'previous-tab'].includes(command)) return;
  openSwitcher(command === 'next-tab' ? 1 : -1, tab);
});
chrome.action.onClicked.addListener(tab => openSwitcher(0, tab));

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (!sender.tab || sender.frameId !== 0) return;
  if (!['overlay-release', 'overlay-step', 'overlay-cancel'].includes(message.type)) return;
  enqueue(async () => {
    const session = sessions.get(sender.tab.windowId);
    if (!session || session.id !== message.sessionId || session.sourceTabId !== sender.tab.id) return;
    if (message.type === 'overlay-release') await commit(session);
    else if (message.type === 'overlay-cancel') await closeSession(session);
    else if ([1, -1].includes(message.delta)) step(session, message.delta);
  }).then(() => respond({ ok: true }), () => respond({ ok: false }));
  return true;
});

chrome.runtime.onConnect.addListener(port => {
  if (port.name !== 'switcher' || !port.sender?.url?.startsWith(chrome.runtime.getURL('popup.html'))) return;
  let session;
  let disconnected = false;
  port.onDisconnect.addListener(() => {
    disconnected = true;
    enqueue(async () => { if (session?.port === port) await closeSession(session); });
  });
  port.onMessage.addListener(message => {
    enqueue(async () => {
      if (disconnected) return;
      if (message.type === 'init') {
        if (session) return;
        session = [...sessions.values()].find(value => value.id === message.sessionId);
        const validSurface = session && (session.surface === 'overlay'
          ? port.sender.tab?.id === session.sourceTabId
          : !port.sender.tab);
        if (!validSurface) {
          session = null; port.postMessage({ type: 'closed' }); return;
        }
        session.port = port;
        const [commands, platform] = await Promise.all([
          chrome.commands.getAll(), chrome.runtime.getPlatformInfo()
        ]);
        port.postMessage({ type: 'init', items: session.items, index: session.index,
          ...shortcutStatus(commands, platform.os) });
      } else if (session && sessions.get(session.windowId) === session) {
        if (message.type === 'step' && [1, -1].includes(message.delta)) step(session, message.delta);
        else if (message.type === 'select') {
          const index = session.items.findIndex(tab => tab.id === message.tabId);
          if (index !== -1) {
            session.index = index;
            notify(session, { type: 'selection', index });
          }
        }
        else if (message.type === 'commit') await commit(session, message.tabId);
        else if (message.type === 'cancel') await closeSession(session);
        else if (message.type === 'settings') {
          await closeSession(session);
          await chrome.tabs.create({ windowId: session.windowId, url: 'chrome://extensions/shortcuts' });
          await chrome.windows.update(session.windowId, { focused: true });
        }
      }
    }).catch(error => {
      try { port.postMessage({ type: 'error', message: error.message }); } catch { /* UI closed. */ }
    });
  });
});
