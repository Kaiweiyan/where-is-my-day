import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createEntry } from '../data/entries';
import { DAY_MS, reloadBackupStatus } from '../lib/backupStatus';
import { downloadFile } from '../lib/download';
import { todayISO } from '../lib/dates';
import { renderAt, withFreshApp } from '../test/app';

vi.mock('../lib/download', () => ({ downloadFile: vi.fn() }));

withFreshApp();
beforeEach(() => vi.mocked(downloadFile).mockClear());

const reminder = () => screen.queryByRole('region', { name: 'Back up your diary' });

describe('backup reminder on the timeline', () => {
  it('is hidden while the diary is empty', async () => {
    renderAt('/');
    await screen.findByText('Start your first entry');
    expect(reminder()).toBeNull();
  });

  it('asks to back up when never backed up, and Back up now downloads one file', async () => {
    const user = userEvent.setup();
    await createEntry({ date: '2026-11-29', title: 'x', content: '' });
    renderAt('/');
    const bar = await screen.findByRole('region', { name: 'Back up your diary' });
    expect(bar).toHaveTextContent("It's stored only in this browser.");
    await user.click(within(bar).getByRole('button', { name: 'Back up now' }));
    const done = await screen.findByRole('alertdialog', { name: 'Backup downloaded' });
    expect(done).toHaveTextContent(/1 entry · 0 photos/);
    expect(done).toHaveTextContent(`Saved as where-is-my-day-${todayISO()}.zip`);
    await waitFor(() => expect(reminder()).toBeNull());
    expect(downloadFile).toHaveBeenCalledOnce();
    expect(vi.mocked(downloadFile).mock.calls[0][1]).toBe(`where-is-my-day-${todayISO()}.zip`);
    expect(Number(localStorage.getItem('lastBackupAt'))).toBeGreaterThan(0);
  });

  it('mentions how old the last backup is, and Later hides it for a day', async () => {
    const user = userEvent.setup();
    localStorage.setItem('lastBackupAt', String(Date.now() - 9 * DAY_MS));
    reloadBackupStatus();
    await createEntry({ date: '2026-11-29', title: 'x', content: '' });
    renderAt('/');
    const bar = await screen.findByRole('region', { name: 'Back up your diary' });
    expect(bar).toHaveTextContent('Your last backup was 9 days ago.');
    await user.click(within(bar).getByRole('button', { name: 'Later' }));
    expect(reminder()).toBeNull();
    const until = Number(localStorage.getItem('backupReminderSnoozedUntil'));
    expect(until - Date.now()).toBeGreaterThan(DAY_MS - 5000);
  });

  it('stays hidden after a recent backup', async () => {
    localStorage.setItem('lastBackupAt', String(Date.now() - 2 * DAY_MS));
    reloadBackupStatus();
    await createEntry({ date: '2026-11-29', title: 'x', content: '' });
    renderAt('/');
    await screen.findByText('x');
    expect(reminder()).toBeNull();
  });
});

describe('backup section in settings', () => {
  it('warns, shows the last backup, and records a new one', async () => {
    const user = userEvent.setup();
    renderAt('/settings');
    expect(
      await screen.findByText(/Clearing browser data or uninstalling the app/),
    ).toBeInTheDocument();
    expect(screen.getByText('Never backed up')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Download backup' }));
    expect(await screen.findByText('Last backup: today')).toBeInTheDocument();
    expect(downloadFile).toHaveBeenCalledOnce();
  });
});
