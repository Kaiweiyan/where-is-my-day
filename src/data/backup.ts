// Export / import of the whole diary as a .zip (spec: 匯出 / 匯入).
// Works on bytes rather than Blobs so it runs the same in browsers and tests.

// A static import on purpose: a separately loaded chunk is renamed on every deploy, and a window
// opened before an update could no longer fetch it (spec: 匯出 / 匯入).
import JSZip from 'jszip';
import { isISODate } from '../lib/dates';
import { db, type Entry, type Photo } from './db';
import { isLive, PHOTOS_MAX } from './entries';
import { isMood } from './moods';
import { normalizeTags } from './tags';

const APP = 'where-is-my-day';

/**
 * Backup format version (spec: 匯出 / 匯入 → 備份格式版本). Adding optional fields keeps the
 * number; only incompatible changes raise it, and then older formats must be upgraded here.
 */
export const BACKUP_FORMAT = 1;

type PhotoMeta = Omit<Photo, 'blob' | 'thumb'>;

interface Manifest {
  app: typeof APP;
  format: number;
  appVersion?: string;
  exportedAt: string;
  entries: Entry[];
  photos: PhotoMeta[];
}

export interface ImportResult {
  added: number;
  updated: number;
  skipped: number;
  /** some entries had more than PHOTOS_MAX photos and were cut down */
  trimmedPhotos: boolean;
}

export class InvalidBackupError extends Error {
  constructor(reason: string) {
    super(`Not a valid backup: ${reason}`);
  }
}

/** The backup was made by a newer app than this one. */
export class NewerBackupError extends Error {
  constructor(format: number) {
    super(`Backup format ${format} is newer than ${BACKUP_FORMAT}`);
  }
}

const photoPath = (id: string) => `photos/${id}.jpg`;
const thumbPath = (id: string) => `photos/thumbs/${id}.jpg`;

// JSZip types its bytes as Uint8Array<ArrayBufferLike>; they are always plain ArrayBuffers.
const jpeg = (bytes: Uint8Array) =>
  new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'image/jpeg' });

async function toBytes(blob: Blob): Promise<Uint8Array> {
  return new Uint8Array(await blob.arrayBuffer());
}

export async function exportBackup(now = new Date()): Promise<Blob> {
  // The trash is not part of a backup.
  const [entries, allPhotos] = await Promise.all([
    db.entries.filter(isLive).toArray(),
    db.photos.toArray(),
  ]);
  const ids = new Set(entries.map((e) => e.id));
  const photos = allPhotos.filter((p) => ids.has(p.entryId));
  const zip = new JSZip();
  const manifest: Manifest = {
    app: APP,
    format: BACKUP_FORMAT,
    appVersion: __APP_VERSION__,
    exportedAt: now.toISOString(),
    entries,
    photos: photos.map(({ blob, thumb, ...meta }) => meta),
  };
  zip.file('entries.json', JSON.stringify(manifest, null, 2), { compression: 'DEFLATE' });
  for (const p of photos) {
    zip.file(photoPath(p.id), await toBytes(p.blob));
    zip.file(thumbPath(p.id), await toBytes(p.thumb));
  }
  const data = await zip.generateAsync({ type: 'uint8array' });
  return new Blob([data as Uint8Array<ArrayBuffer>], { type: 'application/zip' });
}

const isStr = (v: unknown): v is string => typeof v === 'string';
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

function isEntry(v: unknown): v is Entry {
  const e = v as Partial<Entry> | null;
  return (
    !!e &&
    isStr(e.id) &&
    isISODate(e.date) &&
    isStr(e.title) &&
    isStr(e.content) &&
    (e.mood === undefined || e.mood === null || isMood(e.mood)) &&
    Array.isArray(e.photoIds) &&
    e.photoIds.every(isStr) &&
    (e.tags === undefined || (Array.isArray(e.tags) && e.tags.every(isStr))) &&
    isNum(e.createdAt) &&
    isNum(e.updatedAt)
  );
}

function isPhotoMeta(v: unknown): v is PhotoMeta {
  const p = v as Partial<PhotoMeta> | null;
  return (
    !!p &&
    isStr(p.id) &&
    isStr(p.entryId) &&
    isNum(p.width) &&
    isNum(p.height) &&
    isNum(p.createdAt)
  );
}

async function readManifest(zip: JSZip): Promise<Manifest> {
  const file = zip.file('entries.json');
  if (!file) throw new InvalidBackupError('missing entries.json');
  let m: Partial<Manifest>;
  try {
    m = JSON.parse(await file.async('string'));
  } catch {
    throw new InvalidBackupError('entries.json is not JSON');
  }
  if (m?.app !== APP) throw new InvalidBackupError('not from this app');
  if (typeof m.format !== 'number' || !Number.isInteger(m.format) || m.format < 1)
    throw new InvalidBackupError(`unknown format ${String(m.format)}`);
  // Check this before the contents: a newer format may not pass today's validation.
  if (m.format > BACKUP_FORMAT) throw new NewerBackupError(m.format);
  if (!Array.isArray(m.entries) || !m.entries.every(isEntry))
    throw new InvalidBackupError('bad entries');
  if (!Array.isArray(m.photos) || !m.photos.every(isPhotoMeta))
    throw new InvalidBackupError('bad photos');
  return m as Manifest;
}

/**
 * Merges a backup into this device: new entries are added, an existing entry is replaced
 * (with its photos) only when the backup's copy is newer. An entry that is in the trash here
 * comes back out of it. Nothing is deleted otherwise.
 * An invalid file imports nothing.
 */
export async function importBackup(data: ArrayBuffer | Uint8Array): Promise<ImportResult> {
  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(data);
  } catch {
    throw new InvalidBackupError('not a zip file');
  }
  const manifest = await readManifest(zip);
  const metaById = new Map(manifest.photos.map((p) => [p.id, p]));

  // Decide and read everything first: an IndexedDB transaction can't wait on zip reads.
  const existing = new Map(
    (await db.entries.bulkGet(manifest.entries.map((e) => e.id))).flatMap((e) =>
      e ? [[e.id, e] as const] : [],
    ),
  );
  const untrash: string[] = [];
  const result: ImportResult = { added: 0, updated: 0, skipped: 0, trimmedPhotos: false };
  const writes: { entry: Entry; photos: Photo[]; replace: boolean }[] = [];

  for (const raw of manifest.entries) {
    const current = existing.get(raw.id);
    if (current && current.updatedAt >= raw.updatedAt) {
      if (current.deletedAt) {
        untrash.push(raw.id); // keep this device's (newer or same) content
        result.added++;
      } else result.skipped++;
      continue;
    }
    if (raw.photoIds.length > PHOTOS_MAX) result.trimmedPhotos = true;
    const photoIds = raw.photoIds.slice(0, PHOTOS_MAX);
    const photos: Photo[] = [];
    for (const id of photoIds) {
      const meta = metaById.get(id);
      const full = zip.file(photoPath(id));
      const thumb = zip.file(thumbPath(id));
      if (!meta || !full || !thumb) throw new InvalidBackupError(`missing photo ${id}`);
      photos.push({
        ...meta,
        entryId: raw.id,
        blob: jpeg(await full.async('uint8array')),
        thumb: jpeg(await thumb.async('uint8array')),
      });
    }
    const entry: Entry = {
      ...raw,
      mood: raw.mood ?? undefined,
      photoIds,
      tags: normalizeTags(raw.tags ?? []),
    };
    delete entry.deletedAt;
    writes.push({ entry, photos, replace: !!current });
    if (current && !current.deletedAt) result.updated++;
    else result.added++;
  }

  await db.transaction('rw', db.entries, db.photos, async () => {
    for (const id of untrash) await db.entries.update(id, { deletedAt: undefined });
    for (const w of writes) {
      if (w.replace) await db.photos.where('entryId').equals(w.entry.id).delete();
      await db.entries.put(w.entry);
      await db.photos.bulkPut(w.photos);
    }
  });
  return result;
}
