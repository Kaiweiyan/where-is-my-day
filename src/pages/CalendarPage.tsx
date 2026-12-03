import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { MoodFace } from '../components/MoodFace';
import type { Entry } from '../data/db';
import { MOOD_BY_KEY } from '../data/moods';
import { entryLabel, listEntriesBetween } from '../data/entries';
import {
  addMonths,
  dayOfMonth,
  formatFullDate,
  formatMonth,
  isISODate,
  isISOMonth,
  monthGrid,
  monthOf,
  todayISO,
  WEEKDAY_SHORT,
} from '../lib/dates';
import { useMonthSwipe } from '../lib/useMonthSwipe';
import { t } from '../strings';

const DAY_FACE = 32;
const CELLS = 6 * 7;

/** Always six weeks, so every month is the same height (no jump when changing months). */
function sixWeeks(month: string): (string | null)[] {
  const cells = monthGrid(month);
  while (cells.length < CELLS) cells.push(null);
  return cells;
}

export function CalendarPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const today = todayISO();
  const monthParam = params.get('month');
  const month = isISOMonth(monthParam) ? monthParam : monthOf(today);
  const dayParam = params.get('day');
  const selected = isISODate(dayParam) && monthOf(dayParam) === month ? dayParam : null;

  // the neighbours are rendered too, so a swipe shows them while dragging
  const months = [addMonths(month, -1), month, addMonths(month, 1)];
  const entries = useLiveQuery(
    () => listEntriesBetween(`${addMonths(month, -1)}-01`, `${addMonths(month, 1)}-31`),
    [month],
  );
  const byDay = new Map<string, Entry[]>();
  for (const e of entries ?? []) {
    const list = byDay.get(e.date);
    if (list) list.push(e);
    else byDay.set(e.date, [e]);
  }

  // replace: moving around the calendar shouldn't pile up history entries
  const go = (next: { month: string; day?: string }) =>
    setParams(next.day ? { month: next.month, day: next.day } : { month: next.month }, {
      replace: true,
    });

  const onDay = (date: string) => {
    const onDate = byDay.get(date) ?? [];
    if (onDate.length === 0) navigate(`/new?date=${date}`);
    else if (onDate.length === 1) navigate(`/entry/${onDate[0].id}`);
    else go({ month, day: date }); // several on one day only happens after restoring a backup
  };

  const dayEntries = selected ? (byDay.get(selected) ?? []) : [];

  const { viewport, track, handlers } = useMonthSwipe(month, (dir) =>
    go({ month: addMonths(month, dir === 'next' ? 1 : -1) }),
  );

  return (
    <>
      <header className="calendar-header">
        <h1 className="page-title">{formatMonth(`${month}-01`)}</h1>
        <div className="calendar-nav">
          <button
            type="button"
            className="icon-btn"
            aria-label={t.previousMonth}
            onClick={() => go({ month: addMonths(month, -1) })}
          >
            <ChevronLeft size={22} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="btn btn-small"
            onClick={() => go({ month: monthOf(today) })}
          >
            {t.today}
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label={t.nextMonth}
            onClick={() => go({ month: addMonths(month, 1) })}
          >
            <ChevronRight size={22} aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* data-own-swipe: swiping here changes the month, not the tab */}
      <div className="card calendar" data-own-swipe {...handlers}>
        <div className="calendar-weekdays" aria-hidden="true">
          {WEEKDAY_SHORT.map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <div className="calendar-viewport" ref={viewport}>
          <div className="calendar-track" ref={track}>
            {months.map((m) => {
              const current = m === month;
              return (
                // only the middle month can be used; the others are just seen while swiping
                <div
                  key={m}
                  className="calendar-grid"
                  aria-hidden={current ? undefined : true}
                  inert={!current}
                >
                  {sixWeeks(m).map((date, i) =>
                    date ? (
                      <DayCell
                        key={date}
                        date={date}
                        entries={byDay.get(date) ?? []}
                        isToday={date === today}
                        isFuture={date > today}
                        isSelected={date === selected}
                        onClick={() => onDay(date)}
                      />
                    ) : (
                      <span key={`pad-${i}`} className="day-pad" />
                    ),
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {selected && (
        <section className="day-list" aria-label={formatFullDate(selected)}>
          <div className="day-list-header">
            <h2>{formatFullDate(selected)}</h2>
          </div>
          {dayEntries.map((e) => (
            <Link key={e.id} to={`/entry/${e.id}`} className="card day-list-item">
              {e.mood ? <MoodFace mood={e.mood} size={28} /> : <span className="no-mood-dot" />}
              <span>{entryLabel(e, t.untitled)}</span>
            </Link>
          ))}
        </section>
      )}
    </>
  );
}

function DayCell({
  date,
  entries,
  isToday,
  isFuture,
  isSelected,
  onClick,
}: {
  date: string;
  entries: Entry[];
  isToday: boolean;
  isFuture: boolean;
  isSelected: boolean;
  onClick: () => void;
}) {
  // entries are newest first, so this is the latest entry that has a mood
  const mood = entries.find((e) => e.mood)?.mood;
  const count = entries.length;
  const cls = [
    'day-cell',
    isToday && 'today',
    isFuture && 'future',
    isSelected && 'selected',
    count > 0 && 'has-entries',
  ]
    .filter(Boolean)
    .join(' ');
  const label = [
    formatFullDate(date),
    count > 0 && `${count} ${count === 1 ? 'entry' : 'entries'}`,
    mood && MOOD_BY_KEY[mood].label,
  ]
    .filter(Boolean)
    .join(', ');
  return (
    <button
      type="button"
      className={cls}
      onClick={onClick}
      aria-label={label}
      aria-pressed={isSelected}
    >
      <span className="day-mark" aria-hidden="true">
        {mood ? (
          <MoodFace mood={mood} size={DAY_FACE} decorative />
        ) : count > 0 ? (
          <span className="day-written" />
        ) : (
          <span className="day-empty">
            <Plus size={16} strokeWidth={2.5} />
          </span>
        )}
        {count > 1 && <span className="day-count">{count}</span>}
      </span>
      <span className="day-number">{dayOfMonth(date)}</span>
    </button>
  );
}
