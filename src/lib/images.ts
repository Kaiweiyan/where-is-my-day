// Photo compression in the browser (spec: 資料模型 → Photo).

import { heicToJpeg, looksLikeHeic } from './heic';

export const PHOTO_MAX_EDGE = 1600;
export const THUMB_MAX_EDGE = 300;
const JPEG_QUALITY = 0.8;

export interface ProcessedImage {
  blob: Blob;
  thumb: Blob;
  width: number;
  height: number;
}

function fit(w: number, h: number, maxEdge: number) {
  const scale = Math.min(1, maxEdge / Math.max(w, h));
  return { width: Math.round(w * scale), height: Math.round(h * scale) };
}

interface Decoded {
  source: CanvasImageSource;
  width: number;
  height: number;
  close: () => void;
}

/** <img> decoding, for browsers whose createImageBitmap can't handle the file or the options. */
function decodeWithImg(file: Blob): Promise<Decoded> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () =>
      resolve({
        source: img,
        width: img.naturalWidth,
        height: img.naturalHeight,
        close: () => URL.revokeObjectURL(url),
      });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not decode image'));
    };
    img.src = url; // browsers apply the EXIF orientation when drawing an <img>
  });
}

async function decode(file: Blob): Promise<Decoded> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    return {
      source: bitmap,
      width: bitmap.width,
      height: bitmap.height,
      close: () => bitmap.close(),
    };
  } catch {
    return decodeWithImg(file);
  }
}

/** Native decoding first; HEIC / HEIF the browser can't read goes through heic-to. */
async function decodeAny(file: Blob): Promise<Decoded> {
  try {
    const image = await decode(file);
    if (image.width && image.height) return image;
    image.close();
  } catch {
    // fall through
  }
  if (await looksLikeHeic(file)) return decode(await heicToJpeg(file));
  throw new Error('Could not decode image');
}

function encode(source: CanvasImageSource, width: number, height: number): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.reject(new Error('Canvas 2D is not available'));
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, width, height);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Could not encode image'))),
      'image/jpeg',
      JPEG_QUALITY,
    ),
  );
}

/**
 * Decodes (honoring EXIF orientation), resizes, and re-encodes a picked image as JPEG.
 * Uses createImageBitmap when it works, else an <img> (older Safari).
 */
export async function processImage(file: Blob): Promise<ProcessedImage> {
  const image = await decodeAny(file);
  try {
    const full = fit(image.width, image.height, PHOTO_MAX_EDGE);
    const small = fit(image.width, image.height, THUMB_MAX_EDGE);
    const [blob, thumb] = await Promise.all([
      encode(image.source, full.width, full.height),
      encode(image.source, small.width, small.height),
    ]);
    return { blob, thumb, ...full };
  } finally {
    image.close();
  }
}
