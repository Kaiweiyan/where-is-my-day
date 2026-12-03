import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link, useSearchParams } from 'react-router';
import { MoodChart } from '../components/MoodChart';
import { MoodFace } from '../components/MoodFace';
import { YearPixels } from '../components/YearPixels';
import { listEntries } from '../data/entries';
import { MOODS } from '../data/moods';
import {
  dailyScores,
  dayMoods,
  monthPeriod,
  moodMix,
  photoCount,
  streaks,
  topTags,
  weeklyScores,
  yearPeriod,
} from '../data/stats';
import { addMonths, formatMonth, isISOMonth, monthOf, todayISO } from '../lib/dates';
import { t } from '../strings';

const MONTH_LETTERS = 'JFMAMJJASOND';
const isYear = (s: string | null): s is string => !!s && /^\d{4}$/.test(s) && s >= '1000';

/** Week index (from January 1, 7 days each) of the middle of each month, for the year labels. */
function monthLabels(year: string) {
  const start = new Date(Number(year), 0, 1).getTime();
  return [...MONTH_LETTERS].map((text, m) => ({
    at: (new Date(Number(year), m, 15).getTime() - start) / 864e5 / 7,
    text,
  }));
}

const DAY_LABELS = [1, 8, 15, 22, 29].map((d) => ({ at: d - 1, text: String(d) }));

export function StatsPage() {
  const [params, setParams] = useSearchParams();
  const today = todayISO();
  const yearParam = params.get('year');
  const monthParam = params.get('month');
  const view: 'month' | 'year' = isYear(yearParam) && !monthParam ? 'year' : 'month';
  const month = isISOMonth(monthParam) ? monthParam : monthOf(today);
  const year = view === 'year' ? yearParam! : month.slice(0, 4);

  const entries = useLiveQuery(listEntries);
  if (!entries) return null;

  const days = dayMoods(entries);
  const { current, longest } = streaks(days.keys(), today);
  const period = view === 'month' ? monthPeriod(month) : yearPeriod(year);
  const mix = moodMix(days, period);
  const tags = topTags(entries, period);

  // replace: moving between periods shouldn't pile up history entries
  const showMonth = (m: string) => setParams({ month: m }, { replace: true });
  const showYear = (y: string) => setParams({ year: y }, { replace: true });
  const step = (dir: -1 | 1) =>
    view === 'month' ? showMonth(addMonths(month, dir)) : showYear(String(Number(year) + dir));

  return (
    <>
      <header className="page-header">
        <h1 className="page-title">{t.stats}</h1>
      </header>

      <div className="stats-tiles">
        <Tile value={days.size} label={t.daysWritten} />
        <Tile value={current} unit={t.dayUnit(current)} label={t.currentStreak} />
        <Tile value={longest} unit={t.dayUnit(longest)} label={t.longestStreak} />
        <Tile value={photoCount(entries)} label={t.photos} />
      </div>
      <p className="stats-caption">{t.allTime}</p>

      <div className="stats-period">
        <div className="segmented" role="group" aria-label={t.statsPeriod}>
          <button
            type="button"
            aria-pressed={view === 'month'}
            onClick={() =>
              view === 'year' &&
              showMonth(year === today.slice(0, 4) ? monthOf(today) : `${year}-01`)
            }
          >
            {t.month}
          </button>
          <button
            type="button"
            aria-pressed={view === 'year'}
            onClick={() => view === 'month' && showYear(year)}
          >
            {t.year}
          </button>
        </div>
        <div className="stats-period-nav">
          <button
            type="button"
            className="icon-btn"
            aria-label={view === 'month' ? t.previousMonth : t.previousYear}
            onClick={() => step(-1)}
          >
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <h2>{view === 'month' ? formatMonth(`${month}-01`) : year}</h2>
          <button
            type="button"
            className="icon-btn"
            aria-label={view === 'month' ? t.nextMonth : t.nextYear}
            onClick={() => step(1)}
          >
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        </div>
      </div>

      <section className="card stats-card" aria-labelledby="stats-mood">
        <h3 id="stats-mood">
          {t.moodChart}
          {view === 'year' && <small> · {t.weeklyAverage}</small>}
        </h3>
        {mix.withMood === 0 ? (
          <p className="stats-empty">{t.noMoodsYet}</p>
        ) : view === 'month' ? (
          <MoodChart
            scores={dailyScores(days, month)}
            style="days"
            labels={DAY_LABELS}
            label={t.moodByDay}
          />
        ) : (
          <MoodChart
            scores={weeklyScores(days, year)}
            style="weeks"
            labels={monthLabels(year)}
            label={t.moodByWeek}
          />
        )}
      </section>

      <section className="card stats-card" aria-labelledby="stats-mix">
        <h3 id="stats-mix">
          {t.moodMix}
          <small> · {t.daysCount(mix.days)}</small>
        </h3>
        {mix.withMood === 0 ? (
          <p className="stats-empty">{t.noMoodsYet}</p>
        ) : (
          <>
            <div className="mood-bar" aria-hidden="true">
              {MOODS.map((m) =>
                mix.counts[m.key] ? (
                  <span key={m.key} style={{ flexGrow: mix.counts[m.key], background: m.color }} />
                ) : null,
              )}
            </div>
            <ul className="mood-legend">
              {MOODS.map((m) => (
                <li key={m.key}>
                  <MoodFace mood={m.key} size={28} />
                  <b>{mix.counts[m.key]}</b>
                  <span>{Math.round((mix.counts[m.key] / mix.withMood) * 100)}%</span>
                </li>
              ))}
            </ul>
          </>
        )}
        {mix.noMood > 0 && <p className="stats-note">{t.daysWithoutMood(mix.noMood)}</p>}
      </section>

      <section className="card stats-card" aria-labelledby="stats-tags">
        <h3 id="stats-tags">{t.topTags}</h3>
        {tags.length === 0 ? (
          <p className="stats-empty">{t.noTagsYet}</p>
        ) : (
          <ul className="top-tags">
            {tags.map(({ tag, count }) => (
              <li key={tag}>
                <Link
                  to={`/search?tag=${encodeURIComponent(tag)}`}
                  aria-label={t.tagUses(tag, count)}
                >
                  <span className="top-tag-name">#{tag}</span>
                  <span className="top-tag-bar">
                    <i style={{ width: `${(count / tags[0].count) * 100}%` }} />
                  </span>
                  <span className="top-tag-count">{count}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card stats-card" aria-labelledby="stats-pixels">
        <h3 id="stats-pixels">
          {t.yearInPixels}
          <small> · {year}</small>
        </h3>
        <YearPixels year={year} days={days} today={today} />
        <p className="stats-note">{t.pixelsNote}</p>
      </section>
    </>
  );
}

function Tile({ value, unit, label }: { value: number; unit?: string; label: string }) {
  return (
    <div className="card stats-tile">
      <b>
        {value}
        {unit && <small>{unit}</small>}
      </b>
      <span>{label}</span>
    </div>
  );
}
