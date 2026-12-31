import { localizePage, message } from './i18n.js';

localizePage();
document.body.hidden = false;

const enable = document.querySelector('#enable');
const disable = document.querySelector('#disable');
const status = document.querySelector('#status');

function render(value) {
  const enabled = value !== false;
  enable.setAttribute('aria-pressed', String(enabled));
  disable.setAttribute('aria-pressed', String(!enabled));
  status.textContent = enabled
    ? message('previewsOn')
    : message('previewsOff');
}

async function setPreference(value) {
  enable.disabled = disable.disabled = true;
  await chrome.storage.local.set({ previewConsent: value });
  if (!value) await chrome.storage.session.remove('previews');
  render(value);
  enable.disabled = disable.disabled = false;
}

enable.addEventListener('click', () => setPreference(true));
disable.addEventListener('click', () => setPreference(false));
chrome.storage.local.get('previewConsent').then(({ previewConsent }) => render(previewConsent));
