import { cleanup, render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach } from 'vitest';
import { db } from '../data/db';
import { reloadBackupStatus } from '../lib/backupStatus';
import { routes } from '../routes';

/** Render the app at the last of `initialEntries` (earlier ones become back history). */
export function renderAt(...initialEntries: string[]) {
  const router = createMemoryRouter(routes, {
    initialEntries,
    initialIndex: initialEntries.length - 1,
  });
  render(<RouterProvider router={router} />);
  return router;
}

/**
 * Recreate the database per test so nothing (including Dexie's live-query cache) carries over;
 * with only clear(), a later test saw a timeline result from an earlier one.
 */
export function withFreshApp() {
  beforeEach(async () => {
    await db.delete();
    await db.open();
    localStorage.clear();
    reloadBackupStatus();
  });
  afterEach(cleanup);
}
