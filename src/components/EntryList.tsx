import type { Entry } from '../data/db';
import { groupByMonth } from '../data/entries';
import { formatMonthEnglish } from '../lib/dates';
import { EntryCard } from './EntryCard';

/** Diary cards grouped under month headings; entries must already be newest first. */
export function EntryList({ entries }: { entries: Entry[] }) {
  return groupByMonth(entries).map((g) => (
    <section key={g.month} className="month">
      <h2 className="month-title">{formatMonthEnglish(`${g.month}-01`)}</h2>
      {g.entries.map((e) => (
        <EntryCard key={e.id} entry={e} />
      ))}
    </section>
  ));
}
