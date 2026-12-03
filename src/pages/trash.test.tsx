import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import { exportBackup, importBackup } from '../data/backup';
import { db } from '../data/db';
import {
  createEntry,
  getEntry,
  listEntries,
  listEntriesBetween,
  listTrash,
  moveToTrash,
  purgeTrash,
} from '../data/entries';
import { DAY_MS } from '../lib/backupStatus';
import { renderAt, withFreshApp } from '../test/app';

withFreshApp();

const photo = {
  id: 'p1',
  blob: new Blob(['x']),
  thumb: new Blob(['x']),
  width: 1,
  height: 1,
  createdAt: 0,
};
const zipBytes = async () => new Uint8Array(await (await exportBackup()).arrayBuffer());

describe('trash data', () => {
  it('hides trashed entries from lists, lookups, and backups but keeps their photos', async () => {
    const keep = await createEntry({ date: '2026-11-28', title: 'keep', content: '' });
    const gone = await createEntry({ date: '2026-11-29', title: 'gone', content: '' }, [photo]);
    await moveToTrash(gone);
    expect((await listEntries()).map((e) => e.id)).toEqual([keep]);
    expect(await listEntriesBetween('2026-11-01', '2026-11-30')).toHaveLength(1);
    expect(await getEntry(gone)).toBeUndefined();
    expect(await db.photos.count()).toBe(1);
    const zip = await JSZip.loadAsync(await zipBytes());
    const manifest = JSON.parse(await zip.file('entries.json')!.async('string'));
    expect(manifest.entries.map((e: { id: string }) => e.id)).toEqual([keep]);
    expect(manifest.photos).toEqual([]);
  });

  it('purges only entries older than 30 days, with their photos', async () => {
    const old = await createEntry({ date: '2026-10-01', title: 'old', content: '' }, [photo]);
    const recent = await createEntry({ date: '2026-11-01', title: 'recent', content: '' });
    await moveToTrash(old, Date.now() - 31 * DAY_MS);
    await moveToTrash(recent, Date.now() - 29 * DAY_MS);
    await purgeTrash();
    expect((await listTrash()).map((e) => e.id)).toEqual([recent]);
    expect(await db.photos.count()).toBe(0);
  });

  it('brings a trashed entry back when a backup containing it is restored', async () => {
    const id = await createEntry({ date: '2026-11-29', title: 'saved', content: '' });
    const backup = await zipBytes();
    await moveToTrash(id);
    const result = await importBackup(backup);
    expect(result).toMatchObject({ added: 1, updated: 0, skipped: 0 });
    expect(await getEntry(id)).toMatchObject({ title: 'saved' });
    expect(await listTrash()).toEqual([]);
  });
});

describe('trash screens', () => {
  it('moves an entry to the trash from its page, after confirming', async () => {
    const user = userEvent.setup();
    const id = await createEntry({ date: '2026-11-29', title: 'Bye', content: '' });
    const router = renderAt('/', `/entry/${id}`);
    await user.click(await screen.findByRole('button', { name: 'Delete' }));
    const dialog = screen.getByRole('alertdialog', { name: 'Move this entry to Trash?' });
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect((await listTrash()).map((e) => e.id)).toEqual([id]);
  });

  it('restores, deletes forever, and empties from the trash page', async () => {
    const user = userEvent.setup();
    const ids: string[] = [];
    for (const title of ['one', 'two', 'three']) {
      const id = await createEntry({ date: '2026-11-29', title, content: '' });
      await moveToTrash(id);
      ids.push(id);
    }
    renderAt('/settings');
    await user.click(await screen.findByRole('link', { name: 'Trash (3)' }));
    const item = async (title: string) =>
      (await screen.findByRole('heading', { name: title })).closest('article')!;

    await user.click(within(await item('one')).getByRole('button', { name: 'Restore' }));
    await waitFor(async () => expect(await getEntry(ids[0])).toBeDefined());

    await user.click(within(await item('two')).getByRole('button', { name: 'Delete forever' }));
    const confirm = screen.getByRole('alertdialog', { name: 'Delete forever?' });
    await user.click(within(confirm).getByRole('button', { name: 'Delete forever' }));
    await waitFor(async () => expect(await db.entries.get(ids[1])).toBeUndefined());

    await user.click(screen.getByRole('button', { name: 'Empty trash' }));
    const all = screen.getByRole('alertdialog', { name: 'Empty trash?' });
    await user.click(within(all).getByRole('button', { name: 'Empty trash' }));
    expect(await screen.findByText('Trash is empty')).toBeInTheDocument();
    expect(await db.entries.get(ids[2])).toBeUndefined();
    expect(await db.entries.count()).toBe(1);
  });
});
