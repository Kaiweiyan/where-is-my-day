import { X } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { MoodPicker } from '../components/MoodPicker';
import { PhotoField } from '../components/PhotoField';
import { TagField } from '../components/TagField';
import type { Entry } from '../data/db';
import {
  createEntry,
  DayTakenError,
  EmptyEntryError,
  getEntry,
  getEntryOnDate,
  getPhotos,
  isEmptyInput,
  type PhotoData,
  TITLE_MAX,
  updateEntry,
} from '../data/entries';
import { formatShortDate, isISODate, todayISO } from '../lib/dates';
import { clearDraft, type Draft, draftKey, loadDraft, saveDraft } from '../lib/drafts';
import { useLeave } from '../lib/useLeave';
import { t } from '../strings';
import { NotFound } from './NotFound';

type Loaded = { baseline: Draft; initial: Draft; existing?: Entry; savedPhotos: PhotoData[] };

/** Loads the entry (when editing) and any saved draft, then renders the form. */
export function EditorPage() {
  const { id } = useParams();
  const location = useLocation();
  const key = draftKey(id);
  // A fresh form per visit: two quick visits to /new must not share one form's saving state.
  return <EditorLoader key={`${key}@${location.key}`} id={id} storageKey={key} />;
}

function EditorLoader({ id, storageKey }: { id?: string; storageKey: string }) {
  const [params] = useSearchParams();
  const dateParam = params.get('date');
  const navigate = useNavigate();
  const [loaded, setLoaded] = useState<Loaded | 'missing' | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let result: Loaded | 'missing';
      if (id) {
        const existing = await getEntry(id);
        if (!existing) {
          result = 'missing';
        } else {
          const baseline = {
            date: existing.date,
            title: existing.title,
            content: existing.content,
            mood: existing.mood,
            tags: existing.tags ?? [],
          };
          const savedPhotos = (await getPhotos(existing)).map(({ entryId, ...p }) => p);
          result = { baseline, initial: loadDraft(storageKey) ?? baseline, existing, savedPhotos };
        }
      } else {
        const baseline = {
          date: isISODate(dateParam) ? dateParam : todayISO(),
          title: '',
          content: '',
          tags: [],
        };
        const draft = loadDraft(storageKey);
        // One entry per day: that day is written already, so edit it instead (spec: 編輯頁).
        const taken = draft ? undefined : await getEntryOnDate(baseline.date);
        if (taken) {
          if (!cancelled) navigate(`/entry/${taken.id}/edit`, { replace: true });
          return;
        }
        result = { baseline, initial: draft ?? baseline, savedPhotos: [] };
      }
      if (!cancelled) setLoaded(result);
    })();
    return () => {
      cancelled = true;
    };
  }, [id, storageKey, dateParam, navigate]);

  if (loaded === null) return null;
  if (loaded === 'missing') return <NotFound />;
  return <EditorForm storageKey={storageKey} {...loaded} />;
}

const sameDraft = (a: Draft, b: Draft) =>
  a.date === b.date &&
  a.title === b.title &&
  a.content === b.content &&
  a.mood === b.mood &&
  (a.tags ?? []).join('\n') === (b.tags ?? []).join('\n');

const sameIds = (a: PhotoData[], b: PhotoData[]) =>
  a.length === b.length && a.every((p, i) => p.id === b[i].id);

function EditorForm({
  storageKey,
  baseline,
  initial,
  existing,
  savedPhotos,
}: Loaded & { storageKey: string }) {
  const leave = useLeave();
  const [form, setForm] = useState<Draft>(initial);
  const [photos, setPhotos] = useState<PhotoData[]>(savedPhotos);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);
  const contentRef = useRef<HTMLTextAreaElement>(null);
  const draftDirty = !sameDraft(form, baseline);
  const dirty = draftDirty || !sameIds(photos, savedPhotos);
  const backTo = existing ? `/entry/${existing.id}` : '/';
  // another entry already on the chosen day (spec: 每天一篇)
  const conflict = useLiveQuery(
    () => getEntryOnDate(form.date, existing?.id),
    [form.date, existing?.id],
  );

  useEffect(() => {
    if (saving) return;
    if (draftDirty) saveDraft(storageKey, form);
    else clearDraft(storageKey);
  }, [form, draftDirty, saving, storageKey]);

  // Grow the textarea with its content.
  useLayoutEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [form.content]);

  const update = (patch: Partial<Draft>) => {
    setForm((f) => ({ ...f, ...patch }));
    setError(null);
  };

  const onSave = async () => {
    if (saving) return;
    const input = { ...form, photoIds: photos.map((p) => p.id) };
    if (conflict) return; // the message under the date already says why
    if (isEmptyInput(input)) {
      setError(t.writeSomethingFirst);
      return;
    }
    setSaving(true);
    try {
      if (existing) await updateEntry(existing.id, input, photos);
      else await createEntry(input, photos);
    } catch (e) {
      setSaving(false);
      if (e instanceof EmptyEntryError) setError(t.writeSomethingFirst);
      else if (!(e instanceof DayTakenError)) throw e; // DayTakenError: the live check shows it
      return;
    }
    clearDraft(storageKey);
    leave(backTo);
  };

  const discard = () => {
    setSaving(true); // stops the draft effect from re-saving
    clearDraft(storageKey);
    leave(backTo);
  };

  const keepEditing = useCallback(() => setConfirmingDiscard(false), []);

  return (
    <>
      <header className="top-bar">
        <button
          type="button"
          className="icon-btn"
          aria-label={t.close}
          onClick={() => (dirty ? setConfirmingDiscard(true) : leave(backTo))}
        >
          <X size={22} aria-hidden="true" />
        </button>
        <h1 className="top-bar-title">{existing ? t.editEntry : t.newEntry}</h1>
        <button type="button" className="btn btn-primary" onClick={onSave} disabled={saving}>
          {t.save}
        </button>
      </header>

      <form
        className="card editor"
        onSubmit={(e) => {
          e.preventDefault();
          onSave();
        }}
      >
        <input
          type="date"
          className="editor-date"
          aria-label={t.date}
          value={form.date}
          required
          onChange={(e) => {
            if (isISODate(e.target.value)) update({ date: e.target.value });
          }}
        />
        {conflict && (
          <p className="field-error" role="alert">
            {t.dayTaken(formatShortDate(form.date))}{' '}
            <Link to={`/entry/${conflict.id}`}>{t.openIt}</Link>
          </p>
        )}
        <MoodPicker value={form.mood} onChange={(mood) => update({ mood })} />
        <input
          type="text"
          className="editor-title"
          placeholder={t.titlePlaceholder}
          aria-label={t.titlePlaceholder}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'editor-error' : undefined}
          maxLength={TITLE_MAX}
          value={form.title}
          onChange={(e) => update({ title: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
              e.preventDefault();
              contentRef.current?.focus();
            }
          }}
        />
        {error && (
          <p id="editor-error" className="field-error" role="alert">
            {error}
          </p>
        )}
        <textarea
          ref={contentRef}
          className="editor-content"
          placeholder={t.contentPlaceholder}
          aria-label={t.contentPlaceholder}
          value={form.content}
          onChange={(e) => update({ content: e.target.value })}
        />
        <TagField tags={form.tags ?? []} onChange={(tags) => update({ tags })} />
        <PhotoField
          photos={photos}
          onChange={(fn) => {
            setPhotos(fn);
            setError(null);
          }}
        />
      </form>

      <ConfirmDialog
        open={confirmingDiscard}
        title={t.discardChanges}
        confirmLabel={t.discard}
        cancelLabel={t.keepEditing}
        onConfirm={discard}
        onCancel={keepEditing}
      />
    </>
  );
}
