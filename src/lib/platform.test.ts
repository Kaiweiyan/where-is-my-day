import { describe, expect, it } from 'vitest';
import { installPlatform, isIOS, preventIOSFocusZoom } from './platform';

const env = (userAgent: string, platform = '', maxTouchPoints = 0) => ({
  userAgent,
  platform,
  maxTouchPoints,
});

const UA = {
  iphone:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  iphoneChrome:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1',
  macSafari:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
  macChrome:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
  android:
    'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36',
  windowsEdge:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 Edg/131.0',
};

describe('installPlatform', () => {
  it('tells the platforms apart', () => {
    expect(installPlatform(env(UA.iphone))).toBe('ios');
    expect(installPlatform(env(UA.iphoneChrome))).toBe('ios');
    expect(installPlatform(env(UA.macSafari, 'MacIntel'))).toBe('mac-safari');
    expect(installPlatform(env(UA.macChrome, 'MacIntel'))).toBe('desktop');
    expect(installPlatform(env(UA.android))).toBe('android');
    expect(installPlatform(env(UA.windowsEdge, 'Win32'))).toBe('desktop');
  });

  it('treats an iPad, which reports itself as a Mac, as iOS', () => {
    expect(isIOS(env(UA.macSafari, 'MacIntel', 5))).toBe(true);
    expect(installPlatform(env(UA.macSafari, 'MacIntel', 5))).toBe('ios');
  });
});

describe('preventIOSFocusZoom', () => {
  const page = () => {
    const doc = document.implementation.createHTMLDocument();
    doc.head.innerHTML =
      '<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />';
    return doc;
  };
  const viewport = (doc: Document) =>
    doc.querySelector<HTMLMetaElement>('meta[name="viewport"]')!.content;

  it('stops the focus zoom on iPhone and iPad, once', () => {
    for (const e of [env(UA.iphone), env(UA.macSafari, 'MacIntel', 5)]) {
      const doc = page();
      preventIOSFocusZoom(doc, e);
      preventIOSFocusZoom(doc, e);
      expect(viewport(doc)).toBe(
        'width=device-width, initial-scale=1.0, viewport-fit=cover, maximum-scale=1',
      );
    }
  });

  it('leaves Android and computers alone, so pinch zoom keeps working there', () => {
    for (const e of [env(UA.android), env(UA.macSafari, 'MacIntel', 0)]) {
      const doc = page();
      preventIOSFocusZoom(doc, e);
      expect(viewport(doc)).not.toContain('maximum-scale');
    }
  });
});
