// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { looksLikeHeic } from './heic';

const withHeader = (brand: string) =>
  new Blob([new Uint8Array([0, 0, 0, 0x1c]), `ftyp${brand}`, 'rest of file']);

describe('looksLikeHeic', () => {
  it('recognises HEIC by name, type, or file header', async () => {
    expect(await looksLikeHeic(new File(['x'], 'IMG_0001.HEIC'))).toBe(true);
    expect(await looksLikeHeic(new Blob(['x'], { type: 'image/heif' }))).toBe(true);
    expect(await looksLikeHeic(withHeader('heic'))).toBe(true);
    expect(await looksLikeHeic(withHeader('mif1'))).toBe(true);
  });

  it('leaves other images alone', async () => {
    expect(await looksLikeHeic(new File(['x'], 'photo.jpg', { type: 'image/jpeg' }))).toBe(false);
    expect(await looksLikeHeic(withHeader('avif'))).toBe(false);
    expect(await looksLikeHeic(new Blob(['tiny']))).toBe(false);
  });
});
