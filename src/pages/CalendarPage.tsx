import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useRef, useState } from 'react';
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
  WEEKDAY_INITIALS,
} from '../lib/dates';
import { swipeDirection } from '../lib/swipe';
import { t } from '../strings';

const DAY_FACE = 32;

export function CalendarPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const today = todayISO();
  const monthParam = params.get('month');
  const month = isISOMonth(monthParam) ? monthParam : monthOf(today);
  const dayParam = params.get('day');
  const selected = isISODate(dayParam) && monthOf(dayParam) === month ? dayParam : null;

  const entries = useLiveQuery(() => listEntriesBetween(`${month}-01`, `${month}-31`), [month]);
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

  // Touch: swipe left for the next month, right for the previous one.
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const [slide, setSlide] = useState<'next' | 'prev' | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    const t0 = e.touches[0];
    touchStart.current = e.touches.length === 1 ? { x: t0.clientX, y: t0.clientY } : null;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const end = e.changedTouches[0];
    const dir = swipeDirection(end.clientX - start.x, end.clientY - start.y);
    if (!dir) return;
    setSlide(dir);
    go({ month: addMonths(month, dir === 'next' ? 1 : -1) });
  };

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

      <div className="card calendar" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <div className="calendar-weekdays" aria-hidden="true">
          {WEEKDAY_INITIALS.map((d, i) => (
            <span key={i}>{d}</span>
          ))}
        </div>
        <div
          key={month}
          className={slide ? `calendar-grid slide-${slide}` : 'calendar-grid'}
          onAnimationEnd={() => setSlide(null)}
        >
          {monthGrid(month).map((date, i) =>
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
              <span key={`pad-${i}`} />
            ),
          )}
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
