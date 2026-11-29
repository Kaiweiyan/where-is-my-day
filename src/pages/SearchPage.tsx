import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, SmilePlus } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { EntryList } from '../components/EntryList';
import { MoodFace } from '../components/MoodFace';
import { listEntries } from '../data/entries';
import { isMood, MOODS } from '../data/moods';
import {
  hasCriteria,
  NO_MOOD,
  searchEntries,
  type Criteria,
  type MoodFilter,
} from '../data/search';
import { collectTags, tagKey } from '../data/tags';
import { useLeave } from '../lib/useLeave';
import { t } from '../strings';

const isMoodFilter = (v: string): v is MoodFilter => v === NO_MOOD || isMood(v);

function toParams({ q, moods, tags }: Criteria): URLSearchParams {
  const p = new URLSearchParams();
  if (q) p.set('q', q);
  moods.forEach((m) => p.append('mood', m));
  tags.forEach((tag) => p.append('tag', tag));
  return p;
}

export function SearchPage() {
  const leave = useLeave();
  const [params, setParams] = useSearchParams();
  // Local state drives the input (so IME composing isn't disturbed); the URL remembers it.
  const [criteria, setCriteria] = useState<Criteria>(() => ({
    q: params.get('q') ?? '',
    moods: params.getAll('mood').filter(isMoodFilter),
    tags: params.getAll('tag'),
  }));
  const entries = useLiveQuery(listEntries);

  const change = (patch: Partial<Criteria>) => {
    const next = { ...criteria, ...patch };
    setCriteria(next);
    setParams(toParams(next), { replace: true });
  };

  const { q, moods, tags } = criteria;
  const toggleMood = (m: MoodFilter) =>
    change({ moods: moods.includes(m) ? moods.filter((x) => x !== m) : [...moods, m] });
  const tagOn = (tag: string) => tags.some((x) => tagKey(x) === tagKey(tag));
  const toggleTag = (tag: string) =>
    change({
      tags: tagOn(tag) ? tags.filter((x) => tagKey(x) !== tagKey(tag)) : [...tags, tag],
    });

  const active = hasCriteria(criteria);
  const usedTags = collectTags(entries ?? []);
  const results = entries && active ? searchEntries(entries, criteria) : [];

  return (
    <>
      <header className="top-bar">
        <button type="button" className="icon-btn" aria-label={t.back} onClick={() => leave('/')}>
          <ArrowLeft size={22} aria-hidden="true" />
        </button>
        <input
          type="search"
          className="search-input"
          placeholder={t.searchPlaceholder}
          aria-label={t.searchPlaceholder}
          enterKeyHint="search"
          autoFocus={!active}
          value={q}
          onChange={(e) => change({ q: e.target.value })}
        />
        {active && (
          <button
            type="button"
            className="btn btn-small"
            onClick={() => change({ q: '', moods: [], tags: [] })}
          >
            {t.clear}
          </button>
        )}
      </header>

      <div className="filter-row" role="group" aria-label={t.moodFilter}>
        {MOODS.map((m) => (
          <button
            key={m.key}
            type="button"
            className="filter-mood"
            aria-pressed={moods.includes(m.key)}
            aria-label={m.label}
            onClick={() => toggleMood(m.key)}
          >
            <MoodFace mood={m.key} size={36} decorative />
            <span>{m.label}</span>
          </button>
        ))}
        <button
          type="button"
          className="filter-mood"
          aria-pressed={moods.includes(NO_MOOD)}
          aria-label={t.noMoodFilter}
          onClick={() => toggleMood(NO_MOOD)}
        >
          <span className="mood-missing" aria-hidden="true">
            <SmilePlus size={22} />
          </span>
          <span>{t.noMoodFilter}</span>
        </button>
      </div>

      {usedTags.length > 0 && (
        <div className="tag-chips filter-tags" role="group" aria-label={t.tagsFilter}>
          {usedTags.map((tag) => (
            <button
              key={tag}
              type="button"
              className="tag-chip filter-tag"
              aria-pressed={tagOn(tag)}
              onClick={() => toggleTag(tag)}
            >
              #{tag}
            </button>
          ))}
        </div>
      )}

      {!active && <p className="search-hint">{t.searchHint}</p>}
      {active && entries && results.length === 0 && <p className="search-hint">{t.noResults}</p>}
      <EntryList entries={results} />
    </>
  );
}
