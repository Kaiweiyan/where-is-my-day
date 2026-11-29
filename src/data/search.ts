// Search and filter rules (spec: 搜尋).

import type { Entry, Mood } from './db';
import { tagKey } from './tags';

/** Filter value for entries without a mood. */
export const NO_MOOD = 'none';
export type MoodFilter = Mood | typeof NO_MOOD;

export interface Criteria {
  q: string;
  moods: MoodFilter[];
  tags: string[];
}

const normalizeQuery = (q: string) => tagKey(q.trim().replace(/^#+/, ''));

export const hasCriteria = (c: Criteria) =>
  normalizeQuery(c.q) !== '' || c.moods.length > 0 || c.tags.length > 0;

/**
 * Within one kind (moods, tags) any choice may match; the keyword, the moods, and the tags must
 * all be satisfied together. Keeps the order of `entries`.
 */
export function searchEntries(entries: Entry[], c: Criteria): Entry[] {
  const q = normalizeQuery(c.q);
  const tags = new Set(c.tags.map(tagKey));
  const moods = new Set<MoodFilter>(c.moods);
  return entries.filter((e) => {
    const own = (e.tags ?? []).map(tagKey);
    if (moods.size && !moods.has(e.mood ?? NO_MOOD)) return false;
    if (tags.size && !own.some((x) => tags.has(x))) return false;
    return (
      !q ||
      tagKey(e.title).includes(q) ||
      tagKey(e.content).includes(q) ||
      own.some((x) => x.includes(q))
    );
  });
}
