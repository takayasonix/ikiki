(() => {
  if (globalThis.__ikikiContentOverlayV3) return;
  globalThis.__ikikiContentOverlayV3 = true;
  let host = null;
  let frame = null;
  let previousFocus = null;
  let sessionId = null;
  let lastModifierRelease = 0;

  function send(type, extra = {}) {
    chrome.runtime.sendMessage({ type, sessionId, ...extra }).catch(() => {});
  }
  function hide() {
    const focus = previousFocus;
    host?.remove();
    host = frame = previousFocus = sessionId = null;
    if (focus?.isConnected && document.hasFocus()) focus.focus?.({ preventScroll: true });
  }
  document.addEventListener('keyup', event => {
    const released = ['Alt', 'Control'].includes(event.key) ||
      ['AltLeft', 'AltRight', 'ControlLeft', 'ControlRight'].includes(event.code);
    if (!released) return;
    lastModifierRelease = Date.now();
    if (sessionId) {
      event.preventDefault();
      event.stopImmediatePropagation();
      send('overlay-release');
    }
  }, true);
  document.addEventListener('keydown', event => {
    if (!sessionId || event.metaKey || event.ctrlKey || event.isComposing) return;
    if (['Escape', 'Enter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.key === 'Escape') { send('overlay-cancel'); hide(); }
      else if (event.key === 'Enter') send('overlay-release');
      else send('overlay-step', { delta: ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 1 });
    }
  }, true);
  window.addEventListener('pagehide', hide);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && sessionId) { send('overlay-cancel'); hide(); }
  });
  window.addEventListener('message', event => {
    if (event.source === frame?.contentWindow &&
        event.origin === chrome.runtime.getURL('').replace(/\/$/, '') &&
        event.data?.type === 'ikiki-close-overlay') hide();
  });
  chrome.runtime.onMessage.addListener((message, _sender, respond) => {
    if (message.type === 'overlay-hide') {
      if (message.sessionId === sessionId) hide();
      respond({ ok: true });
      return;
    }
    if (message.type !== 'overlay-show') return;
    hide();
    sessionId = message.sessionId;
    previousFocus = document.activeElement;
    host = document.createElement('div');
    host.setAttribute('popover', 'manual');
    // Top layer + viewport sizing excludes the browser's toolbar/sidebar and
    // stays centered even when the page is scrolled or has transformed parents.
    host.style.cssText = 'all:initial!important;position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;margin:0!important;padding:0!important;border:0!important;max-width:none!important;max-height:none!important;background:transparent!important;overflow:hidden!important;z-index:2147483647!important;';
    const shadow = host.attachShadow({ mode: 'closed' });
    const style = document.createElement('style');
    style.textContent = ':host::backdrop { background: transparent; } iframe { display:block; width:100%; height:100%; border:0; background:transparent; color-scheme:light; }';
    frame = document.createElement('iframe');
    frame.title = chrome.i18n.getMessage('recentTabs');
    frame.src = chrome.runtime.getURL(`popup.html?surface=overlay&session=${encodeURIComponent(sessionId)}`);
    frame.addEventListener('load', () => frame?.focus(), { once: true });
    shadow.append(style, frame);
    (document.fullscreenElement || document.documentElement).append(host);
    try { host.showPopover(); } catch { /* Fixed-position fallback. */ }
    respond({ ok: true, released: lastModifierRelease >= message.startedAt });
  });
})();
