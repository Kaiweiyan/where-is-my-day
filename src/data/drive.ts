// Backups in the user's own Google Drive (spec: Google Drive 備份). Plain REST calls with a
// drive.file token, so only the folder and files this app created are visible to it.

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

/** Uploads a backup (resumable, so large photo backups work), then keeps only the newest DRIVE_KEEP. */
export async function uploadDriveBackup(token: string, zip: Blob, name: string): Promise<void> {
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
  await call(token, session, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/zip' },
    body: zip,
  });

  const backups = await listDriveBackups(token);
  for (const old of backups.slice(DRIVE_KEEP)) {
    await call(token, `${API}/files/${old.id}`, { method: 'DELETE' });
  }
}

export async function downloadDriveBackup(token: string, id: string): Promise<ArrayBuffer> {
  return (await call(token, `${API}/files/${id}?alt=media`)).arrayBuffer();
}
