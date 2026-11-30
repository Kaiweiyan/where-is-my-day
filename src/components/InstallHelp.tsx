import { CircleCheck, TriangleAlert } from 'lucide-react';
import { promptInstall, useCanInstall } from '../lib/install';
import { installPlatform, isStandalone } from '../lib/platform';
import { t } from '../strings';

/** How to install the app in this browser (spec: 設定 → App). */
export function InstallHelp() {
  const canInstall = useCanInstall();
  if (isStandalone()) {
    return (
      <p className="settings-note install-done">
        <CircleCheck size={18} aria-hidden="true" />
        {t.installedAsApp}
      </p>
    );
  }
  const platform = installPlatform();
  const safari = platform === 'ios' || platform === 'mac-safari';
  return (
    <>
      {safari && (
        <p className="warning-box">
          <TriangleAlert size={20} aria-hidden="true" />
          <span>{t.safariWarning}</span>
        </p>
      )}
      {canInstall ? (
        <div className="settings-actions">
          <button type="button" className="btn btn-primary" onClick={() => promptInstall()}>
            {t.installApp}
          </button>
        </div>
      ) : (
        <p className="install-help">{t.installHelp[platform]}</p>
      )}
    </>
  );
}
