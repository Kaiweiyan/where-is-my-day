import type { RouteObject } from 'react-router';
import { Layout } from './components/Layout';
import { EditorPage } from './pages/EditorPage';
import { EntryPage } from './pages/EntryPage';
import { NotFound } from './pages/NotFound';
import { TimelinePage } from './pages/TimelinePage';

export const routes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      { path: '/', element: <TimelinePage /> },
      { path: '/new', element: <EditorPage /> },
      { path: '/entry/:id', element: <EntryPage /> },
      { path: '/entry/:id/edit', element: <EditorPage /> },
      { path: '*', element: <NotFound /> },
    ],
  },
];
