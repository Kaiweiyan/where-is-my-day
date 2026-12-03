import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { moveToTrash } from '../data/entries';
import { addDays, formatMonth, monthOf, todayISO } from '../lib/dates';
import { addRestoredEntry, renderAt, withFreshApp } from '../test/app';

withFreshApp();

const today = todayISO();
const ago = (n: number) => addDays(today, -n);

/** The number shown on a tile, read from its label. */
async function tile(label: string) {
  const name = await screen.findByText(label);
  return name.parentElement!.querySelector('b')!.textContent;
}

describe('stats page', () => {
  it('is a tab next to Calendar', async () => {
    const user = userEvent.setup();
    renderAt('/');
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(
      within(nav)
        .getAllByRole('link')
        .map((a) => a.textContent),
    ).toEqual(['Journal', 'Calendar', 'Stats', 'Settings']);
    await user.click(within(nav).getByRole('link', { name: 'Stats' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Stats' })).toBeInTheDocument();
  });

  it('counts days, streaks and photos over all time, leaving out the trash', async () => {
    // a run of 3 ending yesterday (today not written yet), and an older run of 4
    for (const n of [1, 2, 3, 10, 11, 12, 13])
      await addRestoredEntry({ date: ago(n), title: `d${n}` });
    await addRestoredEntry({ date: ago(1), title: 'same day again', photoIds: ['p1', 'p2'] });
    await addRestoredEntry({ date: ago(20), title: 'trashed', id: 'gone' });
    await moveToTrash('gone');
    renderAt('/stats');
    expect(await tile('Days written')).toBe('7');
    expect(await tile('Current streak')).toBe('3days');
    expect(await tile('Longest streak')).toBe('4days');
    expect(await tile('Photos')).toBe('2');
  });

  it('shows empty messages without entries', async () => {
    renderAt('/stats');
    expect(await tile('Days written')).toBe('0');
    expect(await tile('Current streak')).toBe('0days');
    expect(screen.getAllByText('No moods yet')).toHaveLength(2);
    expect(screen.getByText('No tags yet')).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: `${today.slice(0, 4)}: 0 days written` }),
    ).toBeInTheDocument();
  });

  it('shows the mood mix and top tags of the month, and switches to the year', async () => {
    const user = userEvent.setup();
    await addRestoredEntry({ date: '2026-11-01', title: 'a', mood: 'good', tags: ['work'] });
    await addRestoredEntry({ date: '2026-11-02', title: 'b', mood: 'good', tags: ['work', 'run'] });
    await addRestoredEntry({ date: '2026-11-03', title: 'c', mood: 'awful' });
    await addRestoredEntry({ date: '2026-11-04', title: 'd' });
    await addRestoredEntry({ date: '2026-03-01', title: 'e', mood: 'rad', tags: ['trip'] });
    renderAt('/stats?month=2026-11');

    expect(await screen.findByRole('heading', { name: 'November 2026' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Mood by day' })).toBeInTheDocument();
    const mix = screen.getByRole('region', { name: /Mood mix/ });
    expect(within(mix).getByText('· 4 days', { exact: false })).toBeInTheDocument();
    const legend = within(mix)
      .getAllByRole('listitem')
      .map((li) => li.textContent);
    expect(legend).toEqual(['00%', '267%', '00%', '00%', '133%']);
    expect(within(mix).getByText('1 day has no mood')).toBeInTheDocument();

    const tags = screen.getByRole('region', { name: 'Top tags' });
    const links = within(tags).getAllByRole('link');
    expect(links.map((a) => a.getAttribute('aria-label'))).toEqual([
      '#work, 2 entries',
      '#run, 1 entry',
    ]);
    expect(links[0]).toHaveAttribute('href', '/search?tag=work');

    await user.click(screen.getByRole('button', { name: 'Year' }));
    expect(await screen.findByRole('heading', { name: '2026' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Average mood by week' })).toBeInTheDocument();
    expect(
      within(screen.getByRole('region', { name: /Mood mix/ })).getByText('· 5 days', {
        exact: false,
      }),
    );
    expect(
      within(screen.getByRole('region', { name: 'Top tags' }))
        .getAllByRole('link')
        .map((a) => a.getAttribute('aria-label')),
    ).toContain('#trip, 1 entry');
    expect(screen.getByRole('img', { name: '2026: 5 days written' })).toBeInTheDocument();
  });

  it('steps through months and years and goes back to a month', async () => {
    const user = userEvent.setup();
    renderAt('/stats');
    const thisMonth = monthOf(today);
    expect(
      await screen.findByRole('heading', { name: formatMonth(`${thisMonth}-01`) }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Year' }));
    await user.click(screen.getByRole('button', { name: 'Previous year' }));
    const lastYear = String(Number(today.slice(0, 4)) - 1);
    expect(await screen.findByRole('heading', { name: lastYear })).toBeInTheDocument();
    // another year goes back to its January
    await user.click(screen.getByRole('button', { name: 'Month' }));
    expect(await screen.findByRole('heading', { name: `January ${lastYear}` })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Previous month' }));
    expect(await screen.findByRole('heading', { name: `December ${Number(lastYear) - 1}` }));
  });
});
