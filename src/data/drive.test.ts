import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  backupFileName,
  downloadDriveBackup,
  DRIVE_FOLDER,
  DriveError,
  listDriveBackups,
  uploadDriveBackup,
} from './drive';

// XHR would go to the real network; send the upload through the same fake as everything else.
vi.mock('../lib/xhrUpload', () => ({
  putWithProgress: async (
    url: string,
    headers: Record<string, string>,
    body: Blob,
    onProgress?: (f: number) => void,
  ) => {
    onProgress?.(0.5);
    return (await fetch(url, { method: 'PUT', headers, body })).status;
  },
}));

type Call = { url: string; method: string; headers: Record<string, string>; body?: unknown };

/** A tiny fake of the Drive REST endpoints this app uses. */
function fakeDrive(initial: { folder?: boolean; files?: number } = {}) {
  const calls: Call[] = [];
  let folderId: string | null = initial.folder ? 'folder1' : null;
  let files = Array.from({ length: initial.files ?? 0 }, (_, i) => ({
    id: `old${i}`,
    name: `old${i}.zip`,
    size: '10',
    createdTime: new Date(Date.UTC(2026, 0, 1 + i)).toISOString(),
  }));
  const json = (v: unknown) => new Response(JSON.stringify(v), { status: 200 });

  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string, init: RequestInit = {}) => {
      const url = new URL(input);
      const method = init.method ?? 'GET';
      calls.push({
        url: input,
        method,
        headers: init.headers as Record<string, string>,
        body: init.body,
      });
      const q = url.searchParams.get('q') ?? '';
      if (method === 'GET' && url.pathname === '/drive/v3/files' && q.includes('mimeType'))
        return json({ files: folderId ? [{ id: folderId }] : [] });
      if (method === 'GET' && url.pathname === '/drive/v3/files')
        return json({
          files: [...files].sort((a, b) => b.createdTime.localeCompare(a.createdTime)),
        });
      if (method === 'POST' && url.pathname === '/drive/v3/files') {
        folderId = 'newFolder';
        return json({ id: folderId });
      }
      if (method === 'POST' && url.pathname === '/upload/drive/v3/files')
        return new Response(null, {
          status: 200,
          headers: { Location: 'https://upload.example/session' },
        });
      if (method === 'PUT' && input === 'https://upload.example/session') {
        files.push({
          id: 'new',
          name: 'new.zip',
          size: '5',
          createdTime: new Date().toISOString(),
        });
        return json({ id: 'new' });
      }
      if (method === 'DELETE') {
        const id = url.pathname.split('/').pop();
        files = files.filter((f) => f.id !== id);
        return new Response(null, { status: 204 });
      }
      if (method === 'GET' && url.searchParams.get('alt') === 'media')
        return new Response(new Uint8Array([1, 2, 3]), { status: 200 });
      return new Response('nope', { status: 404 });
    }),
  );
  return { calls, files: () => files, folder: () => folderId };
}

afterEach(() => vi.unstubAllGlobals());

describe('Drive backup', () => {
  it('names files by local date and time', () => {
    expect(backupFileName(new Date(2026, 10, 29, 9, 5))).toBe(
      'where-is-my-day-2026-11-29-0905.zip',
    );
  });

  it('creates the folder on first backup and uploads with the token', async () => {
    const drive = fakeDrive();
    await uploadDriveBackup('tok', new Blob(['zip']), 'a.zip');
    expect(drive.folder()).toBe('newFolder');
    const create = drive.calls.find(
      (c) => c.method === 'POST' && c.url.includes('/drive/v3/files'),
    )!;
    expect(JSON.parse(create.body as string)).toMatchObject({
      name: DRIVE_FOLDER,
      parents: ['root'],
    });
    const start = drive.calls.find((c) => c.url.includes('uploadType=resumable'))!;
    expect(start.headers.Authorization).toBe('Bearer tok');
    expect(JSON.parse(start.body as string)).toMatchObject({
      name: 'a.zip',
      parents: ['newFolder'],
    });
    expect(drive.calls.some((c) => c.method === 'PUT')).toBe(true);
  });

  it('reuses the folder and keeps only the newest 5 backups', async () => {
    // 10 already there, e.g. from when the limit was higher: all but 5 go
    const drive = fakeDrive({ folder: true, files: 10 });
    await uploadDriveBackup('tok', new Blob(['zip']), 'b.zip');
    expect(
      drive.calls.some((c) => c.method === 'POST' && c.url.endsWith('/drive/v3/files?fields=id')),
    ).toBe(false);
    expect(drive.files()).toHaveLength(5);
    expect(drive.files().map((f) => f.id)).toEqual(['old6', 'old7', 'old8', 'old9', 'new']);
    expect(drive.files().some((f) => f.id === 'new')).toBe(true);
  });

  it('lists newest first with numeric sizes, and nothing when there is no folder', async () => {
    fakeDrive({ folder: true, files: 2 });
    const list = await listDriveBackups('tok');
    expect(list.map((b) => b.id)).toEqual(['old1', 'old0']);
    expect(list[0].size).toBe(10);
    fakeDrive();
    expect(await listDriveBackups('tok')).toEqual([]);
  });

  it('reports upload and download progress', async () => {
    fakeDrive({ folder: true, files: 1 });
    const up: number[] = [];
    await uploadDriveBackup('tok', new Blob(['zip']), 'c.zip', (f) => up.push(f));
    expect(up).toEqual([0.5, 1]);
    const down: number[] = [];
    const data = await downloadDriveBackup('tok', 'old0', 3, (f) => down.push(f));
    expect(new Uint8Array(data)).toEqual(new Uint8Array([1, 2, 3]));
    expect(down.at(-1)).toBe(1);
  });

  it('still succeeds when old backups cannot be deleted', async () => {
    const drive = fakeDrive({ folder: true, files: 10 });
    const real = globalThis.fetch;
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string, init?: RequestInit) =>
        init?.method === 'DELETE'
          ? Promise.resolve(new Response('', { status: 500 }))
          : real(url, init),
      ),
    );
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(uploadDriveBackup('tok', new Blob(['zip']), 'd.zip')).resolves.toBeUndefined();
    expect(drive.files()).toHaveLength(11);
  });

  it('downloads a backup as bytes', async () => {
    fakeDrive({ folder: true, files: 1 });
    expect(new Uint8Array(await downloadDriveBackup('tok', 'old0'))).toEqual(
      new Uint8Array([1, 2, 3]),
    );
  });

  it('turns HTTP errors and network failures into DriveError', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('', { status: 401 })),
    );
    await expect(listDriveBackups('bad')).rejects.toMatchObject({ status: 401 });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Promise.reject(new TypeError('offline'))),
    );
    await expect(listDriveBackups('tok')).rejects.toBeInstanceOf(DriveError);
  });
});
