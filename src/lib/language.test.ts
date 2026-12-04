import { afterEach, describe, expect, it } from 'vitest';
import { loadLanguageSetting, resolveLang, saveLanguageSetting } from './language';

afterEach(() => localStorage.clear());

describe('language', () => {
  it('follows the device: any Chinese gets Traditional Chinese', () => {
    for (const device of ['zh-TW', 'zh-Hant', 'zh-HK', 'zh-CN', 'zh', 'ZH-tw'])
      expect(resolveLang('system', device), device).toBe('zh');
    for (const device of ['en-US', 'ja-JP', 'fr', '', 'zhx'])
      expect(resolveLang('system', device), device).toBe('en');
  });

  it('uses the language picked in Settings over the device', () => {
    expect(resolveLang('en', 'zh-TW')).toBe('en');
    expect(resolveLang('zh', 'en-US')).toBe('zh');
  });

  it('remembers the choice, and System by leaving nothing saved', () => {
    expect(loadLanguageSetting()).toBe('system');
    saveLanguageSetting('zh');
    expect(loadLanguageSetting()).toBe('zh');
    saveLanguageSetting('system');
    expect(localStorage.getItem('language')).toBeNull();
    localStorage.setItem('language', 'klingon');
    expect(loadLanguageSetting()).toBe('system');
  });
});
