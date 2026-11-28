import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { MoodFace } from '../components/MoodFace';
import type { Entry } from '../data/db';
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
import { t } from '../strings';

const MAX_FACES = 3;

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
    if (byDay.has(date)) go({ month, day: date });
    else navigate(`/new?date=${date}`);
  };

  const dayEntries = selected ? (byDay.get(selected) ?? []) : [];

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

      <div className="card calendar">
        <div className="calendar-weekdays" aria-hidden="true">
          {WEEKDAY_INITIALS.map((d, i) => (
            <span key={i}>{d}</span>
          ))}
        </div>
        <div className="calendar-grid">
          {monthGrid(month).map((date, i) =>
            date ? (
              <DayCell
                key={date}
                date={date}
                entries={byDay.get(date) ?? []}
                isToday={date === today}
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
            <Link className="btn btn-small" to={`/new?date=${selected}`}>
              <Plus size={16} aria-hidden="true" />
              {t.add}
            </Link>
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
  isSelected,
  onClick,
}: {
  date: string;
  entries: Entry[];
  isToday: boolean;
  isSelected: boolean;
  onClick: () => void;
}) {
  const shown = entries.slice(0, MAX_FACES);
  const extra = entries.length - shown.length;
  const cls = [
    'day-cell',
    isToday && 'today',
    isSelected && 'selected',
    entries.length && 'has-entries',
  ]
    .filter(Boolean)
    .join(' ');
  const label =
    formatFullDate(date) +
    (entries.length ? `, ${entries.length} ${entries.length === 1 ? 'entry' : 'entries'}` : '');
  return (
    <button
      type="button"
      className={cls}
      onClick={onClick}
      aria-label={label}
      aria-pressed={isSelected}
    >
      <span className="day-number">{dayOfMonth(date)}</span>
      {entries.length > 0 && (
        <span className="day-moods" aria-hidden="true">
          {shown.map((e) =>
            e.mood ? (
              <MoodFace key={e.id} mood={e.mood} size={14} decorative />
            ) : (
              <span key={e.id} className="no-mood-dot" />
            ),
          )}
          {extra > 0 && <span className="day-more">{t.moreEntries(extra)}</span>}
        </span>
      )}
    </button>
  );
}
