// Text lives in _locales. The page previews and unit tests run without chrome.i18n,
// where the key itself is returned.
export function message(key, ...substitutions) {
  return globalThis.chrome?.i18n?.getMessage(key, substitutions) || key;
}

export function localizePage(root = document) {
  root.documentElement.lang = message('htmlLang');
  for (const element of root.querySelectorAll('[data-i18n]')) element.textContent = message(element.dataset.i18n);
  for (const element of root.querySelectorAll('[data-i18n-label]')) element.setAttribute('aria-label', message(element.dataset.i18nLabel));
}
