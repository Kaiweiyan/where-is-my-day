import { beforeEach, describe, expect, it } from 'vitest';
import { db } from './db';
import {
  createEntry,
  DayTakenError,
  deleteEntry,
  EmptyEntryError,
  getEntry,
  groupByMonth,
  listEntries,
  moveToTrash,
  restoreFromTrash,
  TITLE_MAX,
  updateEntry,
} from './entries';

const base = { date: '2026-11-27', title: '', content: '' };

beforeEach(async () => {
  await db.entries.clear();
  await db.photos.clear();
});

describe('createEntry', () => {
  it('saves an entry with only content (title is optional)', async () => {
    const id = await createEntry({ ...base, content: 'Rainy day' });
    const e = await getEntry(id);
    expect(e).toMatchObject({ date: '2026-11-27', title: '', content: 'Rainy day', photoIds: [] });
    expect(e!.createdAt).toBe(e!.updatedAt);
  });

  it('saves an entry with only a mood', async () => {
    const id = await createEntry({ ...base, mood: 'good' });
    expect((await getEntry(id))!.mood).toBe('good');
  });

  it('rejects a completely empty entry, including whitespace only', async () => {
    await expect(createEntry(base)).rejects.toBeInstanceOf(EmptyEntryError);
    await expect(createEntry({ ...base, title: '  ', content: '\n\n ' })).rejects.toBeInstanceOf(
      EmptyEntryError,
    );
    expect(await db.entries.count()).toBe(0);
  });

  it('trims the title, caps it at 80 characters, and trims trailing content whitespace', async () => {
    const id = await createEntry({ ...base, title: `  ${'a'.repeat(100)}  `, content: '  hi\n\n' });
    const e = (await getEntry(id))!;
    expect(e.title).toBe('a'.repeat(TITLE_MAX));
    expect(e.content).toBe('  hi');
  });

  it('generates distinct UUIDs', async () => {
    const a = await createEntry({ ...base, title: 'a' });
    const b = await createEntry({ ...base, date: '2026-11-28', title: 'b' });
    expect(a).not.toBe(b);
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });
});

describe('updateEntry', () => {
  it('updates fields and bumps updatedAt, keeping createdAt', async () => {
    const id = await createEntry({ ...base, title: 'Old' });
    const before = (await getEntry(id))!;
    await new Promise((r) => setTimeout(r, 2));
    await updateEntry(id, { ...base, date: '2026-11-26', title: 'New', content: 'Body' });
    const after = (await getEntry(id))!;
    expect(after).toMatchObject({ date: '2026-11-26', title: 'New', content: 'Body' });
    expect(after.createdAt).toBe(before.createdAt);
    expect(after.updatedAt).toBeGreaterThan(before.updatedAt);
  });

  it('rejects emptying an entry', async () => {
    const id = await createEntry({ ...base, title: 'x' });
    await expect(updateEntry(id, base)).rejects.toBeInstanceOf(EmptyEntryError);
    expect((await getEntry(id))!.title).toBe('x');
  });

  it('throws for a missing entry', async () => {
    await expect(updateEntry('nope', { ...base, title: 'x' })).rejects.toThrow('not found');
  });
});

describe('deleteEntry', () => {
  it('removes the entry and its photos only', async () => {
    const id = await createEntry({ ...base, title: 'x' });
    const other = await createEntry({ ...base, date: '2026-11-28', title: 'y' });
    const blob = new Blob(['x']);
    const photo = { blob, thumb: blob, width: 1, height: 1, createdAt: 0 };
    await db.photos.bulkAdd([
      { id: 'p1', entryId: id, ...photo },
      { id: 'p2', entryId: other, ...photo },
    ]);
    await deleteEntry(id);
    expect(await getEntry(id)).toBeUndefined();
    expect((await db.photos.toArray()).map((p) => p.id)).toEqual(['p2']);
  });
});

describe('one entry per day', () => {
  it('refuses a second entry on the same day, but trashed ones do not count', async () => {
    const first = await createEntry({ ...base, title: 'first' });
    await expect(createEntry({ ...base, title: 'again' })).rejects.toMatchObject({
      date: base.date,
      existingId: first,
    });
    await expect(createEntry({ ...base, title: 'again' })).rejects.toBeInstanceOf(DayTakenError);
    await moveToTrash(first);
    await expect(createEntry({ ...base, title: 'now fine' })).resolves.toBeTruthy();
  });

  it('refuses moving an entry onto a taken day, but keeping its own day is fine', async () => {
    const a = await createEntry({ ...base, title: 'a' });
    const b = await createEntry({ ...base, date: '2026-11-28', title: 'b' });
    await expect(updateEntry(b, { ...base, title: 'b' })).rejects.toBeInstanceOf(DayTakenError);
    await updateEntry(a, { ...base, title: 'a edited' });
    expect((await getEntry(a))!.title).toBe('a edited');
  });

  it('refuses restoring from the trash onto a taken day', async () => {
    const old = await createEntry({ ...base, title: 'old' });
    await moveToTrash(old);
    await createEntry({ ...base, title: 'new' });
    await expect(restoreFromTrash(old)).rejects.toBeInstanceOf(DayTakenError);
    expect((await db.entries.get(old))!.deletedAt).toBeTruthy();
  });
});

describe('listEntries and groupByMonth', () => {
  it('sorts by date then createdAt, newest first, and groups by month', async () => {
    const oct = await createEntry({ ...base, date: '2026-10-31', title: 'oct' });
    const first = await createEntry({ ...base, date: '2026-11-27', title: 'first' });
    await new Promise((r) => setTimeout(r, 2));
    // a second entry on one day only arrives through a restored backup
    const second = 'restored-second';
    await db.entries.add({
      ...(await getEntry(first))!,
      id: second,
      title: 'second',
      createdAt: Date.now(),
    });
    const nov1 = await createEntry({ ...base, date: '2026-11-01', title: 'nov1' });

    const list = await listEntries();
    expect(list.map((e) => e.id)).toEqual([second, first, nov1, oct]);
    expect(groupByMonth(list).map((g) => [g.month, g.entries.length])).toEqual([
      ['2026-11', 3],
      ['2026-10', 1],
    ]);
  });
});
