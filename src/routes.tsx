import type { RouteObject } from 'react-router';
import { PageLayout } from './components/Layout';
import { TabsLayout } from './components/TabsLayout';
import { CalendarPage } from './pages/CalendarPage';
import { EditorPage } from './pages/EditorPage';
import { EntryPage } from './pages/EntryPage';
import { NotFound } from './pages/NotFound';
import { TimelinePage } from './pages/TimelinePage';

export const routes: RouteObject[] = [
  {
    element: <TabsLayout />,
    children: [
      { path: '/', element: <TimelinePage /> },
      { path: '/calendar', element: <CalendarPage /> },
    ],
  },
  {
    element: <PageLayout />,
    children: [
      { path: '/new', element: <EditorPage /> },
      { path: '/entry/:id', element: <EntryPage /> },
      { path: '/entry/:id/edit', element: <EditorPage /> },
      { path: '*', element: <NotFound /> },
    ],
  },
];
