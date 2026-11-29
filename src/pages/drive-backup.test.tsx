import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { exportBackup } from '../data/backup';
import { db } from '../data/db';
import {
  DriveError,
  downloadDriveBackup,
  listDriveBackups,
  uploadDriveBackup,
} from '../data/drive';
import { createEntry } from '../data/entries';
import { getAccessToken, SignInCancelledError } from '../lib/googleAuth';
import { renderAt, withFreshApp } from '../test/app';

vi.mock('../config', () => ({ GOOGLE_CLIENT_ID: 'test-client.apps.googleusercontent.com' }));
vi.mock('../lib/googleAuth', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/googleAuth')>()),
  loadGoogleSignIn: vi.fn(async () => {}),
  getAccessToken: vi.fn(async () => 'tok'),
}));
vi.mock('../data/drive', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../data/drive')>()),
  uploadDriveBackup: vi.fn(async () => {}),
  listDriveBackups: vi.fn(async () => []),
  downloadDriveBackup: vi.fn(),
}));

withFreshApp();
beforeEach(() => vi.clearAllMocks());

const backUp = () => screen.getByRole('button', { name: 'Back up to Google Drive' });
const twoBackups = [
  { id: 'b2', name: 'b2.zip', size: 2048, createdTime: '2026-11-29T07:30:00Z' },
  { id: 'b1', name: 'b1.zip', size: 1024, createdTime: '2026-11-20T07:30:00Z' },
];

describe('Google Drive backup feedback', () => {
  it('shows real upload progress, then a summary', async () => {
    const user = userEvent.setup();
    await createEntry({ date: '2026-11-29', title: 'x', content: '' });
    let finish!: () => void;
    vi.mocked(uploadDriveBackup).mockImplementationOnce((_token, _zip, _name, onProgress) => {
      onProgress?.(0.45);
      return new Promise<void>((resolve) => (finish = resolve));
    });
    renderAt('/settings');
    await screen.findByRole('heading', { name: 'Backup' });
    await user.click(backUp());

    const progress = await screen.findByRole('dialog', { name: 'Backing up' });
    await waitFor(() => expect(progress).toHaveTextContent('Uploading… 45%'));
    expect(within(progress).getByRole('progressbar')).toHaveAttribute('aria-valuenow', '45');
    expect(progress).toHaveTextContent('Keep the app open.');
    expect(within(progress).queryByRole('button')).toBeNull(); // can't be dismissed mid-upload

    finish();
    const done = await screen.findByRole('alertdialog', { name: 'Backed up to Google Drive' });
    expect(done).toHaveTextContent(/1 entry · 0 photos · \d/);
    expect(done).toHaveTextContent(/Today at \d/);
    expect(screen.getByText('Last backup: today')).toBeInTheDocument();
    const [token, , name] = vi.mocked(uploadDriveBackup).mock.calls[0];
    expect(token).toBe('tok');
    expect(name).toMatch(/^where-is-my-day-\d{4}-\d{2}-\d{2}-\d{4}\.zip$/);
    await user.click(within(done).getByRole('button', { name: 'Done' }));
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('explains failures and can try again', async () => {
    const user = userEvent.setup();
    renderAt('/settings');
    await screen.findByRole('heading', { name: 'Backup' });
    vi.mocked(getAccessToken).mockRejectedValueOnce(new SignInCancelledError('popup_closed'));
    await user.click(backUp());
    let failed = await screen.findByRole('alertdialog', { name: 'Backup failed' });
    expect(failed).toHaveTextContent('Google sign-in was cancelled.');
    await user.click(within(failed).getByRole('button', { name: 'Close' }));

    vi.mocked(uploadDriveBackup).mockRejectedValueOnce(new DriveError(500));
    await user.click(backUp());
    failed = await screen.findByRole('alertdialog', { name: 'Backup failed' });
    expect(failed).toHaveTextContent("Couldn't reach Google Drive.");
    await user.click(within(failed).getByRole('button', { name: 'Try again' }));
    expect(
      await screen.findByRole('alertdialog', { name: 'Backed up to Google Drive' }),
    ).toBeInTheDocument();
  });

  it('can cancel while waiting for Google sign-in, and then does nothing', async () => {
    const user = userEvent.setup();
    let signIn!: (token: string) => void;
    vi.mocked(getAccessToken).mockImplementationOnce(() => new Promise((r) => (signIn = r)));
    renderAt('/settings');
    await screen.findByRole('heading', { name: 'Backup' });
    await user.click(backUp());
    const dialog = await screen.findByRole('dialog', { name: 'Backing up' });
    expect(dialog).toHaveTextContent('Waiting for Google sign-in…');
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    signIn('late');
    await new Promise((r) => setTimeout(r, 20));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(uploadDriveBackup).not.toHaveBeenCalled();
  });

  it('says when Drive has no backups yet', async () => {
    const user = userEvent.setup();
    renderAt('/settings');
    await user.click(await screen.findByRole('button', { name: 'Restore from Google Drive' }));
    const info = await screen.findByRole('alertdialog', { name: 'No backups yet' });
    expect(info).toHaveTextContent('No backups in Google Drive yet.');
  });

  it('confirms before restoring, then reports the result and opens the journal', async () => {
    const user = userEvent.setup();
    await createEntry({ date: '2026-11-29', title: 'From Drive', content: '' });
    const bytes = new Uint8Array(await (await exportBackup()).arrayBuffer());
    await db.entries.clear();
    vi.mocked(listDriveBackups).mockResolvedValueOnce(twoBackups);
    vi.mocked(downloadDriveBackup).mockResolvedValueOnce(bytes.buffer);

    const router = renderAt('/settings');
    await user.click(await screen.findByRole('button', { name: 'Restore from Google Drive' }));
    const list = await screen.findByRole('region', { name: 'Backups in Google Drive' });
    const items = within(list).getAllByRole('button');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('2.0 KB');

    await user.click(items[0]);
    let confirm = screen.getByRole('alertdialog', { name: 'Restore this backup?' });
    expect(confirm).toHaveTextContent('nothing on this device is deleted');
    await user.click(within(confirm).getByRole('button', { name: 'Cancel' }));
    expect(downloadDriveBackup).not.toHaveBeenCalled();

    await user.click(items[0]);
    confirm = screen.getByRole('alertdialog', { name: 'Restore this backup?' });
    await user.click(within(confirm).getByRole('button', { name: 'Restore' }));
    const done = await screen.findByRole('alertdialog', { name: 'Restore complete' });
    expect(done).toHaveTextContent('Added 1 · Updated 0 · Skipped 0');
    expect(vi.mocked(downloadDriveBackup).mock.calls[0].slice(0, 3)).toEqual(['tok', 'b2', 2048]);
    await user.click(within(done).getByRole('button', { name: 'View journal' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect(await screen.findByText('From Drive')).toBeInTheDocument();
  });
});
