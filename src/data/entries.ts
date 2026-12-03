import Dexie from 'dexie';
import { uuid } from '../lib/uuid';
import { db, type Entry, type Mood, type Photo } from './db';
import { normalizeTags } from './tags';

export const TITLE_MAX = 80;
export const PHOTOS_MAX = 4;
export const TRASH_DAYS = 30;

export interface EntryInput {
  date: string;
  title: string;
  content: string;
  mood?: Mood;
  photoIds?: string[];
  tags?: string[];
}

/** Each day holds at most one entry (spec: 資料模型 → date). */
export class DayTakenError extends Error {
  constructor(
    public date: string,
    public existingId: string,
  ) {
    super(`${date} already has entry ${existingId}`);
  }
}

/** The live entry on `date`, other than `exceptId`. Call inside a transaction when writing. */
export async function getEntryOnDate(date: string, exceptId?: string): Promise<Entry | undefined> {
  const onDay = await db.entries.where('date').equals(date).toArray();
  return onDay.find((e) => !e.deletedAt && e.id !== exceptId);
}

async function assertDayFree(date: string, exceptId?: string) {
  const taken = await getEntryOnDate(date, exceptId);
  if (taken) throw new DayTakenError(date, taken.id);
}

export class EmptyEntryError extends Error {
  constructor() {
    super('An entry needs a title, content, a mood, or a photo');
  }
}

type NormalizedInput = Omit<Entry, 'id' | 'createdAt' | 'updatedAt'>;

export function normalizeInput(input: EntryInput): NormalizedInput {
  return {
    date: input.date,
    title: input.title.trim().slice(0, TITLE_MAX),
    content: input.content.replace(/\s+$/, ''),
    mood: input.mood,
    photoIds: (input.photoIds ?? []).slice(0, PHOTOS_MAX),
    tags: normalizeTags(input.tags ?? []),
  };
}

/** True when there is nothing worth saving (spec: at least one of title, content, mood, photo). */
export function isEmptyInput(input: EntryInput): boolean {
  return (
    input.title.trim() === '' &&
    input.content.trim() === '' &&
    !input.mood &&
    (input.photoIds ?? []).length === 0
  );
}

/** A photo as the editor holds it, before it is tied to an entry. */
export type PhotoData = Omit<Photo, 'entryId'>;

/**
 * Writes `photos` as the entry's full photo list (first PHOTOS_MAX kept): adds new ones,
 * deletes ones that were dropped, and returns the resulting photoIds. Call inside a transaction.
 */
async function syncPhotos(entryId: string, photos: PhotoData[]): Promise<string[]> {
  const kept = photos.slice(0, PHOTOS_MAX);
  const keptIds = new Set(kept.map((p) => p.id));
  const existing = await db.photos.where('entryId').equals(entryId).primaryKeys();
  const existingIds = new Set(existing);
  await db.photos.bulkDelete(existing.filter((id) => !keptIds.has(id)));
  await db.photos.bulkAdd(
    kept.filter((p) => !existingIds.has(p.id)).map((p) => ({ ...p, entryId })),
  );
  return kept.map((p) => p.id);
}

/**
 * Creates an entry. With `photos`, they are stored with it and define its photoIds;
 * without, `input.photoIds` is used as is.
 */
export async function createEntry(input: EntryInput, photos?: PhotoData[]): Promise<string> {
  const withPhotos = photos ? { ...input, photoIds: photos.map((p) => p.id) } : input;
  if (isEmptyInput(withPhotos)) throw new EmptyEntryError();
  const now = Date.now();
  const entry: Entry = {
    id: uuid(),
    ...normalizeInput(withPhotos),
    createdAt: now,
    updatedAt: now,
  };
  await db.transaction('rw', db.entries, db.photos, async () => {
    await assertDayFree(entry.date);
    if (photos) entry.photoIds = await syncPhotos(entry.id, photos);
    await db.entries.add(entry);
  });
  return entry.id;
}

/**
 * Updates an entry. With `photos`, they replace its photo list (dropped photos are deleted);
 * without, its photos are left alone.
 */
export async function updateEntry(
  id: string,
  input: EntryInput,
  photos?: PhotoData[],
): Promise<void> {
  await db.transaction('rw', db.entries, db.photos, async () => {
    const current = await db.entries.get(id);
    if (!current || current.deletedAt) throw new Error(`Entry ${id} not found`);
    const photoIds = photos ? photos.map((p) => p.id) : current.photoIds;
    if (isEmptyInput({ ...input, photoIds })) throw new EmptyEntryError();
    const tags = input.tags ?? current.tags;
    const changes = { ...normalizeInput({ ...input, photoIds, tags }), updatedAt: Date.now() };
    if (changes.date !== current.date) await assertDayFree(changes.date, id);
    if (photos) changes.photoIds = await syncPhotos(id, photos);
    await db.entries.update(id, changes);
  });
}

/** The entry's photos in display order (missing ones skipped). */
export async function getPhotos(entry: Pick<Entry, 'photoIds'>): Promise<Photo[]> {
  const photos = await db.photos.bulkGet(entry.photoIds);
  return photos.filter((p): p is Photo => !!p);
}

export const isLive = (e: Entry) => !e.deletedAt;

/** Moves an entry to the trash; its photos are kept until it is deleted for good. */
export async function moveToTrash(id: string, now = Date.now()): Promise<void> {
  await db.entries.update(id, { deletedAt: now });
}

/** Throws DayTakenError when its day has meanwhile got another entry. */
export async function restoreFromTrash(id: string): Promise<void> {
  await db.transaction('rw', db.entries, async () => {
    const entry = await db.entries.get(id);
    if (!entry) return;
    await assertDayFree(entry.date, id);
    await db.entries.update(id, { deletedAt: undefined });
  });
}

/** Trashed entries, most recently deleted first. */
export async function listTrash(): Promise<Entry[]> {
  const trashed = await db.entries.filter((e) => !!e.deletedAt).toArray();
  return trashed.sort((a, b) => b.deletedAt! - a.deletedAt!);
}

async function deleteForGood(entries: Entry[]): Promise<void> {
  await Promise.all(entries.map((e) => deleteEntry(e.id)));
}

export async function emptyTrash(): Promise<void> {
  await deleteForGood(await listTrash());
}

/** Permanently removes entries that have been in the trash for more than TRASH_DAYS. */
export async function purgeTrash(now = Date.now()): Promise<void> {
  const cutoff = now - TRASH_DAYS * 24 * 60 * 60 * 1000;
  await deleteForGood((await listTrash()).filter((e) => e.deletedAt! < cutoff));
}

/** Permanently deletes the entry together with its photos. */
export async function deleteEntry(id: string): Promise<void> {
  await db.transaction('rw', db.entries, db.photos, async () => {
    await db.photos.where('entryId').equals(id).delete();
    await db.entries.delete(id);
  });
}

/** A live entry; trashed ones count as gone. */
export async function getEntry(id: string): Promise<Entry | undefined> {
  const e = await db.entries.get(id);
  return e && isLive(e) ? e : undefined;
}

/** Newest first: by date, then by createdAt within the same day. */
export async function listEntries(): Promise<Entry[]> {
  return db.entries.orderBy('[date+createdAt]').reverse().filter(isLive).toArray();
}

/** Entries with `from <= date <= to` (ISO dates), newest first like the timeline. */
export async function listEntriesBetween(from: string, to: string): Promise<Entry[]> {
  return db.entries
    .where('[date+createdAt]')
    .between([from, Dexie.minKey], [to, Dexie.maxKey])
    .reverse()
    .filter(isLive)
    .toArray();
}

/** First line to show for an entry in a list: title, else first content line, else 'Untitled'. */
export function entryLabel(e: Pick<Entry, 'title' | 'content'>, untitled: string): string {
  if (e.title) return e.title;
  const line = e.content.split('\n').find((l) => l.trim() !== '');
  return line?.trim() || untitled;
}

/** Groups an already sorted list by month ('YYYY-MM'), keeping order. */
export function groupByMonth(entries: Entry[]): { month: string; entries: Entry[] }[] {
  const groups: { month: string; entries: Entry[] }[] = [];
  for (const e of entries) {
    const month = e.date.slice(0, 7);
    const last = groups[groups.length - 1];
    if (last && last.month === month) last.entries.push(e);
    else groups.push({ month, entries: [e] });
  }
  return groups;
}
