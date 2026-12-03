import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createEntry, moveToTrash } from '../data/entries';
import { renderAt, withFreshApp } from '../test/app';

withFreshApp();

beforeEach(async () => {
  // distinct createdAt values: entries made in the same millisecond have no defined order
  let clock = Date.UTC(2026, 10, 29);
  const now = vi.spyOn(Date, 'now').mockImplementation(() => (clock += 1000));
  let day = 24; // one entry per day; later entries get later days
  const add = (title: string, extra: object) =>
    createEntry({ date: `2026-11-${++day}`, title, content: '', ...extra });
  await add('Café visit', { mood: 'good', tags: ['Travel'] });
  await add('雨天散步', { mood: 'meh', content: '傘下很安靜', tags: ['walk'] });
  await add('Quiet day', { content: 'nothing special' });
  await add('Big trip', { mood: 'rad', tags: ['Travel'] });
  await moveToTrash(await add('Trashed travel', { mood: 'rad', tags: ['Travel'] }));
  now.mockRestore();
});

const titles = () => screen.queryAllByRole('heading', { level: 3 }).map((h) => h.textContent);
const box = () => screen.getByRole('searchbox', { name: 'Search your diary' });
const mood = (name: string) =>
  within(screen.getByRole('group', { name: 'Mood' })).getByRole('button', { name });

describe('search', () => {
  it('is opened from the journal and starts with a hint', async () => {
    const user = userEvent.setup();
    renderAt('/');
    await user.click(await screen.findByRole('link', { name: 'Search' }));
    expect(await screen.findByText('Type to search, or pick a mood or tag.')).toBeInTheDocument();
    expect(box()).toHaveFocus();
  });

  it('matches title, content, and tags, ignoring case and a leading #', async () => {
    const user = userEvent.setup();
    renderAt('/search');
    await screen.findByRole('group', { name: 'Tags' });
    await user.type(box(), 'CAFÉ');
    expect(titles()).toEqual(['Café visit']);
    await user.clear(box());
    await user.type(box(), '傘下');
    expect(titles()).toEqual(['雨天散步']);
    await user.clear(box());
    await user.type(box(), '#trav');
    expect(titles()).toEqual(['Big trip', 'Café visit']); // trashed one excluded
    await user.clear(box());
    await user.type(box(), 'zzz');
    expect(screen.getByText('No entries found')).toBeInTheDocument();
  });

  it('combines filters: any within a kind, all across kinds', async () => {
    const user = userEvent.setup();
    renderAt('/search');
    await screen.findByRole('group', { name: 'Tags' });
    await user.click(mood('good'));
    await user.click(mood('meh'));
    expect(titles()).toEqual(['雨天散步', 'Café visit']);
    await user.click(screen.getByRole('button', { name: '#Travel' }));
    expect(titles()).toEqual(['Café visit']);
    await user.type(box(), 'quiet');
    expect(titles()).toEqual([]);
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    await user.click(mood('No mood'));
    expect(titles()).toEqual(['Quiet day']);
  });

  it('keeps the criteria in the address, so coming back restores them', async () => {
    const user = userEvent.setup();
    const router = renderAt('/', '/search?tag=walk');
    expect(await screen.findByRole('button', { name: '#walk' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await user.type(box(), '散步');
    await user.click(screen.getByText('雨天散步'));
    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/entry\//));
    await user.click(await screen.findByRole('button', { name: 'Back' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/search'));
    expect(box()).toHaveValue('散步');
    await waitFor(() => expect(titles()).toEqual(['雨天散步'])); // entries load afterwards
  });
});
