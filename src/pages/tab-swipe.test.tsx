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

/** A swipe takes the slide time plus a render; give it room on a busy machine. */
const SETTLED = { timeout: 3000 };

const title = () => screen.getByRole('heading', { level: 1 }).textContent;
const thisMonth = () => formatMonth(`${monthOf(todayISO())}-01`);

describe('swiping between tabs', () => {
  it('moves right through the tabs and back', async () => {
    renderAt('/stats');
    await screen.findByRole('heading', { level: 1, name: 'Stats' });
    swipe(screen.getByRole('main'), -400);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Settings' }, SETTLED),
    ).toBeInTheDocument();
    swipe(screen.getByRole('main'), 400);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Stats' }, SETTLED),
    ).toBeInTheDocument();
  });

  it('shows both neighbours while dragging, and they cannot be used', async () => {
    renderAt('/calendar');
    await screen.findByRole('heading', { level: 1, name: thisMonth() });
    swipe(screen.getByRole('main'), -100, { lift: false });
    const previews = await waitFor(() => {
      const found = document.querySelectorAll('.tab-preview');
      expect(found).toHaveLength(2);
      return found;
    });
    for (const p of previews) {
      expect(p).toHaveAttribute('inert');
      expect(p).toHaveAttribute('aria-hidden', 'true');
    }
    expect(await within(previews[0] as HTMLElement).findByText('Where Is My Day?')).toBeTruthy();
    expect(await within(previews[1] as HTMLElement).findByText('Stats')).toBeTruthy();
  });

  it('snaps back on a short drag, and at the first and last tab', async () => {
    renderAt('/');
    await screen.findByRole('heading', { level: 1, name: 'Where Is My Day?' });
    swipe(screen.getByRole('main'), -20); // too short to be a flick or a quarter of the width
    await waitFor(() => expect(document.querySelectorAll('.tab-preview')).toHaveLength(0), SETTLED);
    expect(title()).toBe('Where Is My Day?');
    swipe(screen.getByRole('main'), 400); // nothing left of Journal
    await new Promise((r) => setTimeout(r, 300));
    expect(title()).toBe('Where Is My Day?');
  });

  it('can be swiped on the bottom bar too', async () => {
    renderAt('/');
    await screen.findByRole('heading', { level: 1, name: 'Where Is My Day?' });
    swipe(screen.getByRole('navigation', { name: 'Main' }), -400);
    expect(
      await screen.findByRole('heading', { level: 1, name: thisMonth() }, SETTLED),
    ).toBeInTheDocument();
  });

  it('leaves the calendar grid to change months, and edge touches to the browser', async () => {
    renderAt('/calendar');
    await screen.findByRole('heading', { level: 1, name: thisMonth() });
    const grid = document.querySelector('.calendar')!;
    swipe(grid, -400);
    await waitFor(() => expect(title()).not.toBe(thisMonth()), SETTLED);
    expect(document.querySelectorAll('.tab-preview')).toHaveLength(0);
    const month = title();

    swipe(screen.getByRole('main'), -300, { from: 10 }); // starts at the screen edge
    await new Promise((r) => setTimeout(r, 300));
    expect(title()).toBe(month);
  });

  it('ignores vertical drags', async () => {
    renderAt('/stats');
    await screen.findByRole('heading', { level: 1, name: 'Stats' });
    const main = screen.getByRole('main');
    fireEvent.touchStart(main, { touches: [{ clientX: X, clientY: Y }] });
    fireEvent.touchMove(main, { touches: [{ clientX: X - 10, clientY: Y - 80 }] });
    fireEvent.touchMove(main, { touches: [{ clientX: X - 300, clientY: Y - 100 }] });
    fireEvent.touchEnd(main, { changedTouches: [{ clientX: X - 300, clientY: Y - 100 }] });
    await new Promise((r) => setTimeout(r, 300));
    expect(title()).toBe('Stats');
    expect(document.querySelectorAll('.tab-preview')).toHaveLength(0);
  });
});
