import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEntry } from '../data/entries';
import { downloadFile } from '../lib/download';
import { installPlatform, isStandalone } from '../lib/platform';
import { renderAt, withFreshApp } from '../test/app';

vi.mock('../lib/download', () => ({ downloadFile: vi.fn() }));
vi.mock('../lib/platform', () => ({
  isIOS: vi.fn(() => true),
  installPlatform: vi.fn(() => 'ios'),
  isStandalone: vi.fn(() => false),
}));

withFreshApp();

const share = vi.fn<(data: ShareData) => Promise<void>>();
beforeEach(() => {
  vi.clearAllMocks();
  Object.assign(navigator, { canShare: () => true, share });
});
afterEach(() => {
  Object.assign(navigator, { canShare: undefined, share: undefined });
});

describe('installing on iPhone', () => {
  it('explains Add to Home Screen and warns about Safari clearing data', async () => {
    renderAt('/settings');
    expect(
      await screen.findByText('Tap the Share button, then Add to Home Screen.'),
    ).toBeInTheDocument();
    expect(screen.getByText(/Safari deletes data from sites/)).toBeInTheDocument();
  });

  it('shows the Mac Safari steps there', async () => {
    vi.mocked(installPlatform).mockReturnValue('mac-safari');
    renderAt('/settings');
    expect(
      await screen.findByText('In the menu bar, choose File → Add to Dock.'),
    ).toBeInTheDocument();
  });

  it('only says it is installed when running as the app', async () => {
    vi.mocked(isStandalone).mockReturnValue(true);
    renderAt('/settings');
    expect(await screen.findByText('Installed as an app.')).toBeInTheDocument();
    expect(screen.queryByText(/Safari deletes data/)).toBeNull();
  });
});

describe('backing up on iPhone', () => {
  it('saves through the share sheet and records the backup only once shared', async () => {
    const user = userEvent.setup();
    await createEntry({ date: '2026-12-01', title: 'x', content: '' });
    share
      .mockRejectedValueOnce(new DOMException('cancelled', 'AbortError'))
      .mockResolvedValueOnce();
    renderAt('/settings');
    await user.click(await screen.findByRole('button', { name: 'Download backup' }));

    const ready = await screen.findByRole('alertdialog', { name: 'Backup ready' });
    expect(ready).toHaveTextContent('1 entry · 0 photos');
    await user.click(within(ready).getByRole('button', { name: 'Save to Files' }));
    // cancelled: still ready, nothing recorded
    expect(await screen.findByRole('alertdialog', { name: 'Backup ready' })).toBeInTheDocument();
    expect(localStorage.getItem('lastBackupAt')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Save to Files' }));
    expect(await screen.findByRole('alertdialog', { name: 'Backup saved' })).toBeInTheDocument();
    const file = (share.mock.calls[1][0].files ?? [])[0];
    expect(file.name).toMatch(/^where-is-my-day-\d{4}-\d{2}-\d{2}\.zip$/);
    expect(file.type).toBe('application/zip');
    await waitFor(() => expect(localStorage.getItem('lastBackupAt')).not.toBeNull());
    expect(downloadFile).not.toHaveBeenCalled();
  });

  it('falls back to a normal download when files cannot be shared', async () => {
    const user = userEvent.setup();
    Object.assign(navigator, { canShare: () => false });
    renderAt('/settings');
    await user.click(await screen.findByRole('button', { name: 'Download backup' }));
    expect(
      await screen.findByRole('alertdialog', { name: 'Backup downloaded' }),
    ).toBeInTheDocument();
    expect(downloadFile).toHaveBeenCalledOnce();
  });
});
