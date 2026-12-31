import { localizePage } from './i18n.js';
import { mountSwitcher } from './switcher-view.js';

localizePage();

const params = new URLSearchParams(location.search);
const surface = params.get('surface') === 'overlay' ? 'overlay' : 'popup';
const port = chrome.runtime.connect({ name: 'switcher' });
let closed = false;
const heartbeat = setInterval(() => {
  if (!closed) port.postMessage({ type: 'keepalive' });
}, 20_000);
const view = mountSwitcher({
  surface,
  faviconUrl(pageUrl) {
    const url = new URL(chrome.runtime.getURL('/_favicon/'));
    url.searchParams.set('pageUrl', pageUrl);
    url.searchParams.set('size', '64');
    return url.href;
  },
  send(message) {
    if (closed) return;
    port.postMessage(message);
  },
  close() {
    closed = true;
    clearInterval(heartbeat);
    document.body.style.visibility = 'hidden';
    if (surface === 'popup') window.close();
    else parent.postMessage({ type: 'ikiki-close-overlay' }, '*');
  }
});
port.onMessage.addListener(view.receive);
port.onDisconnect.addListener(() => {
  if (!closed) view.receive({ type: 'closed' });
});
port.postMessage({ type: 'init', sessionId: params.get('session') });
