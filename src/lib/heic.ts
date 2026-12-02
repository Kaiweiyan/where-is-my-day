// HEIC / HEIF (iPhone photos) for browsers that can't decode them (spec: 編輯頁 → 照片).
// heic-to (libheif, LGPL-3.0) is ~3 MB, so it is a separate file loaded on first use. A `?url`
// asset is named after its content only, so a window opened before a deploy can still fetch it.
import heicToUrl from '../../node_modules/heic-to/dist/iife/heic-to.js?url';

interface HeicTo {
  (options: { blob: Blob; type: string; quality?: number }): Promise<Blob>;
}

declare global {
  interface Window {
    HeicTo?: HeicTo;
  }
}

/** The decoder couldn't be loaded, almost always because the device is offline. */
export class HeicUnavailableError extends Error {}

const HEIC_BRANDS = new Set([
  'heic',
  'heix',
  'hevc',
  'hevx',
  'heim',
  'heis',
  'hevm',
  'hevs',
  'mif1',
  'msf1',
]);

/** By file name, type, or the brand in the file header ("ftyp" box). */
export async function looksLikeHeic(file: Blob & { name?: string }): Promise<boolean> {
  if (/\.(heic|heif)$/i.test(file.name ?? '') || /^image\/hei[cf]/.test(file.type)) return true;
  try {
    const head = new Uint8Array(await file.slice(4, 12).arrayBuffer());
    const text = String.fromCharCode(...head);
    return text.startsWith('ftyp') && HEIC_BRANDS.has(text.slice(4).trim());
  } catch {
    return false;
  }
}

let loading: Promise<HeicTo> | null = null;

function loadHeicTo(): Promise<HeicTo> {
  if (window.HeicTo) return Promise.resolve(window.HeicTo);
  loading ??= new Promise<HeicTo>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = heicToUrl;
    script.async = true;
    script.onload = () =>
      window.HeicTo ? resolve(window.HeicTo) : reject(new HeicUnavailableError('no HeicTo'));
    script.onerror = () => {
      loading = null; // allow another try, e.g. once back online
      script.remove();
      reject(new HeicUnavailableError('could not load the HEIC decoder'));
    };
    document.head.append(script);
  });
  return loading;
}

/** Converts a HEIC / HEIF file to a JPEG the browser can decode. */
export async function heicToJpeg(file: Blob): Promise<Blob> {
  const heicTo = await loadHeicTo();
  return heicTo({ blob: file, type: 'image/jpeg', quality: 0.92 });
}
