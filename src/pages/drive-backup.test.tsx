import { screen, within } from '@testing-library/react';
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

describe('Google Drive backup in settings', () => {
  it('backs up, records the time, and says so', async () => {
    const user = userEvent.setup();
    await createEntry({ date: '2026-11-29', title: 'x', content: '' });
    renderAt('/settings');
    await user.click(await screen.findByRole('button', { name: 'Back up to Google Drive' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Backed up to Google Drive.');
    expect(uploadDriveBackup).toHaveBeenCalledOnce();
    const [token, , name] = vi.mocked(uploadDriveBackup).mock.calls[0];
    expect(token).toBe('tok');
    expect(name).toMatch(/^where-is-my-day-\d{4}-\d{2}-\d{2}-\d{4}\.zip$/);
    expect(screen.getByText('Last backup: today')).toBeInTheDocument();
  });

  it('explains a cancelled sign-in and a failed request', async () => {
    const user = userEvent.setup();
    renderAt('/settings');
    vi.mocked(getAccessToken).mockRejectedValueOnce(new SignInCancelledError('popup_closed'));
    await user.click(await screen.findByRole('button', { name: 'Back up to Google Drive' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Google sign-in was cancelled.');
    vi.mocked(uploadDriveBackup).mockRejectedValueOnce(new DriveError(500));
    await user.click(screen.getByRole('button', { name: 'Back up to Google Drive' }));
    expect(await screen.findByText(/Couldn't reach Google Drive/)).toBeInTheDocument();
  });

  it('says when Drive has no backups yet', async () => {
    const user = userEvent.setup();
    renderAt('/settings');
    await user.click(await screen.findByRole('button', { name: 'Restore from Google Drive' }));
    expect(await screen.findByRole('status')).toHaveTextContent('No backups in Google Drive yet.');
  });

  it('lists backups and restores the chosen one', async () => {
    const user = userEvent.setup();
    await createEntry({ date: '2026-11-29', title: 'From Drive', content: '' });
    const bytes = new Uint8Array(await (await exportBackup()).arrayBuffer());
    await db.entries.clear();
    vi.mocked(listDriveBackups).mockResolvedValueOnce([
      { id: 'b2', name: 'b2.zip', size: 2048, createdTime: '2026-11-29T07:30:00Z' },
      { id: 'b1', name: 'b1.zip', size: 1024, createdTime: '2026-11-20T07:30:00Z' },
    ]);
    vi.mocked(downloadDriveBackup).mockResolvedValueOnce(bytes.buffer);

    renderAt('/settings');
    await user.click(await screen.findByRole('button', { name: 'Restore from Google Drive' }));
    const list = await screen.findByRole('region', { name: 'Backups in Google Drive' });
    const items = within(list).getAllByRole('button');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('2.0 KB');
    await user.click(items[0]);
    expect(await screen.findByRole('status')).toHaveTextContent('Added 1');
    expect(downloadDriveBackup).toHaveBeenCalledWith('tok', 'b2');
    expect((await db.entries.toArray())[0].title).toBe('From Drive');
  });
});
