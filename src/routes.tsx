import type { RouteObject } from 'react-router';
import { PageLayout } from './components/Layout';
import { TabsLayout } from './components/TabsLayout';
import { CalendarPage } from './pages/CalendarPage';
import { EditorPage } from './pages/EditorPage';
import { EntryPage } from './pages/EntryPage';
import { NotFound } from './pages/NotFound';
import { SearchPage } from './pages/SearchPage';
import { SettingsPage } from './pages/SettingsPage';
import { StatsPage } from './pages/StatsPage';
import { TimelinePage } from './pages/TimelinePage';
import { TrashPage } from './pages/TrashPage';

export const routes: RouteObject[] = [
  {
    element: <TabsLayout />,
    children: [
      { path: '/', element: <TimelinePage /> },
      { path: '/calendar', element: <CalendarPage /> },
      { path: '/stats', element: <StatsPage /> },
      { path: '/settings', element: <SettingsPage /> },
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
