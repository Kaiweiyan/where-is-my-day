// Which browser / device we run on, for install instructions and iPhone-specific behaviour.

export type InstallPlatform = 'ios' | 'mac-safari' | 'android' | 'desktop';

interface Env {
  userAgent: string;
  platform: string;
  maxTouchPoints: number;
}

const currentEnv = (): Env => ({
  userAgent: navigator.userAgent,
  platform: navigator.platform,
  maxTouchPoints: navigator.maxTouchPoints ?? 0,
});

/** iPhone, iPod, or iPad (iPadOS reports itself as a Mac, but has a touch screen). */
export const isIOS = (env: Env = currentEnv()) =>
  /iPhone|iPad|iPod/.test(env.userAgent) || (env.platform === 'MacIntel' && env.maxTouchPoints > 1);

/** Safari's own engine on a Mac (Chrome, Edge, and Firefox also say "Safari" in their UA). */
const isMacSafari = (env: Env) =>
  /Macintosh/.test(env.userAgent) &&
  /Safari/.test(env.userAgent) &&
  !/Chrome|Chromium|CriOS|Edg|Firefox|FxiOS|OPR/.test(env.userAgent);

export function installPlatform(env: Env = currentEnv()): InstallPlatform {
  if (isIOS(env)) return 'ios';
  if (isMacSafari(env)) return 'mac-safari';
  if (/Android/.test(env.userAgent)) return 'android';
  return 'desktop';
}

/** Running as an installed app rather than in a browser tab. */
export function isStandalone(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true || nav.standalone === true
  );
}

/**
 * iPhone and iPad zoom the page in when an input with text under 16px is focused. Adding
 * maximum-scale=1 to the viewport stops that; iOS still lets people pinch to zoom, but Android
 * would not, so it is only added on iOS (spec: PWA).
 */
export function preventIOSFocusZoom(doc: Document = document, env: Env = currentEnv()): void {
  if (!isIOS(env)) return;
  const meta = doc.querySelector<HTMLMetaElement>('meta[name="viewport"]');
  if (meta && !/maximum-scale/.test(meta.content)) meta.content += ', maximum-scale=1';
}
