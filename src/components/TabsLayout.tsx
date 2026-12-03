import { BookOpen, CalendarDays, ChartSpline, Settings } from 'lucide-react';
import { NavLink, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router';
import { TabPreviewContext, useScrollToTop } from '../lib/scrollAnchor';
import { useTabSwipe, type PeekArea } from '../lib/useTabSwipe';
import { CalendarPage } from '../pages/CalendarPage';
import { SettingsPage } from '../pages/SettingsPage';
import { StatsPage } from '../pages/StatsPage';
import { TimelinePage } from '../pages/TimelinePage';
import { t } from '../strings';

const TABS = [
  { to: '/', label: t.journal, Icon: BookOpen, end: true, page: <TimelinePage /> },
  { to: '/calendar', label: t.calendar, Icon: CalendarDays, end: false, page: <CalendarPage /> },
  { to: '/stats', label: t.stats, Icon: ChartSpline, end: false, page: <StatsPage /> },
  { to: '/settings', label: t.settings, Icon: Settings, end: false, page: <SettingsPage /> },
];
const PATHS = TABS.map((tab) => tab.to);

/**
 * Journal / Calendar / Stats / Settings with a bottom bar on phones and a sidebar on wide screens.
 * Swiping sideways moves to the next or previous tab.
 */
export function TabsLayout() {
  useScrollToTop();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const index = PATHS.indexOf(pathname);
  // like the nav links, swiping replaces the history entry instead of adding one
  const { layout, main, prev, next, peek, handlers } = useTabSwipe(PATHS, index, (to) =>
    navigate(to, { replace: true }),
  );

  return (
    <div className="tabs-layout" ref={layout} {...handlers}>
      <nav className="tab-nav" aria-label="Main">
        <p className="tab-nav-title">{t.appName}</p>
        {TABS.map(({ to, label, Icon, end }) => (
          <NavLink key={to} to={to} end={end} replace className="tab-link">
            <Icon size={22} aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <main className="app tab-content" ref={main}>
        <Outlet />
      </main>
      {peek && index > 0 && <Preview tab={TABS[index - 1]} area={peek} boxRef={prev} />}
      {peek && index < TABS.length - 1 && (
        <Preview tab={TABS[index + 1]} area={peek} boxRef={next} />
      )}
    </div>
  );
}

/** A neighbouring tab shown beside the current one while swiping; it can't be used. */
function Preview({
  tab,
  area,
  boxRef,
}: {
  tab: (typeof TABS)[number];
  area: PeekArea;
  boxRef: React.Ref<HTMLDivElement>;
}) {
  return (
    <div
      ref={boxRef}
      className="tab-preview"
      style={{ left: area.left, width: area.width }}
      inert
      aria-hidden="true"
    >
      {/* scrolled on its own, so the + button stays at the bottom of the preview, not the page */}
      <div className="tab-preview-scroll">
        <div className="app tab-content">
          <TabPreviewContext.Provider value={true}>
            {/* its own location, so it opens like a fresh visit (no ?month= from this page) */}
            <Routes
              location={{ pathname: tab.to, search: '', hash: '', state: null, key: 'preview' }}
            >
              <Route path={tab.to} element={tab.page} />
            </Routes>
          </TabPreviewContext.Provider>
        </div>
      </div>
    </div>
  );
}
