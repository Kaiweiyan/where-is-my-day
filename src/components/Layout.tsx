import { Outlet } from 'react-router';

/** Full-screen pages (editor, entry view) without the tab navigation. */
export function PageLayout() {
  return (
    <main className="app">
      <Outlet />
    </main>
  );
}
