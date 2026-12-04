import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { exportBackup, importBackup } from '../data/backup';
import { db } from '../data/db';
import { createEntry, getEntry, listEntries, moveToTrash } from '../data/entries';
import { todayISO } from '../lib/dates';
import { renderAt, withFreshApp } from '../test/app';

withFreshApp();

describe('one entry per day', () => {
  it('opens today’s entry for editing when + is pressed again', async () => {
    const user = userEvent.setup();
    const id = await createEntry({ date: todayISO(), title: 'Today', content: '' });
    const router = renderAt('/');
    await user.click(await screen.findByRole('link', { name: 'New entry' }));
    await waitFor(() => expect(router.state.location.pathname).toBe(`/entry/${id}/edit`));
    expect(await screen.findByRole('textbox', { name: 'Title' })).toHaveValue('Today');
  });

  it('warns and refuses to save when the date is moved onto a taken day', async () => {
    const user = userEvent.setup();
    const taken = await createEntry({ date: '2026-11-27', title: 'Taken', content: '' });
    const router = renderAt('/', '/new?date=2026-11-28');
    await user.type(await screen.findByRole('textbox', { name: 'Title' }), 'Mine');
    // jsdom can't type into date fields character by character
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-11-27' } });
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent("There's already an entry on Fri, Nov 27.");
    expect(within(alert).getByRole('link', { name: 'Open it' })).toHaveAttribute(
      'href',
      `/entry/${taken}`,
    );
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(router.state.location.pathname).toBe('/new');
    expect(await listEntries()).toHaveLength(1);

    // leaving can't save it either, so it asks
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(
      await screen.findByRole('alertdialog', { name: "Can't save changes" }),
    ).toHaveAccessibleDescription("There's already an entry on Fri, Nov 27.");
    await user.click(screen.getByRole('button', { name: 'Keep editing' }));
    expect(router.state.location.pathname).toBe('/new');
    expect(await listEntries()).toHaveLength(1);
  });

  it('explains why a trashed entry cannot come back to a taken day', async () => {
    const user = userEvent.setup();
    const old = await createEntry({ date: '2026-11-27', title: 'Old', content: '' });
    await moveToTrash(old);
    await createEntry({ date: '2026-11-27', title: 'New', content: '' });
    renderAt('/trash');
    await user.click(await screen.findByRole('button', { name: 'Restore' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Fri, Nov 27 already has an entry. Delete it or change its date first.',
    );
    expect((await db.entries.get(old))!.deletedAt).toBeTruthy();
  });

  it('still restores every entry from a backup, even onto a taken day', async () => {
    const backedUp = await createEntry({ date: '2026-11-27', title: 'Backed up', content: '' });
    const zip = new Uint8Array(await (await exportBackup()).arrayBuffer());
    await db.entries.clear();
    await createEntry({ date: '2026-11-27', title: 'Written since', content: '' });
    expect(await importBackup(zip)).toMatchObject({ added: 1 });
    expect(await getEntry(backedUp)).toBeDefined();
    expect(await listEntries()).toHaveLength(2);
  });
});
