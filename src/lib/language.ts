// Interface language (spec: 介面語言). It is picked once when the app starts; changing it in
// Settings saves the choice and reloads the app, so no text has to be swapped while running.

export type Lang = 'en' | 'zh';
export type LanguageSetting = 'system' | Lang;

export const LANGUAGE_SETTINGS: LanguageSetting[] = ['system', 'en', 'zh'];

const KEY = 'language';

export function loadLanguageSetting(): LanguageSetting {
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'en' || v === 'zh') return v;
  } catch {
    // storage blocked: follow the device
  }
  return 'system';
}

export function saveLanguageSetting(setting: LanguageSetting): void {
  try {
    if (setting === 'system') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, setting);
  } catch {
    // storage blocked: the choice lasts until the reload only
  }
}

/** The device's first language, e.g. 'zh-TW'. */
function deviceLanguage(): string {
  if (typeof navigator === 'undefined') return '';
  return navigator.languages?.[0] ?? navigator.language ?? '';
}

/** System follows the device: any Chinese gets Traditional Chinese, everything else English. */
export function resolveLang(setting: LanguageSetting, device = deviceLanguage()): Lang {
  if (setting !== 'system') return setting;
  return /^zh\b/i.test(device) ? 'zh' : 'en';
}

/** The language the app is showing. */
export const lang: Lang = resolveLang(loadLanguageSetting());

/** Marks the page with its language, so screen readers and fonts pick the right one. */
export function applyLanguage(doc: Document = document): void {
  doc.documentElement.lang = lang === 'zh' ? 'zh-Hant-TW' : 'en';
}

/** Saves the choice and restarts the app in that language. */
export function changeLanguage(setting: LanguageSetting): void {
  saveLanguageSetting(setting);
  if (resolveLang(setting) !== lang) window.location.reload();
}
