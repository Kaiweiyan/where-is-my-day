import { Outlet } from 'react-router';
import { useScrollToTop } from '../lib/scrollAnchor';

/** Full-screen pages (editor, entry view) without the tab navigation. */
export function PageLayout() {
  useScrollToTop();
  return (
    <main className="app">
      <Outlet />
    </main>
  );
}
