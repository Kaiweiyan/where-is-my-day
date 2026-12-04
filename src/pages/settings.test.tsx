import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import JSZip from 'jszip';
import { describe, expect, it, vi } from 'vitest';
import { exportBackup } from '../data/backup';
import { db } from '../data/db';
import { createEntry } from '../data/entries';
import { renderAt, withFreshApp } from '../test/app';

// The Drive-buttons test below needs "no client ID"; nothing else here touches Drive.
vi.mock('../config', () => ({ GOOGLE_CLIENT_ID: '' }));

withFreshApp();

const zipFile = async (blob: Blob, name = 'backup.zip') =>
  new File([new Uint8Array(await blob.arrayBuffer())], name, { type: 'application/zip' });

describe('settings', () => {
  it('offers the languages, each named in itself, and remembers the pick', async () => {
    const user = userEvent.setup();
    renderAt('/settings');
    const group = await screen.findByRole('radiogroup', { name: 'Language' });
    const options = within(group).getAllByRole('radio');
    expect(options.map((o) => o.textContent)).toEqual(['System', 'English', '繁體中文']);
    expect(options[0]).toBeChecked();
    // the app is in English already, so this one doesn't reload
    await user.click(options[1]);
    expect(options[1]).toBeChecked();
    expect(localStorage.getItem('language')).toBe('en');
  });

  it('is reachable from the navigation', async () => {
    const user = userEvent.setup();
    renderAt('/');
    await user.click(await screen.findByRole('link', { name: 'Settings' }));
    expect(await screen.findByRole('heading', { name: 'Backup' })).toBeInTheDocument();
    expect(screen.getByText(/^Version \d+\.\d+\.\d+$/)).toBeInTheDocument();
  });

  it('imports a backup and reports what happened', async () => {
    const user = userEvent.setup();
    await createEntry({ date: '2026-11-27', title: 'From the PC', content: '' });
    const file = await zipFile(await exportBackup());
    await db.entries.clear();

    renderAt('/settings');
    await user.upload(
      await screen.findByLabelText('Restore from file', { selector: 'input' }),
      file,
    );
    const done = await screen.findByRole('alertdialog', { name: 'Restore complete' });
    expect(done).toHaveTextContent('Added 1 · Updated 0 · Skipped 0');
    expect((await db.entries.toArray())[0].title).toBe('From the PC');
  });

  it('rejects a file that is not a backup', async () => {
    const user = userEvent.setup();
    renderAt('/settings');
    await user.upload(
      await screen.findByLabelText('Restore from file', { selector: 'input' }),
      new File(['hello'], 'notes.zip', { type: 'application/zip' }),
    );
    const failed = await screen.findByRole('alertdialog', { name: 'Restore failed' });
    expect(failed).toHaveTextContent("This file isn't a Where Is My Day backup.");
    // retrying the same bad file can't help
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
  });
});

describe('theme', () => {
  it('switches theme, saves it, and offers a light theme for System', async () => {
    const user = userEvent.setup();
    renderAt('/settings');
    const group = await screen.findByRole('radiogroup', { name: 'Theme' });
    expect(within(group).getByRole('radio', { name: 'Milk Tea' })).toHaveAttribute(
      'aria-checked',
      'true',
    );

    await user.click(within(group).getByRole('radio', { name: 'Kraft' }));
    expect(document.documentElement.dataset.theme).toBe('b');
    expect(localStorage.getItem('theme')).toBe('b');
    expect(screen.queryByRole('radiogroup', { name: 'Light theme' })).not.toBeInTheDocument();

    await user.click(within(group).getByRole('radio', { name: 'System' }));
    const light = screen.getByRole('radiogroup', { name: 'Light theme' });
    await user.click(within(light).getByRole('radio', { name: 'Linen' }));
    expect(localStorage.getItem('systemLightTheme')).toBe('c');
    expect(document.documentElement.dataset.theme).toBe('c'); // jsdom reports light mode
  });
});

describe('newer backups', () => {
  it('asks to update the app instead of calling the file broken', async () => {
    const user = userEvent.setup();
    const zip = new JSZip();
    zip.file('entries.json', JSON.stringify({ app: 'where-is-my-day', format: 99 }));
    const file = await zipFile(new Blob([await zip.generateAsync({ type: 'arraybuffer' })]));
    renderAt('/settings');
    await user.upload(
      await screen.findByLabelText('Restore from file', { selector: 'input' }),
      file,
    );
    const failed = await screen.findByRole('alertdialog', { name: 'Restore failed' });
    expect(failed).toHaveTextContent('made by a newer version of the app');
    expect(within(failed).getByRole('button', { name: 'Reload' })).toBeInTheDocument();
    expect(within(failed).queryByRole('button', { name: 'Try again' })).toBeNull();
  });
});

describe('Google Drive buttons', () => {
  it('are hidden while no OAuth client ID is configured', async () => {
    renderAt('/settings');
    await screen.findByRole('button', { name: 'Download backup' });
    expect(screen.queryByRole('button', { name: 'Back up to Google Drive' })).toBeNull();
  });
});
