// Photo compression in the browser (spec: 資料模型 → Photo).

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

function encode(source: ImageBitmap, width: number, height: number): Promise<Blob> {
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

/** Decodes (honoring EXIF orientation), resizes, and re-encodes a picked image as JPEG. */
export async function processImage(file: Blob): Promise<ProcessedImage> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  try {
    const full = fit(bitmap.width, bitmap.height, PHOTO_MAX_EDGE);
    const small = fit(bitmap.width, bitmap.height, THUMB_MAX_EDGE);
    const [blob, thumb] = await Promise.all([
      encode(bitmap, full.width, full.height),
      encode(bitmap, small.width, small.height),
    ]);
    return { blob, thumb, ...full };
  } finally {
    bitmap.close();
  }
}
