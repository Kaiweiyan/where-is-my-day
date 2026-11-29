// Backups in the user's own Google Drive (spec: Google Drive 備份). Plain REST calls with a
// drive.file token, so only the folder and files this app created are visible to it.

import { putWithProgress } from '../lib/xhrUpload';

const API = 'https://www.googleapis.com/drive/v3';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3';
const FOLDER_MIME = 'application/vnd.google-apps.folder';

export const DRIVE_FOLDER = 'Where Is My Day backups';
export const DRIVE_KEEP = 10;

export interface DriveBackup {
  id: string;
  name: string;
  size: number;
  createdTime: string;
}

/** Drive was unreachable or answered with an error. `status` is 0 for network failures. */
export class DriveError extends Error {
  constructor(public status: number) {
    super(`Google Drive request failed (${status || 'network'})`);
  }
}

async function call(token: string, url: string, init: RequestInit = {}): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers: { Authorization: `Bearer ${token}`, ...init.headers },
    });
  } catch {
    throw new DriveError(0);
  }
  if (!res.ok) throw new DriveError(res.status);
  return res;
}

const q = (s: string) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

/** 'where-is-my-day-2026-11-29-1530.zip' in local time. */
export function backupFileName(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `where-is-my-day-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}-${p(now.getHours())}${p(now.getMinutes())}.zip`;
}

async function findFolder(token: string): Promise<string | null> {
  const query = `name = ${q(DRIVE_FOLDER)} and mimeType = '${FOLDER_MIME}' and 'root' in parents and trashed = false`;
  const url = `${API}/files?q=${encodeURIComponent(query)}&fields=files(id)&spaces=drive`;
  const { files } = (await (await call(token, url)).json()) as { files: { id: string }[] };
  return files[0]?.id ?? null;
}

async function findOrCreateFolder(token: string): Promise<string> {
  const existing = await findFolder(token);
  if (existing) return existing;
  const res = await call(token, `${API}/files?fields=id`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: DRIVE_FOLDER, mimeType: FOLDER_MIME, parents: ['root'] }),
  });
  return ((await res.json()) as { id: string }).id;
}

/** Backups in the folder, newest first. Empty when the folder doesn't exist yet. */
export async function listDriveBackups(token: string): Promise<DriveBackup[]> {
  const folder = await findFolder(token);
  if (!folder) return [];
  const query = `${q(folder)} in parents and trashed = false`;
  const url =
    `${API}/files?q=${encodeURIComponent(query)}&orderBy=createdTime desc` +
    `&fields=files(id,name,size,createdTime)&pageSize=100&spaces=drive`;
  const { files } = (await (await call(token, url)).json()) as {
    files: (Omit<DriveBackup, 'size'> & { size?: string })[];
  };
  return files.map((f) => ({ ...f, size: Number(f.size ?? 0) }));
}

/**
 * Uploads a backup (resumable, so large photo backups work), then keeps only the newest
 * DRIVE_KEEP. `onProgress` gets the uploaded fraction, 0–1.
 */
export async function uploadDriveBackup(
  token: string,
  zip: Blob,
  name: string,
  onProgress?: (fraction: number) => void,
): Promise<void> {
  const folder = await findOrCreateFolder(token);
  const start = await call(token, `${UPLOAD}/files?uploadType=resumable&fields=id`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json; charset=UTF-8',
      'X-Upload-Content-Type': 'application/zip',
      'X-Upload-Content-Length': String(zip.size),
    },
    body: JSON.stringify({ name, mimeType: 'application/zip', parents: [folder] }),
  });
  const session = start.headers.get('Location');
  if (!session) throw new DriveError(0);
  const status = await putWithProgress(
    session,
    { Authorization: `Bearer ${token}`, 'Content-Type': 'application/zip' },
    zip,
    onProgress,
  );
  if (status < 200 || status >= 300) throw new DriveError(status);
  onProgress?.(1);

  // The backup is safe by now: failing to delete old copies must not report it as failed.
  try {
    for (const old of (await listDriveBackups(token)).slice(DRIVE_KEEP)) {
      await call(token, `${API}/files/${old.id}`, { method: 'DELETE' });
    }
  } catch (e) {
    console.warn('Could not remove old Drive backups', e);
  }
}

/** `size` (from the listing) turns the bytes received into a 0–1 progress. */
export async function downloadDriveBackup(
  token: string,
  id: string,
  size = 0,
  onProgress?: (fraction: number) => void,
): Promise<ArrayBuffer> {
  const res = await call(token, `${API}/files/${id}?alt=media`);
  if (!res.body || !size || !onProgress) return res.arrayBuffer();
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      received += value.length;
      onProgress(Math.min(1, received / size));
    }
  } catch {
    throw new DriveError(0);
  }
  const out = new Uint8Array(received);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out.buffer;
}
