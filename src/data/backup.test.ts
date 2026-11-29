// @vitest-environment node
// Node's Blob survives IndexedDB cloning (jsdom's doesn't), so photo bytes can be checked.
import { readFileSync } from 'node:fs';
import JSZip from 'jszip';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  BACKUP_FORMAT,
  exportBackup,
  importBackup,
  InvalidBackupError,
  NewerBackupError,
} from './backup';
import { db, type Entry } from './db';
import { createEntry, getEntry, type PhotoData } from './entries';

const photo = (id: string): PhotoData => ({
  id,
  blob: new Blob([`full-${id}`]),
  thumb: new Blob([`thumb-${id}`]),
  width: 10,
  height: 5,
  createdAt: 1,
});

const bytes = async (b: Blob) => new Uint8Array(await b.arrayBuffer());

beforeEach(async () => {
  await db.delete();
  await db.open();
});

async function exportAndWipe() {
  const zip = await bytes(await exportBackup(new Date('2026-11-28T00:00:00Z')));
  await db.entries.clear();
  await db.photos.clear();
  return zip;
}

describe('export', () => {
  it('writes entries.json and photo files', async () => {
    const id = await createEntry({ date: '2026-11-27', title: 'T', content: 'c', mood: 'good' }, [
      photo('p1'),
    ]);
    const zip = await JSZip.loadAsync(await bytes(await exportBackup()));
    const manifest = JSON.parse(await zip.file('entries.json')!.async('string'));
    expect(manifest).toMatchObject({ app: 'where-is-my-day', format: 1 });
    expect(manifest.entries[0]).toMatchObject({ id, title: 'T', mood: 'good', photoIds: ['p1'] });
    expect(manifest.photos).toEqual([
      { id: 'p1', entryId: id, width: 10, height: 5, createdAt: 1 },
    ]);
    expect(await zip.file('photos/p1.jpg')!.async('string')).toBe('full-p1');
    expect(await zip.file('photos/thumbs/p1.jpg')!.async('string')).toBe('thumb-p1');
  });
});

describe('import', () => {
  it('round-trips entries and photos into an empty device', async () => {
    const id = await createEntry({ date: '2026-11-27', title: 'T', content: 'c', mood: 'rad' }, [
      photo('p1'),
      photo('p2'),
    ]);
    const before = (await getEntry(id))!;
    const result = await importBackup(await exportAndWipe());
    expect(result).toEqual({ added: 1, updated: 0, skipped: 0, trimmedPhotos: false });
    expect(await getEntry(id)).toEqual(before);
    const p2 = (await db.photos.get('p2'))!;
    expect(new TextDecoder().decode(await bytes(p2.blob))).toBe('full-p2');
    expect(new TextDecoder().decode(await bytes(p2.thumb))).toBe('thumb-p2');
    expect(p2.entryId).toBe(id);
  });

  it('keeps newer local copies, replaces older ones, and never deletes local entries', async () => {
    const a = await createEntry({ date: '2026-11-01', title: 'a old', content: '' }, [photo('pa')]);
    const b = await createEntry({ date: '2026-11-02', title: 'b', content: '' });
    const zip = await bytes(await exportBackup());

    // a: local copy is newer than the backup -> skipped
    await db.entries.update(a, { title: 'a new', updatedAt: Date.now() + 10_000 });
    // b: local copy older than backup -> replaced
    await db.entries.update(b, { title: 'b stale', updatedAt: 0 });
    // c: only local -> untouched
    const c = await createEntry({ date: '2026-11-03', title: 'c', content: '' });

    const result = await importBackup(zip);
    expect(result).toEqual({ added: 0, updated: 1, skipped: 1, trimmedPhotos: false });
    expect((await getEntry(a))!.title).toBe('a new');
    expect((await getEntry(b))!.title).toBe('b');
    expect((await getEntry(c))!.title).toBe('c');
    expect(await db.photos.count()).toBe(1);
  });

  it('keeps only the first 4 photos of an entry and says so', async () => {
    const id = await createEntry({ date: '2026-11-27', title: 'x', content: '' }, [photo('p1')]);
    const zip = await JSZip.loadAsync(await exportAndWipe());
    const manifest = JSON.parse(await zip.file('entries.json')!.async('string'));
    const ids = ['p1', 'p2', 'p3', 'p4', 'p5'];
    manifest.entries[0].photoIds = ids;
    manifest.photos = ids.map((pid) => ({
      id: pid,
      entryId: id,
      width: 1,
      height: 1,
      createdAt: 1,
    }));
    for (const pid of ids) {
      zip.file(`photos/${pid}.jpg`, pid);
      zip.file(`photos/thumbs/${pid}.jpg`, pid);
    }
    zip.file('entries.json', JSON.stringify(manifest));
    const result = await importBackup(await zip.generateAsync({ type: 'uint8array' }));
    expect(result.trimmedPhotos).toBe(true);
    expect((await getEntry(id))!.photoIds).toEqual(['p1', 'p2', 'p3', 'p4']);
    expect(await db.photos.count()).toBe(4);
  });

  it('rejects files that are not backups and imports nothing', async () => {
    const make = async (files: Record<string, string>) => {
      const z = new JSZip();
      for (const [k, v] of Object.entries(files)) z.file(k, v);
      return z.generateAsync({ type: 'uint8array' });
    };
    const entry: Entry = {
      id: 'e1',
      date: '2026-11-27',
      title: 't',
      content: '',
      photoIds: ['missing'],
      createdAt: 1,
      updatedAt: 1,
    };
    const good = { app: 'where-is-my-day', format: 1, exportedAt: '', photos: [] };
    const cases = [
      new TextEncoder().encode('not a zip'),
      await make({ 'other.txt': 'x' }),
      await make({ 'entries.json': '{nope' }),
      await make({ 'entries.json': JSON.stringify({ ...good, app: 'other', entries: [] }) }),
      await make({ 'entries.json': JSON.stringify({ ...good, entries: [{ id: 1 }] }) }),
      await make({ 'entries.json': JSON.stringify({ ...good, entries: [entry] }) }),
    ];
    for (const c of cases) await expect(importBackup(c)).rejects.toBeInstanceOf(InvalidBackupError);
    expect(await db.entries.count()).toBe(0);
  });
});

describe('format versions', () => {
  it('still reads the format-1 sample backup', async () => {
    const data = readFileSync(new URL('./__fixtures__/backup-format1.zip', import.meta.url));
    const result = await importBackup(new Uint8Array(data));
    expect(result).toMatchObject({ added: 2, updated: 0, skipped: 0 });
    expect(await getEntry('fixture-entry')).toMatchObject({
      title: 'From format 1',
      content: '第一版備份\nsecond line',
      mood: 'good',
      photoIds: ['fixture-photo'],
    });
    expect(await db.photos.count()).toBe(1);
  });

  it('records the app version and current format', async () => {
    const zip = await JSZip.loadAsync(await bytes(await exportBackup()));
    const manifest = JSON.parse(await zip.file('entries.json')!.async('string'));
    expect(manifest.format).toBe(BACKUP_FORMAT);
    expect(manifest.appVersion).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it('reports a newer format as newer, even if its contents look unfamiliar', async () => {
    const zip = new JSZip();
    zip.file(
      'entries.json',
      JSON.stringify({ app: 'where-is-my-day', format: BACKUP_FORMAT + 1, entries: 'whatever' }),
    );
    const data = await zip.generateAsync({ type: 'uint8array' });
    await expect(importBackup(data)).rejects.toBeInstanceOf(NewerBackupError);
    expect(await db.entries.count()).toBe(0);
  });
});
