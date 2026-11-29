import { useLiveQuery } from 'dexie-react-hooks';
import { X } from 'lucide-react';
import { useState } from 'react';
import {
  cleanTag,
  listTags,
  normalizeTags,
  TAG_MAX_LENGTH,
  TAG_SEPARATORS,
  tagKey,
  TAGS_MAX,
} from '../data/tags';
import { t } from '../strings';

const SUGGESTIONS = 8;

interface Props {
  tags: string[];
  onChange: (tags: string[]) => void;
}

/** Chips plus an input: Enter, a comma, or leaving the field adds the typed tag. */
export function TagField({ tags, onChange }: Props) {
  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const used = useLiveQuery(listTags) ?? [];

  const add = (raw: string[]) => {
    // reuse the spelling already in use elsewhere, e.g. "travel" -> "Travel"
    const spelled = raw.map((r) => used.find((u) => tagKey(u) === tagKey(cleanTag(r))) ?? r);
    const next = normalizeTags([...tags, ...spelled]);
    if (next.length !== tags.length) onChange(next);
  };

  const commit = () => {
    if (text) add([text]);
    setText('');
  };

  const chosen = new Set(tags.map(tagKey));
  const query = tagKey(cleanTag(text));
  const suggestions =
    focused && tags.length < TAGS_MAX
      ? used
          .filter((u) => !chosen.has(tagKey(u)) && tagKey(u).includes(query))
          .slice(0, SUGGESTIONS)
      : [];

  return (
    <div className="tag-field">
      <div className="tag-chips">
        {tags.map((tag) => (
          <span key={tag} className="tag-chip">
            #{tag}
            <button
              type="button"
              aria-label={t.removeTag(tag)}
              onClick={() => onChange(tags.filter((x) => x !== tag))}
            >
              <X size={14} aria-hidden="true" />
            </button>
          </span>
        ))}
        {tags.length < TAGS_MAX && (
          <input
            type="text"
            className="tag-input"
            placeholder={t.addTag}
            aria-label={t.addTag}
            maxLength={TAG_MAX_LENGTH + 1}
            enterKeyHint="done"
            value={text}
            onFocus={() => setFocused(true)}
            onBlur={() => {
              setFocused(false);
              commit();
            }}
            onChange={(e) => {
              const parts = e.target.value.split(TAG_SEPARATORS);
              const rest = parts.pop()!;
              if (parts.length) add(parts);
              setText(rest);
            }}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return;
              e.preventDefault(); // never submit the whole entry from here
              if (!e.nativeEvent.isComposing) commit();
            }}
          />
        )}
      </div>
      {suggestions.length > 0 && (
        <div className="tag-suggestions" role="group" aria-label={t.usedTags}>
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              className="tag-chip suggestion"
              // keep the input focused, so its blur doesn't add the half-typed text first
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                add([s]);
                setText('');
              }}
            >
              #{s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
