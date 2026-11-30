import { Check, CircleAlert, Info, Share } from 'lucide-react';
import { useEffect, useId } from 'react';
import { useNavigate } from 'react-router';
import type { DialogState } from '../lib/useBackupFlow';
import { t } from '../strings';

/** Fetch a newer service worker if there is one, then reload onto it. */
async function reloadApp() {
  try {
    await (await navigator.serviceWorker?.getRegistration())?.update();
  } catch {
    // offline: a plain reload is still the best we can do
  }
  window.location.reload();
}

/** Centered dialog for backup / restore progress and results. */
export function BackupDialog({ state, onClose }: { state: DialogState; onClose: () => void }) {
  const titleId = useId();
  const navigate = useNavigate();
  const closable = state !== null && state.kind !== 'progress';

  useEffect(() => {
    if (!closable) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [closable, onClose]);

  if (!state) return null;

  return (
    <div className="scrim">
      <div
        className="dialog backup-dialog"
        role={state.kind === 'progress' ? 'dialog' : 'alertdialog'}
        aria-modal="true"
        aria-labelledby={titleId}
      >
        {state.kind === 'success' && (
          <span className="dialog-icon success" aria-hidden="true">
            <Check size={40} strokeWidth={3} />
          </span>
        )}
        {state.kind === 'error' && (
          <span className="dialog-icon error" aria-hidden="true">
            <CircleAlert size={40} />
          </span>
        )}
        {state.kind === 'info' && (
          <span className="dialog-icon" aria-hidden="true">
            <Info size={40} />
          </span>
        )}

        <h2 id={titleId}>{state.title}</h2>

        {state.kind === 'progress' && (
          <>
            <p className="dialog-step" role="status">
              {state.step}
            </p>
            <div
              className={state.percent === undefined ? 'progress indeterminate' : 'progress'}
              role="progressbar"
              aria-labelledby={titleId}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={state.percent}
            >
              <span
                style={state.percent === undefined ? undefined : { width: `${state.percent}%` }}
              />
            </div>
            <p className="dialog-note">{t.keepAppOpen}</p>
          </>
        )}

        {state.kind === 'ready' && (
          <span className="dialog-icon" aria-hidden="true">
            <Share size={36} />
          </span>
        )}
        {(state.kind === 'success' ||
          state.kind === 'confirm' ||
          state.kind === 'info' ||
          state.kind === 'ready') &&
          state.lines.map((line) => (
            <p key={line} className="dialog-line">
              {line}
            </p>
          ))}
        {state.kind === 'error' && <p className="dialog-line">{state.message}</p>}

        <div className="dialog-actions">
          {state.kind === 'progress' && state.onCancel && (
            <button type="button" className="btn" onClick={state.onCancel}>
              {t.cancel}
            </button>
          )}
          {state.kind === 'confirm' && (
            <>
              <button type="button" className="btn" onClick={onClose}>
                {t.cancel}
              </button>
              <button type="button" className="btn btn-primary" onClick={state.onConfirm} autoFocus>
                {t.restore}
              </button>
            </>
          )}
          {state.kind === 'success' && (
            <>
              {state.viewJournal && (
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    onClose();
                    navigate('/', { replace: true });
                  }}
                >
                  {t.viewJournal}
                </button>
              )}
              <button type="button" className="btn btn-primary" onClick={onClose} autoFocus>
                {t.done}
              </button>
            </>
          )}
          {state.kind === 'ready' && (
            <>
              <button type="button" className="btn" onClick={onClose}>
                {t.close}
              </button>
              <button type="button" className="btn btn-primary" onClick={state.onAction} autoFocus>
                {state.actionLabel}
              </button>
            </>
          )}
          {state.kind === 'info' && (
            <button type="button" className="btn btn-primary" onClick={onClose} autoFocus>
              {t.done}
            </button>
          )}
          {state.kind === 'error' && (
            <>
              <button type="button" className="btn" onClick={onClose}>
                {t.close}
              </button>
              {state.reload && (
                <button type="button" className="btn btn-primary" onClick={reloadApp} autoFocus>
                  {t.reload}
                </button>
              )}
              {state.retry && (
                <button type="button" className="btn btn-primary" onClick={state.retry} autoFocus>
                  {t.tryAgain}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
