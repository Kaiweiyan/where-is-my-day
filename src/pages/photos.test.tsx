import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { db } from '../data/db';
import { createEntry, getEntry, getPhotos, type PhotoData, updateEntry } from '../data/entries';
import { renderAt, withFreshApp } from '../test/app';

// jsdom can't decode images; pretend every file compresses fine unless named "broken".
// The width records which file a photo came from ("3.jpg" -> 3).
vi.mock('../lib/images', () => ({
  processImage: async (file: File) => {
    if (file.name.startsWith('broken')) throw new Error('decode failed');
    if (file.name.startsWith('offline-heic')) {
      const { HeicUnavailableError } = await import('../lib/heic');
      throw new HeicUnavailableError('offline');
    }
    return {
      blob: new Blob([`full ${file.name}`]),
      thumb: new Blob([`thumb ${file.name}`]),
      width: Number.parseInt(file.name) || 0,
      height: 3,
    };
  },
}));

withFreshApp();

const file = (name: string) => new File(['x'], name, { type: 'image/jpeg' });
const photo = (id: string): PhotoData => ({
  id,
  blob: new Blob([id]),
  thumb: new Blob([id]),
  width: 1,
  height: 1,
  createdAt: 0,
});

describe('photo data', () => {
  it('stores photos with a new entry, capped at 4', async () => {
    const id = await createEntry(
      { date: '2026-11-27', title: '', content: '' },
      ['a', 'b', 'c', 'd', 'e'].map(photo),
    );
    const e = (await getEntry(id))!;
    expect(e.photoIds).toEqual(['a', 'b', 'c', 'd']);
    expect((await getPhotos(e)).map((p) => p.entryId)).toEqual([id, id, id, id]);
    expect(await db.photos.count()).toBe(4);
  });

  it('replaces the photo list on update and deletes dropped photos', async () => {
    const id = await createEntry({ date: '2026-11-27', title: 'x', content: '' }, [
      photo('a'),
      photo('b'),
    ]);
    await updateEntry(id, { date: '2026-11-27', title: 'x', content: '' }, [
      photo('b'),
      photo('c'),
    ]);
    expect((await getEntry(id))!.photoIds).toEqual(['b', 'c']);
    expect((await db.photos.toArray()).map((p) => p.id).sort()).toEqual(['b', 'c']);
  });

  it('keeps photos when updated without a photo list, and counts them as content', async () => {
    const id = await createEntry({ date: '2026-11-27', title: '', content: '' }, [photo('a')]);
    await updateEntry(id, { date: '2026-11-28', title: '', content: '' });
    expect((await getEntry(id))!).toMatchObject({ date: '2026-11-28', photoIds: ['a'] });
  });
});

describe('editor photos', () => {
  it('adds up to 4 photos, tells about the limit, removes one, and saves', async () => {
    const user = userEvent.setup();
    renderAt('/', '/new?date=2026-11-27');
    const input = await screen.findByLabelText('Add photo', { selector: 'input' });
    await user.upload(
      input,
      ['1', '2', '3', '4', '5'].map((n) => file(`${n}.jpg`)),
    );
    expect(await screen.findByRole('status')).toHaveTextContent('Only 4 photos per entry');
    await waitFor(() => expect(screen.getAllByRole('img', { name: /^Photo \d$/ })).toHaveLength(4));
    expect(screen.queryByRole('button', { name: 'Add photo' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Remove photo 2' }));
    expect(screen.getAllByRole('img', { name: /^Photo \d$/ })).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'Add photo' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(async () => expect(await db.entries.count()).toBe(1));
    const [entry] = await db.entries.toArray();
    expect(entry.photoIds).toHaveLength(3);
    expect((await getPhotos(entry)).map((p) => p.width)).toEqual([1, 3, 4]);
  });

  it('explains that HEIC needs the network the first time', async () => {
    const user = userEvent.setup();
    renderAt('/new');
    await user.upload(
      await screen.findByLabelText('Add photo', { selector: 'input' }),
      file('offline-heic.heic'),
    );
    expect(await screen.findByRole('status')).toHaveTextContent(
      'HEIC photos need an internet connection the first time.',
    );
  });

  it('offers .heic and .heif files in the file picker', async () => {
    renderAt('/new');
    expect(await screen.findByLabelText('Add photo', { selector: 'input' })).toHaveAttribute(
      'accept',
      'image/*,.heic,.heif',
    );
  });

  it('reports an image it cannot read', async () => {
    const user = userEvent.setup();
    renderAt('/new');
    await user.upload(
      await screen.findByLabelText('Add photo', { selector: 'input' }),
      file('broken.jpg'),
    );
    expect(await screen.findByRole('status')).toHaveTextContent("Couldn't read that image");
  });

  it('leaves the database alone when a photo change is discarded', async () => {
    const user = userEvent.setup();
    const id = await createEntry({ date: '2026-11-27', title: '', content: '' }, [photo('a')]);
    renderAt(`/entry/${id}`, `/entry/${id}/edit`);
    // removing the only photo empties the entry, so leaving asks instead of saving
    await user.click(await screen.findByRole('button', { name: 'Remove photo 1' }));
    await user.click(screen.getByRole('button', { name: 'Close' }));
    await user.click(await screen.findByRole('button', { name: 'Discard' }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    expect((await getEntry(id))!.photoIds).toEqual(['a']);
    expect(await db.photos.count()).toBe(1);
  });

  it('saves a photo change when the editor is closed', async () => {
    const user = userEvent.setup();
    const id = await createEntry({ date: '2026-11-27', title: 'x', content: '' }, [photo('a')]);
    const router = renderAt(`/entry/${id}`, `/entry/${id}/edit`);
    await user.click(await screen.findByRole('button', { name: 'Remove photo 1' }));
    await user.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(router.state.location.pathname).toBe(`/entry/${id}`));
    expect((await getEntry(id))!.photoIds).toEqual([]);
    expect(await db.photos.count()).toBe(0);
  });
});

describe('viewing photos', () => {
  it('shows thumbnails on the timeline and opens a full-screen viewer', async () => {
    const user = userEvent.setup();
    const id = await createEntry({ date: '2026-11-27', title: 'Trip', content: '' }, [
      photo('a'),
      photo('b'),
    ]);
    renderAt('/');
    const card = (await screen.findByText('Trip')).closest('a')!;
    await waitFor(() =>
      expect(within(card).getAllByRole('img', { name: /^Photo/ })).toHaveLength(2),
    );

    await user.click(card);
    await user.click(await screen.findByRole('button', { name: 'Photo 2' }));
    const viewer = screen.getByRole('dialog', { name: '2 / 2' });
    await user.click(within(viewer).getByRole('button', { name: 'Next photo' }));
    expect(screen.getByRole('dialog', { name: '1 / 2' })).toBeInTheDocument();
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('dialog', { name: '2 / 2' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(id).toBeTruthy();
  });

  it('trashing an entry keeps its photos', async () => {
    const user = userEvent.setup();
    const id = await createEntry({ date: '2026-11-27', title: 'Bye', content: '' }, [photo('a')]);
    renderAt('/', `/entry/${id}`);
    await user.click(await screen.findByRole('button', { name: 'Delete' }));
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete' }),
    );
    await waitFor(async () => expect((await db.entries.get(id))!.deletedAt).toBeTruthy());
    expect(await db.photos.count()).toBe(1);
  });
});
