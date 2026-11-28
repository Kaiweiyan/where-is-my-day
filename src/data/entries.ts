import Dexie from 'dexie';
import { uuid } from '../lib/uuid';
import { db, type Entry, type Mood } from './db';

export const TITLE_MAX = 80;
export const PHOTOS_MAX = 4;

export interface EntryInput {
  date: string;
  title: string;
  content: string;
  mood?: Mood;
  photoIds?: string[];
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

export async function createEntry(input: EntryInput): Promise<string> {
  if (isEmptyInput(input)) throw new EmptyEntryError();
  const now = Date.now();
  const entry: Entry = { id: uuid(), ...normalizeInput(input), createdAt: now, updatedAt: now };
  await db.entries.add(entry);
  return entry.id;
}

export async function updateEntry(id: string, input: EntryInput): Promise<void> {
  if (isEmptyInput(input)) throw new EmptyEntryError();
  const changed = await db.entries.update(id, { ...normalizeInput(input), updatedAt: Date.now() });
  if (!changed) throw new Error(`Entry ${id} not found`);
}

/** Deletes the entry together with its photos. */
export async function deleteEntry(id: string): Promise<void> {
  await db.transaction('rw', db.entries, db.photos, async () => {
    await db.photos.where('entryId').equals(id).delete();
    await db.entries.delete(id);
  });
}

export async function getEntry(id: string): Promise<Entry | undefined> {
  return db.entries.get(id);
}

/** Newest first: by date, then by createdAt within the same day. */
export async function listEntries(): Promise<Entry[]> {
  return db.entries.orderBy('[date+createdAt]').reverse().toArray();
}

/** Entries with `from <= date <= to` (ISO dates), newest first like the timeline. */
export async function listEntriesBetween(from: string, to: string): Promise<Entry[]> {
  return db.entries
    .where('[date+createdAt]')
    .between([from, Dexie.minKey], [to, Dexie.maxKey])
    .reverse()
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
