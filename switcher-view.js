import { bindSwitcherInput, bindCardActivation } from './switcher-input.js';
import { message as text } from './i18n.js';
import { switcherPanelWidth } from './window-layout.js';

// Decode previews together before revealing the UI. A slow/broken image uses
// its existing placeholder for this opening instead of popping in later.
export async function preparePreviews(images, timeoutMs = 120) {
  const pending = new Set(images);
  let timer;
  try {
    await Promise.race([
      Promise.all(images.map(async image => {
        try { await image.decode(); }
        catch { image.remove(); }
        finally { pending.delete(image); }
      })),
      new Promise(resolve => { timer = setTimeout(resolve, timeoutMs); })
    ]);
    for (const image of pending) image.remove();
  } finally { clearTimeout(timer); }
}

export function mountSwitcher({ send, faviconUrl, close, surface = 'overlay' }) {
  document.body.classList.add(surface);
  const list = document.querySelector('#tabs');
  const status = document.querySelector('#status');
  let items = [];
  let index = 0;
  let ready = false;
  let commitWhenReady = false;
  let committing = false;
  let active = true;
  let selectedCard = null;
  let renderGeneration = 0;
  let imagesReady = false;
  function reveal() {
    if (!active || committing || !imagesReady) return;
    document.body.classList.remove('loading');
    document.body.classList.add('is-ready');
  }
  function displayShortcut(shortcut) {
    const mac = /Mac|iPhone|iPad/.test(globalThis.navigator?.platform || '');
    return shortcut
      .replace(/MacCtrl|Ctrl/g, '⌃')
      .replace(/Alt|Option/g, mac ? '⌥' : 'Alt')
      .replace(/Shift/g, '⇧')
      .replaceAll('+', '');
  }
  function layout() {
    const container = document.querySelector('.switcher');
    if (surface === 'overlay') container.style.width = `${switcherPanelWidth(window.innerWidth, items.length)}px`;
    else container.style.maxWidth = `${Math.max(1, items.length) * 250 + 36}px`;
  }
  window.addEventListener('resize', () => { if (ready) { layout(); select(true); } });

  function host(url) {
    try { return new URL(url).hostname.replace(/^www\./, '') || 'Chrome'; }
    catch { return text('tab'); }
  }
  function icon(tab) {
    const wrapper = document.createElement('span');
    wrapper.className = 'favicon';
    wrapper.setAttribute('aria-hidden', 'true');
    const fallback = () => {
      wrapper.replaceChildren();
      wrapper.classList.add('letter');
      wrapper.textContent = host(tab.url).slice(0, 1).toUpperCase();
    };
    const src = faviconUrl(tab.url);
    if (!src) fallback();
    else {
      const image = document.createElement('img');
      image.alt = '';
      image.src = src;
      image.addEventListener('error', fallback, { once: true });
      wrapper.append(image);
    }
    return wrapper;
  }
  function select(forceScroll = false) {
    const selected = list.children[index];
    if (selected === selectedCard && !forceScroll) return;
    if (selected !== selectedCard) {
      selectedCard?.setAttribute('aria-selected', 'false');
      selected?.setAttribute('aria-selected', 'true');
      selectedCard = selected;
      if (selected) list.setAttribute('aria-activedescendant', selected.id);
    }
    // Only the narrow-screen flex layout can overflow horizontally.
    // Avoid forcing layout through scrollIntoView on every desktop selection.
    if (selected && window.innerWidth <= 650) {
      selected.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    }
  }
  function render() {
    const previews = [];
    selectedCard = null;
    list.replaceChildren();
    list.style.setProperty('--tab-count', Math.max(1, items.length));
    // Keep one/two-tab panels from growing to the width of five cards.
    layout();
    items.forEach((tab, position) => {
      const card = document.createElement('div');
      card.className = 'tab';
      card.id = `tab-${tab.id}`;
      card.setAttribute('role', 'option');
      card.setAttribute('aria-selected', 'false');
      card.setAttribute('aria-label', `${tab.title}${tab.active ? text('currentTab') : ''}`);
      card.title = tab.title;
      const thumbnail = document.createElement('div');
      thumbnail.className = 'thumbnail';
      thumbnail.setAttribute('aria-hidden', 'true');
      const placeholder = document.createElement('div');
      placeholder.className = 'placeholder';
      const domain = document.createElement('span');
      domain.className = 'placeholder-domain';
      domain.textContent = host(tab.url);
      placeholder.append(icon(tab), domain);
      thumbnail.append(placeholder);
      if (tab.preview) {
        const preview = document.createElement('img');
        preview.className = 'preview';
        preview.decoding = 'async';
        preview.src = tab.preview;
        preview.alt = '';
        preview.addEventListener('error', () => preview.remove(), { once: true });
        thumbnail.append(preview);
        previews.push(preview);
      }
      const caption = document.createElement('div');
      caption.className = 'caption';
      const title = document.createElement('span');
      title.className = 'title';
      title.textContent = tab.title;
      caption.append(icon(tab), title);
      card.append(thumbnail, caption);
      // React to movement, so opening beneath a stationary cursor does not
      // replace the keyboard selection.
      card.addEventListener('pointermove', event => {
        if (!active || !ready || committing || event.pointerType === 'touch' ||
            (!event.movementX && !event.movementY) || index === position) return;
        index = position;
        select();
        send({ type: 'select', tabId: tab.id });
      });
      bindCardActivation(card, () => {
        if (!active || committing) return;
        index = position; select(); commit(tab.id);
      });
      list.append(card);
    });
    select();
    return previews;
  }
  function commit(tabId) {
    if (!ready) { commitWhenReady = true; return; }
    if (committing || !items[index]) return;
    committing = true;
    // Keyboard release uses the worker's latest selection, including commands
    // still in flight. A pointer click explicitly names the clicked card.
    send(tabId === undefined ? { type: 'commit' } : { type: 'commit', tabId });
  }
  function cancel() { send({ type: 'cancel' }); }
  bindSwitcherInput({ target: document, step: delta => send({ type: 'step', delta }),
    commit: () => commit(), cancel, isActive: () => active && !committing });
  document.body.addEventListener('click', event => { if (event.target === document.body) cancel(); });
  window.addEventListener('blur', () => {
    // A frame can blur on startup before it has received focus; do not cancel init.
    if (active && ready && !committing) cancel();
  });
  document.querySelector('#shortcuts').addEventListener('click', () => send({ type: 'settings' }));
  return {
    receive(message) {
      if (message.type === 'init') {
        const generation = ++renderGeneration;
        imagesReady = false;
        document.body.classList.remove('is-ready');
        document.body.classList.add('loading');
        active = true;
        committing = false;
        items = message.items;
        index = message.index;
        ready = true;
        const nextShortcut = message.nextShortcut || message.expectedNextShortcut;
        document.querySelector('#next-shortcut-label').textContent = displayShortcut(nextShortcut);
        status.textContent = message.missingRequiredShortcut
          ? text('nextShortcutMissing', displayShortcut(message.expectedNextShortcut))
          : message.missingReverseShortcut
            ? text('previousShortcutMissing', displayShortcut(message.expectedPreviousShortcut))
            : items.length < 2 ? text('openAnotherTab') : '';
        const previews = render();
        preparePreviews(previews).then(() => {
          if (generation !== renderGeneration) return;
          imagesReady = true;
          reveal();
        });
        list.focus({ preventScroll: true });
        if (commitWhenReady) { commitWhenReady = false; commit(); }
      } else if (message.type === 'selection') { index = message.index; select(); }
      else if (message.type === 'closed') { active = false; close(); }
      else if (message.type === 'error') {
        committing = false;
        status.textContent = text('openTabFailed');
        reveal();
      }
    }
  };
}
