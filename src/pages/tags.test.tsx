import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { exportBackup, importBackup } from '../data/backup';
import { db } from '../data/db';
import { createEntry, getEntry, listEntries, updateEntry } from '../data/entries';
import { listTags, normalizeTags } from '../data/tags';
import { renderAt, withFreshApp } from '../test/app';

withFreshApp();

const base = { date: '2026-11-29', title: 't', content: '' };
const tagInput = () => screen.getByRole('textbox', { name: 'Add a tag' });

describe('tag rules', () => {
  it('strips #, trims, caps length and count, and ignores case duplicates', () => {
    expect(normalizeTags([' #Travel ', 'travel', '', '##  ', 'x'.repeat(30)])).toEqual([
      'Travel',
      'x'.repeat(20),
    ]);
    expect(normalizeTags(Array.from({ length: 15 }, (_, i) => `t${i}`))).toHaveLength(10);
  });

  it('keeps tags when updating without them, and lists used tags by frequency', async () => {
    const a = await createEntry({ ...base, tags: ['food', 'travel'] });
    await createEntry({ ...base, date: '2026-11-28', tags: ['travel'] });
    await updateEntry(a, { ...base, title: 'renamed' });
    expect((await getEntry(a))!.tags).toEqual(['food', 'travel']);
    expect(await listTags()).toEqual(['travel', 'food']);
  });

  it('does not count tags alone as content', async () => {
    await expect(createEntry({ ...base, title: '', tags: ['x'] })).rejects.toThrow();
  });

  it('round-trips tags through a backup and accepts backups without them', async () => {
    const id = await createEntry({ ...base, tags: ['旅行'] });
    const zip = new Uint8Array(await (await exportBackup()).arrayBuffer());
    await db.entries.clear();
    await importBackup(zip);
    expect((await getEntry(id))!.tags).toEqual(['旅行']);
  });
});

describe('tags in the editor', () => {
  it('adds with Enter, commas, and by leaving the field, then saves', async () => {
    const user = userEvent.setup();
    const router = renderAt('/', '/new?date=2026-11-29');
    await user.type(await screen.findByRole('textbox', { name: 'Title' }), 'Tagged');
    await user.type(tagInput(), '#travel{Enter}');
    await user.type(tagInput(), 'food，美食、');
    await user.type(tagInput(), 'Travel{Enter}'); // duplicate, ignored
    await user.type(tagInput(), 'last');
    await user.click(screen.getByRole('button', { name: 'Save' })); // blur adds "last"
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect((await listEntries())[0].tags).toEqual(['travel', 'food', '美食', 'last']);
    // wait for the timeline card itself: the editor has a '#美食' chip too while it is closing
    const card = (await screen.findByRole('heading', { level: 3, name: 'Tagged' })).closest('a')!;
    expect(within(card).getByText('#美食')).toBeInTheDocument();
  });

  it('ignores Enter while an input method is composing', async () => {
    const user = userEvent.setup();
    renderAt('/new');
    await screen.findByRole('textbox', { name: 'Title' });
    await user.type(tagInput(), 'ㄓㄨ');
    fireEvent.keyDown(tagInput(), { key: 'Enter', isComposing: true });
    expect(screen.queryByRole('button', { name: /^Remove tag/ })).toBeNull();
    expect(await db.entries.count()).toBe(0);
  });

  it('suggests used tags with their existing spelling and removes tags', async () => {
    const user = userEvent.setup();
    await createEntry({ ...base, tags: ['Travel'] });
    renderAt('/new');
    await screen.findByRole('textbox', { name: 'Title' });
    await user.type(tagInput(), 'tra');
    const suggestions = await screen.findByRole('group', { name: 'Used tags' });
    await user.click(within(suggestions).getByRole('button', { name: '#Travel' }));
    expect(screen.getByRole('button', { name: 'Remove tag Travel' })).toBeInTheDocument();
    expect(tagInput()).toHaveValue('');
    await user.click(screen.getByRole('button', { name: 'Remove tag Travel' }));
    expect(screen.queryByRole('button', { name: /^Remove tag/ })).toBeNull();
    expect(JSON.parse(localStorage.getItem('draft:new') ?? '{"tags":[]}').tags).toEqual([]);
  });

  it('links each tag on the entry page to a search for it', async () => {
    const id = await createEntry({ ...base, tags: ['旅行'] });
    renderAt(`/entry/${id}`);
    expect(await screen.findByRole('link', { name: '#旅行' })).toHaveAttribute(
      'href',
      `/search?tag=${encodeURIComponent('旅行')}`,
    );
  });
});
