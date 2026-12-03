import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { createEntry, entryLabel, getEntry, listEntries } from '../data/entries';
import { monthGrid, todayISO } from '../lib/dates';
import { addRestoredEntry, renderAt, withFreshApp } from '../test/app';

withFreshApp();

describe('mood', () => {
  it('picks a mood, toggles it off, and saves a mood-only entry', async () => {
    const user = userEvent.setup();
    renderAt('/', '/new?date=2026-11-27');
    const good = await screen.findByRole('button', { name: 'good' });
    await user.click(good);
    expect(good).toHaveAttribute('aria-pressed', 'true');
    await user.click(good);
    expect(good).toHaveAttribute('aria-pressed', 'false');
    await user.click(screen.getByRole('button', { name: 'rad' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(async () => expect(await listEntries()).toHaveLength(1));
    expect((await listEntries())[0]).toMatchObject({ mood: 'rad', title: '', content: '' });
    expect(await screen.findByRole('img', { name: 'rad' })).toBeInTheDocument();
  });

  it('keeps the mood in the draft and can clear it when editing', async () => {
    const user = userEvent.setup();
    const id = await createEntry({ date: '2026-11-27', title: 'x', content: '', mood: 'bad' });
    renderAt(`/entry/${id}`, `/entry/${id}/edit`);
    const bad = await screen.findByRole('button', { name: 'bad' });
    expect(bad).toHaveAttribute('aria-pressed', 'true');
    await user.click(bad);
    expect(JSON.parse(localStorage.getItem(`draft:${id}`)!).mood).toBeUndefined();
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(async () => expect((await getEntry(id))!.mood).toBeUndefined());
  });

  it('shows the mood with its label on the entry page', async () => {
    const id = await createEntry({ date: '2026-11-27', title: 'x', content: '', mood: 'meh' });
    renderAt(`/entry/${id}`);
    expect(await screen.findByText('meh')).toBeInTheDocument();
  });
});

describe('calendar', () => {
  it('builds Sunday-first month grids', () => {
    const nov = monthGrid('2026-11'); // Nov 1, 2026 is a Sunday
    expect(nov[0]).toBe('2026-11-01');
    expect(nov.length % 7).toBe(0);
    const feb = monthGrid('2026-02'); // Feb 1, 2026 is a Sunday; 28 days
    expect(feb.filter(Boolean)).toHaveLength(28);
    expect(monthGrid('2026-12')[2]).toBe('2026-12-01'); // Tuesday
  });

  it('shows the latest mood big with an entry count, and empty days as + rings', async () => {
    // distinct createdAt values so "newest" is well defined even on a fast machine
    let clock = Date.UTC(2026, 10, 28);
    const now = vi.spyOn(Date, 'now').mockImplementation(() => (clock += 1000));
    // several entries on one day only come from a restored backup
    for (const mood of ['rad', 'good', 'meh', 'bad', 'awful'] as const)
      await addRestoredEntry({ date: '2026-11-27', title: mood, mood, createdAt: Date.now() });
    await addRestoredEntry({ date: '2026-11-27', title: 'newest, no mood', createdAt: Date.now() });
    await createEntry({ date: '2026-11-03', title: 'plain', content: '' });
    now.mockRestore();
    renderAt('/calendar?month=2026-11');

    // the newest entry has no mood, so the newest one that does ("awful") is shown
    const day = await screen.findByRole('button', {
      name: 'Friday, November 27, 2026, 6 entries, awful',
    });
    expect(day.querySelectorAll('svg.mood-face')).toHaveLength(1);
    expect(within(day).getByText('6')).toHaveClass('day-count');

    const plain = screen.getByRole('button', { name: 'Tuesday, November 3, 2026, 1 entry' });
    expect(plain.querySelector('.day-written')).not.toBeNull();
    expect(plain.querySelector('.day-count')).toBeNull();

    const empty = screen.getByRole('button', { name: 'Monday, November 9, 2026' });
    expect(empty.querySelector('.day-empty svg')).not.toBeNull();
  });

  it('opens the entry of a day that has one', async () => {
    const user = userEvent.setup();
    const id = await createEntry({ date: '2026-11-27', title: 'Only one', content: '' });
    const router = renderAt('/calendar?month=2026-11');
    // wait for the count in the name: before the entries load, the day still looks empty
    await user.click(
      await screen.findByRole('button', { name: 'Friday, November 27, 2026, 1 entry' }),
    );
    await waitFor(() => expect(router.state.location.pathname).toBe(`/entry/${id}`));
  });

  it('lists the entries of a day that has several (after a restore)', async () => {
    const user = userEvent.setup();
    await addRestoredEntry({ id: 'a', date: '2026-11-27', title: '', content: '\nFirst line' });
    await addRestoredEntry({ id: 'b', date: '2026-11-27', title: 'Second' });
    const router = renderAt('/calendar?month=2026-11');
    await user.click(
      await screen.findByRole('button', { name: 'Friday, November 27, 2026, 2 entries' }),
    );
    const list = screen.getByRole('region', { name: 'Friday, November 27, 2026' });
    expect(within(list).queryByRole('link', { name: 'Add' })).toBeNull();
    await user.click(within(list).getByText('First line'));
    await waitFor(() => expect(router.state.location.pathname).toBe('/entry/a'));
  });

  it('goes straight to a new entry on an empty day', async () => {
    const user = userEvent.setup();
    const router = renderAt('/calendar?month=2026-11');
    await user.click(await screen.findByRole('button', { name: 'Monday, November 9, 2026' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/new'));
    expect(router.state.location.search).toBe('?date=2026-11-09');
    expect(await screen.findByLabelText('Date')).toHaveValue('2026-11-09');
  });

  it('switches months and jumps back to today', async () => {
    const user = userEvent.setup();
    renderAt('/calendar?month=2026-01');
    expect(await screen.findByRole('heading', { name: 'January 2026' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Previous month' }));
    expect(screen.getByRole('heading', { name: 'December 2025' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Next month' }));
    await user.click(screen.getByRole('button', { name: 'Next month' }));
    expect(screen.getByRole('heading', { name: 'February 2026' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Today' }));
    const now = new Date(`${todayISO()}T00:00`);
    const label = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    expect(screen.getByRole('heading', { name: label })).toBeInTheDocument();
  });
});

describe('entryLabel', () => {
  it('falls back from title to first content line to Untitled', () => {
    expect(entryLabel({ title: 'T', content: 'c' }, 'Untitled')).toBe('T');
    expect(entryLabel({ title: '', content: '\n  hi  \nthere' }, 'Untitled')).toBe('hi');
    expect(entryLabel({ title: '', content: ' \n ' }, 'Untitled')).toBe('Untitled');
  });
});

describe('missing mood on the timeline', () => {
  it('marks only the entries without a mood', async () => {
    await createEntry({ date: '2026-11-27', title: 'has one', content: '', mood: 'good' });
    await createEntry({ date: '2026-11-26', title: 'forgot', content: '' });
    renderAt('/');
    const card = (await screen.findByText('forgot')).closest('a')!;
    expect(within(card).getByRole('img', { name: 'No mood yet' })).toBeInTheDocument();
    const other = screen.getByText('has one').closest('a')!;
    expect(within(other).queryByRole('img', { name: 'No mood yet' })).toBeNull();
    expect(within(other).getByRole('img', { name: 'good' })).toBeInTheDocument();
  });

  it('asks "How was your day?" in the editor', async () => {
    renderAt('/new');
    expect(await screen.findByRole('group', { name: 'How was your day?' })).toBeInTheDocument();
  });
});

describe('calendar swipe', () => {
  const swipe = (el: Element, dx: number, dy = 0) => {
    fireEvent.touchStart(el, { touches: [{ clientX: 200, clientY: 300 }] });
    fireEvent.touchEnd(el, { changedTouches: [{ clientX: 200 + dx, clientY: 300 + dy }] });
  };

  it('changes month with horizontal swipes and ignores vertical ones', async () => {
    renderAt('/calendar?month=2026-11');
    await screen.findByRole('heading', { name: 'November 2026' });
    const grid = document.querySelector('.calendar')!;
    swipe(grid, -120);
    expect(await screen.findByRole('heading', { name: 'December 2026' })).toBeInTheDocument();
    // a swipe during the previous one's slide is ignored, so wait for each month
    swipe(grid, 120);
    expect(await screen.findByRole('heading', { name: 'November 2026' })).toBeInTheDocument();
    swipe(grid, 120);
    expect(await screen.findByRole('heading', { name: 'October 2026' })).toBeInTheDocument();
    swipe(grid, -60, 200); // scrolling down, not a swipe
    expect(screen.getByRole('heading', { name: 'October 2026' })).toBeInTheDocument();
  });
});
