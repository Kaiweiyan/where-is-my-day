import { BookOpen, CalendarDays, ChartSpline, Settings } from 'lucide-react';
import { NavLink, Outlet } from 'react-router';
import { useScrollToTop } from '../lib/scrollAnchor';
import { t } from '../strings';

const TABS = [
  { to: '/', label: t.journal, Icon: BookOpen, end: true },
  { to: '/calendar', label: t.calendar, Icon: CalendarDays, end: false },
  { to: '/stats', label: t.stats, Icon: ChartSpline, end: false },
  { to: '/settings', label: t.settings, Icon: Settings, end: false },
];

/** Journal / Calendar / Stats / Settings with a bottom bar on phones and a sidebar on wide screens. */
export function TabsLayout() {
  useScrollToTop();
  return (
    <div className="tabs-layout">
      <nav className="tab-nav" aria-label="Main">
        <p className="tab-nav-title">{t.appName}</p>
        {TABS.map(({ to, label, Icon, end }) => (
          <NavLink key={to} to={to} end={end} replace className="tab-link">
            <Icon size={22} aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <main className="app tab-content">
        <Outlet />
      </main>
    </div>
  );
}
