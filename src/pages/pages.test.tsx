import { cleanup, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { db } from '../data/db';
import { createEntry, getEntry, listEntries } from '../data/entries';
import { renderAt, withFreshApp } from '../test/app';

withFreshApp();

describe('timeline', () => {
  it('shows the empty state', async () => {
    renderAt('/');
    expect(await screen.findByText('Start your first entry')).toBeInTheDocument();
  });

  it('groups entries by month and hides the title line when there is none', async () => {
    await createEntry({ date: '2026-11-27', title: 'Café', content: 'Sunny' });
    await createEntry({ date: '2026-10-03', title: '', content: 'No title here' });
    renderAt('/');
    expect(await screen.findByText('November 2026')).toBeInTheDocument();
    expect(screen.getByText('October 2026')).toBeInTheDocument();
    expect(screen.getByText('Café')).toBeInTheDocument();
    expect(screen.getByText('No title here')).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(1);
  });
});

describe('editor', () => {
  it('refuses to save an empty entry', async () => {
    const user = userEvent.setup();
    renderAt('/', '/new');
    await user.click(await screen.findByRole('button', { name: 'Save' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Write something first');
    expect(await db.entries.count()).toBe(0);
  });

  it('moves from title to content on Enter and saves a new entry', async () => {
    const user = userEvent.setup();
    const router = renderAt('/', '/new?date=2026-11-20');
    const title = await screen.findByRole('textbox', { name: 'Title' });
    await user.type(title, 'Rain walk{Enter}');
    expect(screen.getByRole('textbox', { name: 'Write about your day…' })).toHaveFocus();
    await user.keyboard('Quiet.');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    const [saved] = await listEntries();
    expect(saved).toMatchObject({ date: '2026-11-20', title: 'Rain walk', content: 'Quiet.' });
    expect(await screen.findByText('Rain walk')).toBeInTheDocument();
    expect(localStorage.getItem('draft:new')).toBeNull();
  });

  it('saves content without a title', async () => {
    const user = userEvent.setup();
    renderAt('/', '/new');
    await user.type(
      await screen.findByRole('textbox', { name: 'Write about your day…' }),
      'Only body',
    );
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(async () => expect(await db.entries.count()).toBe(1));
    expect((await listEntries())[0].title).toBe('');
  });

  it('restores a draft after the editor is closed unexpectedly', async () => {
    const user = userEvent.setup();
    renderAt('/new');
    await user.type(await screen.findByRole('textbox', { name: 'Title' }), 'Half done');
    cleanup();
    renderAt('/new');
    expect(await screen.findByRole('textbox', { name: 'Title' })).toHaveValue('Half done');
  });

  it('asks before discarding changes and clears the draft', async () => {
    const user = userEvent.setup();
    const router = renderAt('/', '/new');
    await user.type(await screen.findByRole('textbox', { name: 'Title' }), 'Nope');
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.getByRole('alertdialog', { name: 'Discard changes?' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Keep editing' }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Title' })).toHaveValue('Nope');

    await user.click(screen.getByRole('button', { name: 'Close' }));
    await user.click(screen.getByRole('button', { name: 'Discard' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect(localStorage.getItem('draft:new')).toBeNull();
    expect(await db.entries.count()).toBe(0);
  });

  it('closes without asking when nothing changed', async () => {
    const user = userEvent.setup();
    const router = renderAt('/', '/new');
    await user.click(await screen.findByRole('button', { name: 'Close' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  });

  it('edits an existing entry and returns to its page', async () => {
    const user = userEvent.setup();
    const id = await createEntry({ date: '2026-11-27', title: 'Old', content: 'Body' });
    const router = renderAt(`/entry/${id}`, `/entry/${id}/edit`);
    const title = await screen.findByRole('textbox', { name: 'Title' });
    expect(screen.getByRole('heading', { name: 'Edit entry' })).toBeInTheDocument();
    await user.clear(title);
    await user.type(title, 'New');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(router.state.location.pathname).toBe(`/entry/${id}`));
    expect((await getEntry(id))!.title).toBe('New');
    expect(await screen.findByRole('heading', { name: 'New' })).toBeInTheDocument();
  });
});

describe('entry page', () => {
  it('shows the full date and content', async () => {
    const id = await createEntry({ date: '2026-11-27', title: 'Café', content: 'Line 1\nLine 2' });
    renderAt(`/entry/${id}`);
    expect(await screen.findByText('Friday, November 27, 2026')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Café' })).toBeInTheDocument();
  });

  it('deletes after confirming', async () => {
    const user = userEvent.setup();
    const id = await createEntry({ date: '2026-11-27', title: 'Bye', content: '' });
    const router = renderAt('/', `/entry/${id}`);
    await user.click(await screen.findByRole('button', { name: 'Delete' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(await getEntry(id)).toBeDefined();

    await user.click(screen.getByRole('button', { name: 'Delete' }));
    const dialog = screen.getByRole('alertdialog', { name: 'Move this entry to Trash?' });
    await user.click(dialog.querySelector('.btn-primary')!);
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect(await getEntry(id)).toBeUndefined();
    expect(await screen.findByText('Start your first entry')).toBeInTheDocument();
  });

  it('shows not found for a missing entry', async () => {
    renderAt('/entry/missing');
    expect(await screen.findByText("This entry doesn't exist")).toBeInTheDocument();
  });
});

describe('editor visits', () => {
  it('starts a fresh form when opening a new entry right after saving one', async () => {
    const user = userEvent.setup();
    const router = renderAt('/', '/new?date=2026-11-01');
    await user.type(await screen.findByRole('textbox', { name: 'Title' }), 'First');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await router.navigate('/new?date=2026-11-02');
    await waitFor(async () => expect(await listEntries()).toHaveLength(1));
    const title = await screen.findByRole('textbox', { name: 'Title' });
    await waitFor(() => expect(screen.getByLabelText('Date')).toHaveValue('2026-11-02'));
    expect(title).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
    await user.type(title, 'Second');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(async () => expect(await listEntries()).toHaveLength(2));
  });
});
