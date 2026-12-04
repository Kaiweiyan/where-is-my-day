import { BookOpen, CalendarDays, ChartSpline, Settings } from 'lucide-react';
import { memo, useEffect, useState, type Ref } from 'react';
import { NavLink, Route, Routes, useLocation, useNavigate, type Location } from 'react-router';
import { TabPreviewContext, useScrollToTop } from '../lib/scrollAnchor';
import { useTabSwipe } from '../lib/useTabSwipe';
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

/** Where a tab that isn't shown sits: its plain address, as if just opened from the nav. */
const RESTING: Location[] = PATHS.map((pathname) => ({
  pathname,
  search: '',
  hash: '',
  state: null,
  key: `tab:${pathname}`,
}));

/**
 * Journal / Calendar / Stats / Settings with a bottom bar on phones and a sidebar on wide screens.
 * All four stay mounted (spec: 版面): switching tabs only changes which one is shown, so nothing
 * reloads; swiping sideways moves to the next or previous tab.
 */
export function TabsLayout() {
  useScrollToTop();
  const location = useLocation();
  const navigate = useNavigate();
  const index = PATHS.indexOf(location.pathname);
  // like the nav links, swiping replaces the history entry instead of adding one
  const { layout, paneRefs, handlers } = useTabSwipe(PATHS, index, (to) =>
    navigate(to, { replace: true }),
  );
  const everyTab = useEveryTabSoon();

  return (
    <div className="tabs-layout" ref={layout} {...handlers}>
      <nav className="tab-nav" aria-label={t.mainNav}>
        <p className="tab-nav-title">{t.appName}</p>
        {TABS.map(({ to, label, Icon, end }) => (
          <NavLink key={to} to={to} end={end} replace className="tab-link">
            <Icon size={22} aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
      {TABS.map((tab, i) => (
        <TabPane
          key={tab.to}
          index={i}
          shown={i === index}
          // only the shown tab follows the address; the others keep their resting one, so a
          // tab change re-renders just the tab leaving and the tab arriving
          location={i === index ? location : RESTING[i]}
          loaded={i === index || everyTab}
          paneRef={paneRefs[i]}
        />
      ))}
    </div>
  );
}

/** One tab, kept mounted; hidden unless `shown`, and drawn only once `loaded`. */
const TabPane = memo(function TabPane({
  index,
  shown,
  location,
  loaded,
  paneRef,
}: {
  index: number;
  shown: boolean;
  location: Location;
  loaded: boolean;
  paneRef: Ref<HTMLDivElement>;
}) {
  const tab = TABS[index];
  return (
    <div
      ref={paneRef}
      className={shown ? 'tab-pane is-shown' : 'tab-pane'}
      role={shown ? 'main' : undefined}
      inert={!shown}
      aria-hidden={shown ? undefined : true}
    >
      {/* scrolled on its own while hidden, so its + button stays at the bottom of the pane */}
      <div className="tab-pane-scroll">
        <div className="app tab-content">
          <TabPreviewContext.Provider value={!shown}>
            {loaded && (
              <Routes location={location}>
                <Route path={tab.to} element={tab.page} />
              </Routes>
            )}
          </TabPreviewContext.Provider>
        </div>
      </div>
    </div>
  );
});

/**
 * False at first, so the tab being opened is drawn as fast as before; true right after, when the
 * other three load too. Once loaded they stay.
 */
function useEveryTabSoon(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (typeof requestIdleCallback === 'function') {
      const id = requestIdleCallback(() => setReady(true), { timeout: 500 });
      return () => cancelIdleCallback(id);
    }
    const id = window.setTimeout(() => setReady(true), 100);
    return () => clearTimeout(id);
  }, []);
  return ready;
}
