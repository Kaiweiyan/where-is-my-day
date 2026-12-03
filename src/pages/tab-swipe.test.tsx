import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { formatMonth, monthOf, todayISO } from '../lib/dates';
import { renderAt, withFreshApp } from '../test/app';

withFreshApp();

const X = 500; // well away from the screen edges (jsdom's window is 1024px wide)
const Y = 300;

/** A finger drag by dx on `el`, with one move in between like a real touch. */
function swipe(el: Element, dx: number, { from = X, lift = true } = {}) {
  fireEvent.touchStart(el, { touches: [{ clientX: from, clientY: Y }] });
  fireEvent.touchMove(el, { touches: [{ clientX: from + dx / 2, clientY: Y }] });
  fireEvent.touchMove(el, { touches: [{ clientX: from + dx, clientY: Y }] });
  if (lift) fireEvent.touchEnd(el, { changedTouches: [{ clientX: from + dx, clientY: Y }] });
}

/** A swipe takes the slide time plus a render; give it plenty of room on a busy machine. */
const SETTLED = { timeout: 5000 };

/** The opened tab draws first and the other three load right after; wait for all of them. */
const allTabsLoaded = () =>
  waitFor(() => expect(document.querySelectorAll('.tab-pane h1')).toHaveLength(4));

const title = () => screen.getByRole('heading', { level: 1 }).textContent;
const thisMonth = () => formatMonth(`${monthOf(todayISO())}-01`);

describe('swiping between tabs', { timeout: 20_000 }, () => {
  it('moves right through the tabs and back', async () => {
    renderAt('/stats');
    await screen.findByRole('heading', { level: 1, name: 'Stats' });
    await allTabsLoaded();
    swipe(screen.getByRole('main'), -400);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Settings' }, SETTLED),
    ).toBeInTheDocument();
    swipe(screen.getByRole('main'), 400);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Stats' }, SETTLED),
    ).toBeInTheDocument();
  });

  it('keeps all four tabs loaded, showing the neighbours beside it while dragging', async () => {
    renderAt('/calendar');
    await screen.findByRole('heading', { level: 1, name: thisMonth() });
    await allTabsLoaded();
    const panes = [...document.querySelectorAll<HTMLElement>('.tab-pane')];
    expect(panes).toHaveLength(4);
    for (const p of [panes[0], panes[2], panes[3]]) {
      expect(p).toHaveAttribute('inert');
      expect(p).toHaveAttribute('aria-hidden', 'true');
    }
    expect(await within(panes[0]).findByText('Where Is My Day?')).toBeTruthy();
    expect(await within(panes[2]).findByText('Stats')).toBeTruthy();
    expect(await within(panes[3]).findByText('Settings')).toBeTruthy();

    swipe(screen.getByRole('main'), -100, { lift: false });
    expect(panes.map((p) => p.hasAttribute('data-peek'))).toEqual([true, false, true, false]);
  });

  it('switches without reloading the page it goes to', async () => {
    renderAt('/stats');
    await screen.findByRole('heading', { level: 1, name: 'Stats' });
    await allTabsLoaded();
    // the other tabs load right after the first one is drawn
    const settingsTitle = await within(
      document.querySelectorAll<HTMLElement>('.tab-pane')[3],
    ).findByText('Settings');
    swipe(screen.getByRole('main'), -400);
    const shown = await screen.findByRole('heading', { level: 1, name: 'Settings' }, SETTLED);
    expect(shown).toBe(settingsTitle); // the same element: nothing was mounted again
    expect(document.querySelectorAll('[data-peek]')).toHaveLength(0);
  });

  it('snaps back on a short drag, and at the first and last tab', async () => {
    renderAt('/');
    await screen.findByRole('heading', { level: 1, name: 'Where Is My Day?' });
    await allTabsLoaded();
    swipe(screen.getByRole('main'), -20); // too short to be a flick or a quarter of the width
    await waitFor(() => expect(document.querySelectorAll('[data-peek]')).toHaveLength(0), SETTLED);
    expect(title()).toBe('Where Is My Day?');
    swipe(screen.getByRole('main'), 400); // nothing left of Journal
    await new Promise((r) => setTimeout(r, 300));
    expect(title()).toBe('Where Is My Day?');
  });

  it('can be swiped on the bottom bar too', async () => {
    renderAt('/');
    await screen.findByRole('heading', { level: 1, name: 'Where Is My Day?' });
    await allTabsLoaded();
    swipe(screen.getByRole('navigation', { name: 'Main' }), -400);
    expect(
      await screen.findByRole('heading', { level: 1, name: thisMonth() }, SETTLED),
    ).toBeInTheDocument();
  });

  it('leaves the calendar grid to change months, and edge touches to the browser', async () => {
    renderAt('/calendar');
    await screen.findByRole('heading', { level: 1, name: thisMonth() });
    await allTabsLoaded();
    const grid = document.querySelector('.calendar')!;
    swipe(grid, -400);
    await waitFor(() => expect(title()).not.toBe(thisMonth()), SETTLED);
    expect(document.querySelectorAll('[data-peek]')).toHaveLength(0);
    const month = title();

    swipe(screen.getByRole('main'), -300, { from: 10 }); // starts at the screen edge
    await new Promise((r) => setTimeout(r, 300));
    expect(title()).toBe(month);
  });

  it('ignores vertical drags', async () => {
    renderAt('/stats');
    await screen.findByRole('heading', { level: 1, name: 'Stats' });
    await allTabsLoaded();
    const main = screen.getByRole('main');
    fireEvent.touchStart(main, { touches: [{ clientX: X, clientY: Y }] });
    fireEvent.touchMove(main, { touches: [{ clientX: X - 10, clientY: Y - 80 }] });
    fireEvent.touchMove(main, { touches: [{ clientX: X - 300, clientY: Y - 100 }] });
    fireEvent.touchEnd(main, { changedTouches: [{ clientX: X - 300, clientY: Y - 100 }] });
    await new Promise((r) => setTimeout(r, 300));
    expect(title()).toBe('Stats');
    expect(document.querySelectorAll('[data-peek]')).toHaveLength(0);
  });
});
