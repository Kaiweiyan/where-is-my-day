import type { Mood } from '../data/db';
import { MOOD_BY_KEY } from '../data/moods';
import { t } from '../strings';

const MONTH_LETTERS = 'JFMAMJJASOND';
const DAY_LABELS = new Set([1, 10, 20, 31]);
const pad = (n: number) => String(n).padStart(2, '0');

/** One square per day of the year, colored by mood (spec: 統計 → Year in pixels). */
export function YearPixels({
  year,
  days,
  today,
}: {
  year: string;
  days: Map<string, Mood | null>;
  today: string;
}) {
  const y = Number(year);
  let written = 0;
  for (const date of days.keys()) if (date.startsWith(`${year}-`)) written++;

  const cells = [<span key="corner" />];
  for (let d = 1; d <= 31; d++)
    cells.push(
      <span key={`h${d}`} className="px-label">
        {DAY_LABELS.has(d) ? d : ''}
      </span>,
    );
  for (let m = 0; m < 12; m++) {
    cells.push(
      <span key={`m${m}`} className="px-label">
        {MONTH_LETTERS[m]}
      </span>,
    );
    const length = new Date(y, m + 1, 0).getDate();
    for (let d = 1; d <= 31; d++) {
      const date = `${year}-${pad(m + 1)}-${pad(d)}`;
      let cls = 'px';
      let color: string | undefined;
      if (d > length) cls += ' px-none';
      else if (date > today) cls += ' px-future';
      else if (!days.has(date)) cls += ' px-empty';
      else {
        const mood = days.get(date);
        if (mood) color = MOOD_BY_KEY[mood].color;
        else cls += ' px-written';
      }
      cells.push(
        <span key={date} className={cls} style={color ? { background: color } : undefined} />,
      );
    }
  }

  return (
    <div className="year-pixels" role="img" aria-label={t.pixelsLabel(year, written)}>
      {cells}
    </div>
  );
}
