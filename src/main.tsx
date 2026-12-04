import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { purgeTrash } from './data/entries';
import { initInstallPrompt } from './lib/install';
import { applyLanguage } from './lib/language';
import { preventIOSFocusZoom } from './lib/platform';
import { initTheme } from './lib/theme';
import './styles.css';

// Ask the browser not to evict IndexedDB under storage pressure (spec: 資料保護).
navigator.storage?.persist?.().catch(() => {});

// Entries older than 30 days in the trash go for good (spec: 垃圾桶).
purgeTrash().catch((e) => console.warn('Could not purge the trash', e));

// The app restores scroll itself (timeline) or starts pages at the top.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

applyLanguage();
initTheme();
initInstallPrompt();
preventIOSFocusZoom();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
