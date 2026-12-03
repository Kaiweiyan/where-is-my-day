import type { RouteObject } from 'react-router';
import { PageLayout } from './components/Layout';
import { TabsLayout } from './components/TabsLayout';
import { EditorPage } from './pages/EditorPage';
import { EntryPage } from './pages/EntryPage';
import { NotFound } from './pages/NotFound';
import { SearchPage } from './pages/SearchPage';
import { TrashPage } from './pages/TrashPage';

export const routes: RouteObject[] = [
  {
    element: <TabsLayout />,
    children: [
      // TabsLayout keeps all four pages mounted and shows the one matching the address
      { path: '/', element: null },
      { path: '/calendar', element: null },
      { path: '/stats', element: null },
      { path: '/settings', element: null },
    ],
  },
  {
    element: <PageLayout />,
    children: [
      { path: '/new', element: <EditorPage /> },
      { path: '/entry/:id', element: <EntryPage /> },
      { path: '/entry/:id/edit', element: <EditorPage /> },
      { path: '/trash', element: <TrashPage /> },
      { path: '/search', element: <SearchPage /> },
      { path: '*', element: <NotFound /> },
    ],
  },
];
