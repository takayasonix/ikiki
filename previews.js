// Capture only the visible tab. Cached thumbnails never leave session storage.
export function prunePreviews(previews, maxBytes = 2_000_000, limit = 24) {
  let bytes = 0;
  return Object.fromEntries(Object.entries(previews)
    .sort((a, b) => b[1].capturedAt - a[1].capturedAt)
    .filter(([, value], index) => {
      bytes += JSON.stringify(value).length * 2;
      return index < limit && bytes <= maxBytes;
    }));
}

async function thumbnail(dataUrl) {
  const bitmap = await createImageBitmap(await (await fetch(dataUrl)).blob());
  try {
    const width = Math.min(448, bitmap.width);
    const height = Math.round(bitmap.height * width / bitmap.width);
    const canvas = new OffscreenCanvas(width, height);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, width, height);
    const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.65 });
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return `data:image/jpeg;base64,${btoa(binary)}`;
  } finally { bitmap.close(); }
}

export function createPreviewCapture(isSwitching, compress = thumbnail, persist = task => task()) {
  const timers = new Map();
  let captureQueue = Promise.resolve();
  let lastCapture = 0;

  async function capture(tabId, windowId) {
    if (isSwitching(windowId) || Date.now() - lastCapture < 600) return;
    const before = await chrome.tabs.get(tabId);
    const window = await chrome.windows.get(windowId);
    if (!before.active || !window.focused || before.incognito || !/^https?:/.test(before.url || '')) return;
    if (isSwitching(windowId)) return;
    lastCapture = Date.now();
    const image = await chrome.tabs.captureVisibleTab(windowId, { format: 'jpeg', quality: 65 });
    // Capture cannot be aborted, but avoid decoding/resizing once UI opens.
    if (isSwitching(windowId)) return;
    const dataUrl = await compress(image);
    await persist(async () => {
      const after = await chrome.tabs.get(tabId);
      // Serialize with tab removal/navigation so a late capture cannot restore
      // an old cache entry after it has been cleared.
      if (!after.active || after.url !== before.url || after.windowId !== windowId || isSwitching(windowId)) return;
      const { previews = {} } = await chrome.storage.session.get('previews');
      previews[tabId] = { dataUrl, url: before.url, windowId, capturedAt: Date.now() };
      await chrome.storage.session.set({ previews: prunePreviews(previews) });
    });
  }

  function schedule(tabId, windowId) {
    clearTimeout(timers.get(windowId));
    const timer = setTimeout(() => {
      timers.delete(windowId);
      captureQueue = captureQueue.then(() => capture(tabId, windowId)).catch(() => {
        // Site access denied, a closed tab, or protected content: use the favicon.
      });
    }, 800);
    timer.unref?.();
    timers.set(windowId, timer);
  }
  function cancel(windowId) {
    clearTimeout(timers.get(windowId));
    timers.delete(windowId);
  }
  return { schedule, cancel, capture };
}
